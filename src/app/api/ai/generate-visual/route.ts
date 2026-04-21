// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
import { NextResponse, type NextRequest } from 'next/server';
import { createServiceRoleClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/data/workspace';
import { generateVisual, uploadImageToStorage } from '@/lib/ai/nanobanana';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Body = {
  content_id: string;
  prompt: string;
  target: 'hook_visual' | 'story_card';
  target_id?: string; // id da row a atualizar (hook ou story)
};

export async function POST(request: NextRequest) {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await request.json()) as Body;

  try {
    const storageClient = createServiceRoleClient();
    const img = await generateVisual(body.prompt);
    const url = await uploadImageToStorage(
      storageClient as unknown as Parameters<typeof uploadImageToStorage>[0],
      ctx.workspaceId,
      body.content_id,
      img.base64,
      img.mime_type,
    );

    // Atualiza row alvo se fornecido
    if (body.target_id) {
      const table = body.target === 'hook_visual' ? 'content_hooks_visual' : 'content_stories';
      const column = body.target === 'hook_visual' ? 'image_url' : 'card_image_url';
      await storageClient.from(table).update({ [column]: url }).eq('id', body.target_id);
    }

    await storageClient.from('ai_generations').insert({
      workspace_id: ctx.workspaceId,
      content_id: body.content_id,
      kind: body.target === 'hook_visual' ? 'hooks_visual' : 'stories',
      model: img.model,
      output_json: { prompt: body.prompt, url },
      cost_usd: img.cost_usd,
      created_by: ctx.userId,
    });

    return NextResponse.json({ url, cost_usd: img.cost_usd });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Generation failed' },
      { status: 500 },
    );
  }
}
