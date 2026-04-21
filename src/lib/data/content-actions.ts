// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/data/workspace';
import type { Content, ContentStatus } from '@/lib/data/types';

export type CreateContentInput = {
  scheduled_date: string;
  record_date?: string | null;
  pillar_id?: string | null;
  format_id?: string | null;
  platform_ids?: string[];
  campaign_id?: string | null;
  status?: ContentStatus;
  idea_title?: string | null;
  idea_angle?: string | null;
  script?: string | null;
  caption?: string | null;
  cta?: string | null;
};

export async function createContent(input: CreateContentInput): Promise<Content> {
  const ctx = await getWorkspaceContext();
  if (!ctx) throw new Error('Not authenticated');

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('contents')
    .insert({
      workspace_id: ctx.workspaceId,
      created_by: ctx.userId,
      scheduled_date: input.scheduled_date,
      record_date: input.record_date ?? null,
      pillar_id: input.pillar_id ?? null,
      format_id: input.format_id ?? null,
      platform_ids: input.platform_ids ?? [],
      campaign_id: input.campaign_id ?? null,
      status: input.status ?? 'ideia',
      idea_title: input.idea_title ?? null,
      idea_angle: input.idea_angle ?? null,
      script: input.script ?? null,
      caption: input.caption ?? null,
      cta: input.cta ?? null,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Failed to create content');
  revalidatePath('/calendar');
  return data as Content;
}

export async function updateContent(
  id: string,
  patch: Partial<CreateContentInput & { status: ContentStatus }>,
): Promise<Content> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('contents')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Failed to update content');
  revalidatePath('/calendar');
  return data as Content;
}

export async function deleteContent(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('contents').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/calendar');
}
