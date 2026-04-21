// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { HookVisual, HookWritten, StoryCard } from '@/lib/data/types';

export async function listHooksWritten(contentId: string): Promise<HookWritten[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('content_hooks_written')
    .select('*')
    .eq('content_id', contentId)
    .order('order_index');
  return (data ?? []) as HookWritten[];
}

export async function listHooksVisual(contentId: string): Promise<HookVisual[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('content_hooks_visual')
    .select('*')
    .eq('content_id', contentId)
    .order('order_index');
  return (data ?? []) as HookVisual[];
}

export async function listStoryCards(contentId: string): Promise<StoryCard[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('content_stories')
    .select('*')
    .eq('content_id', contentId)
    .order('order_index');
  return (data ?? []) as StoryCard[];
}

export async function selectHookWritten(id: string, contentId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_hooks_written').update({ is_selected: false }).eq('content_id', contentId);
  await supabase.from('content_hooks_written').update({ is_selected: true }).eq('id', id);
  revalidatePath('/calendar');
}

export async function selectHookVisual(id: string, contentId: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_hooks_visual').update({ is_selected: false }).eq('content_id', contentId);
  await supabase.from('content_hooks_visual').update({ is_selected: true }).eq('id', id);
  revalidatePath('/calendar');
}

export async function updateHookWritten(id: string, text: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_hooks_written').update({ text }).eq('id', id);
  revalidatePath('/calendar');
}

export async function deleteHookWritten(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_hooks_written').delete().eq('id', id);
  revalidatePath('/calendar');
}

export async function deleteHookVisual(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_hooks_visual').delete().eq('id', id);
  revalidatePath('/calendar');
}

export async function upsertStoryCard(
  contentId: string,
  card: { id?: string; order_index: number; card_text: string | null; card_image_url?: string | null },
): Promise<StoryCard> {
  const supabase = await createClient();
  if (card.id) {
    const { data, error } = await supabase
      .from('content_stories')
      .update({ order_index: card.order_index, card_text: card.card_text, card_image_url: card.card_image_url ?? null })
      .eq('id', card.id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed');
    return data as StoryCard;
  }
  const { data, error } = await supabase
    .from('content_stories')
    .insert({
      content_id: contentId,
      order_index: card.order_index,
      card_text: card.card_text,
      card_image_url: card.card_image_url ?? null,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Failed');
  return data as StoryCard;
}

export async function deleteStoryCard(id: string): Promise<void> {
  const supabase = await createClient();
  await supabase.from('content_stories').delete().eq('id', id);
  revalidatePath('/calendar');
}

export async function reorderStoryCards(contentId: string, orderedIds: string[]): Promise<void> {
  const supabase = await createClient();
  for (let i = 0; i < orderedIds.length; i++) {
    await supabase.from('content_stories').update({ order_index: i }).eq('id', orderedIds[i]);
  }
  revalidatePath('/calendar');
}
