// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
import { createClient } from '@/lib/supabase/server';
import type { Campaign, Content, Taxonomy } from '@/lib/data/types';

export async function loadTaxonomy(): Promise<Taxonomy> {
  const supabase = await createClient();
  const [pillars, platforms, formats] = await Promise.all([
    supabase.from('pillars').select('*').order('order_index'),
    supabase.from('platforms').select('*').order('order_index'),
    supabase.from('formats').select('*').order('order_index'),
  ]);
  return {
    pillars: (pillars.data ?? []) as Taxonomy['pillars'],
    platforms: (platforms.data ?? []) as Taxonomy['platforms'],
    formats: (formats.data ?? []) as Taxonomy['formats'],
  };
}

export async function loadContents(workspaceId: string): Promise<Content[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('contents')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('scheduled_date', { ascending: true });
  return (data ?? []) as Content[];
}

export async function loadCampaigns(workspaceId: string): Promise<Campaign[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('campaigns')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('start_date', { ascending: true });
  return (data ?? []) as Campaign[];
}
