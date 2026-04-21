// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
import { NextResponse, type NextRequest } from 'next/server';
import { createClient, createServiceRoleClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/data/workspace';
import { generateContentWithClaude } from '@/lib/ai/claude';
import { generateVisual, uploadImageToStorage } from '@/lib/ai/nanobanana';
import type { GenerateKind } from '@/lib/ai/prompts/content-generation';
import type { Pillar, Platform, Format } from '@/lib/data/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Body = {
  kind: GenerateKind;
  content_id: string | null;
  date: string | null;
  pillar_id: string | null;
};

export async function POST(request: NextRequest) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await request.json()) as Body;
  const supabase = await createClient();

  // Pré-carrega contexto: taxonomy, campanha ativa, histórico, conteúdo existente.
  const [pillarsRes, platformsRes, formatsRes] = await Promise.all([
    supabase.from('pillars').select('*').order('order_index'),
    supabase.from('platforms').select('*').order('order_index'),
    supabase.from('formats').select('*').order('order_index'),
  ]);
  const pillars = (pillarsRes.data ?? []) as Pillar[];
  const platforms = (platformsRes.data ?? []) as Platform[];
  const formats = (formatsRes.data ?? []) as Format[];

  const pillarBySlug = Object.fromEntries(pillars.map((p) => [p.slug, p]));
  const pillarById = Object.fromEntries(pillars.map((p) => [p.id, p]));

  let existingContent: {
    id: string;
    scheduled_date: string;
    pillar_id: string | null;
    format_id: string | null;
    platform_ids: string[];
    campaign_id: string | null;
    idea_title: string | null;
    idea_angle: string | null;
    script: string | null;
    caption: string | null;
    cta: string | null;
  } | null = null;

  if (body.content_id) {
    const { data } = await supabase
      .from('contents')
      .select('id, scheduled_date, pillar_id, format_id, platform_ids, campaign_id, idea_title, idea_angle, script, caption, cta')
      .eq('id', body.content_id)
      .single();
    existingContent = data;
  }

  const targetDate = existingContent?.scheduled_date ?? body.date ?? new Date().toISOString().slice(0, 10);

  // Campanha ativa no dia
  const { data: activeCampaigns } = await supabase
    .from('campaigns')
    .select('name, notes, start_date, end_date')
    .eq('workspace_id', ctx.workspaceId)
    .lte('start_date', targetDate)
    .gte('end_date', targetDate)
    .limit(1);
  const campaign = activeCampaigns?.[0]
    ? { name: activeCampaigns[0].name, notes: activeCampaigns[0].notes }
    : null;

  // Histórico recente (últimos 5 conteúdos antes da data alvo)
  const { data: historyRows } = await supabase
    .from('contents')
    .select('scheduled_date, idea_title, pillar_id')
    .eq('workspace_id', ctx.workspaceId)
    .lt('scheduled_date', targetDate)
    .order('scheduled_date', { ascending: false })
    .limit(5);
  const history = (historyRows ?? []).map((h) => ({
    date: h.scheduled_date,
    title: h.idea_title,
    pillar: h.pillar_id ? pillarById[h.pillar_id]?.slug ?? null : null,
  }));

  const pillarSlug = body.pillar_id
    ? pillarById[body.pillar_id]?.slug ?? null
    : existingContent?.pillar_id
      ? pillarById[existingContent.pillar_id]?.slug ?? null
      : null;

  const formatSlug = existingContent?.format_id
    ? formats.find((f) => f.id === existingContent!.format_id)?.slug ?? null
    : null;

  const platformSlugs = (existingContent?.platform_ids ?? [])
    .map((pid) => platforms.find((p) => p.id === pid)?.slug)
    .filter((x): x is string => !!x);

  // Chama Claude
  const gen = await generateContentWithClaude({
    kind: body.kind,
    date: targetDate,
    pillarSlug,
    formatSlug,
    platformSlugs,
    campaignContext: campaign,
    existing: existingContent
      ? {
          idea_title: existingContent.idea_title,
          idea_angle: existingContent.idea_angle,
          script: existingContent.script,
          caption: existingContent.caption,
          cta: existingContent.cta,
        }
      : null,
    history,
  });

  const picked = gen.data;
  const resolvedPillarId = pillarBySlug[picked.pillar]?.id ?? existingContent?.pillar_id ?? null;

  // Upsert do content
  let contentId: string;
  if (existingContent) {
    contentId = existingContent.id;
    const patch: Record<string, unknown> = {};
    if (body.kind === 'full_content' || body.kind === 'idea_only') {
      patch.idea_title = picked.idea_title;
      patch.idea_angle = picked.idea_angle;
      patch.pillar_id = resolvedPillarId;
    }
    if (body.kind === 'full_content' || body.kind === 'script_only') {
      patch.script = picked.script;
    }
    if (body.kind === 'full_content') {
      patch.caption = picked.caption;
      patch.cta = picked.cta;
      patch.status = 'roteirizado';
    }
    if (Object.keys(patch).length) {
      await supabase.from('contents').update(patch).eq('id', contentId);
    }
  } else {
    const { data: inserted, error } = await supabase
      .from('contents')
      .insert({
        workspace_id: ctx.workspaceId,
        created_by: ctx.userId,
        scheduled_date: targetDate,
        pillar_id: resolvedPillarId,
        status: 'roteirizado',
        idea_title: picked.idea_title,
        idea_angle: picked.idea_angle,
        script: picked.script,
        caption: picked.caption,
        cta: picked.cta,
      })
      .select('id')
      .single();
    if (error || !inserted) {
      return NextResponse.json({ error: error?.message ?? 'Insert failed' }, { status: 500 });
    }
    contentId = inserted.id;
  }

  // Hooks escritos
  if (body.kind === 'full_content' || body.kind === 'hooks_written') {
    if (picked.written_hooks?.length) {
      await supabase.from('content_hooks_written').delete().eq('content_id', contentId);
      await supabase.from('content_hooks_written').insert(
        picked.written_hooks.map((t, i) => ({
          content_id: contentId,
          order_index: i,
          text: t,
          is_selected: i === 0,
        })),
      );
    }
  }

  // Hooks visuais — geração paralela via NanoBanana
  if (body.kind === 'full_content' || body.kind === 'hooks_visual') {
    if (picked.visual_hook_prompts?.length) {
      const storageClient = createServiceRoleClient();
      const visualResults = await Promise.allSettled(
        picked.visual_hook_prompts.slice(0, 3).map(async (prompt, i) => {
          const img = await generateVisual(prompt);
          const url = await uploadImageToStorage(
            storageClient as unknown as Parameters<typeof uploadImageToStorage>[0],
            ctx.workspaceId,
            contentId,
            img.base64,
            img.mime_type,
          );
          return { order: i, url, prompt, cost: img.cost_usd };
        }),
      );

      await supabase.from('content_hooks_visual').delete().eq('content_id', contentId);
      const successful = visualResults
        .map((r, i) => (r.status === 'fulfilled' ? r.value : { order: i, url: null, prompt: picked.visual_hook_prompts[i], cost: 0 }));
      await supabase.from('content_hooks_visual').insert(
        successful.map((v) => ({
          content_id: contentId,
          order_index: v.order,
          image_url: v.url,
          prompt: v.prompt,
          is_selected: v.order === 0,
        })),
      );
    }
  }

  // Story cards
  if (body.kind === 'full_content' || body.kind === 'stories') {
    if (picked.story_cards?.length) {
      await supabase.from('content_stories').delete().eq('content_id', contentId);
      await supabase.from('content_stories').insert(
        picked.story_cards.map((c, i) => ({
          content_id: contentId,
          order_index: i,
          card_text: c.text,
          card_image_url: null, // generated on-demand depois
        })),
      );
    }
  }

  // Log
  await supabase.from('ai_generations').insert({
    workspace_id: ctx.workspaceId,
    content_id: contentId,
    kind: body.kind,
    model: gen.model,
    output_json: gen.data as unknown as Record<string, unknown>,
    cost_usd: gen.cost_usd,
    created_by: ctx.userId,
  });

  // Retorna content atualizado
  const { data: fresh } = await supabase.from('contents').select('*').eq('id', contentId).single();

  return NextResponse.json({
    content: fresh,
    usage: gen.usage,
    cost_usd: gen.cost_usd,
  });
}
