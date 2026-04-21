// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/data/workspace';
import type { Campaign, Product } from '@/lib/data/types';

export type ProductInput = {
  name: string;
  color?: string;
  notes?: string | null;
};

export async function listProducts(): Promise<Product[]> {
  const ctx = await getWorkspaceContext();
  if (!ctx) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from('products')
    .select('*')
    .eq('workspace_id', ctx.workspaceId)
    .order('name');
  return (data ?? []) as Product[];
}

export async function upsertProduct(id: string | null, input: ProductInput): Promise<Product> {
  const ctx = await getWorkspaceContext();
  if (!ctx) throw new Error('Not authenticated');
  const supabase = await createClient();
  if (id) {
    const { data, error } = await supabase
      .from('products')
      .update({ name: input.name, color: input.color, notes: input.notes ?? null })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed');
    revalidatePath('/products');
    revalidatePath('/campaigns');
    return data as Product;
  }
  const { data, error } = await supabase
    .from('products')
    .insert({
      workspace_id: ctx.workspaceId,
      name: input.name,
      color: input.color ?? '#E8734A',
      notes: input.notes ?? null,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Failed');
  revalidatePath('/products');
  return data as Product;
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/products');
  revalidatePath('/campaigns');
}

export type CampaignInput = {
  product_id: string | null;
  name: string;
  start_date: string;
  end_date: string;
  color?: string;
  notes?: string | null;
};

export async function upsertCampaign(
  id: string | null,
  input: CampaignInput,
): Promise<Campaign> {
  const ctx = await getWorkspaceContext();
  if (!ctx) throw new Error('Not authenticated');
  const supabase = await createClient();
  if (id) {
    const { data, error } = await supabase
      .from('campaigns')
      .update({
        product_id: input.product_id,
        name: input.name,
        start_date: input.start_date,
        end_date: input.end_date,
        color: input.color ?? '#E8734A',
        notes: input.notes ?? null,
      })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed');
    revalidatePath('/calendar');
    revalidatePath('/campaigns');
    return data as Campaign;
  }
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      workspace_id: ctx.workspaceId,
      product_id: input.product_id,
      name: input.name,
      start_date: input.start_date,
      end_date: input.end_date,
      color: input.color ?? '#E8734A',
      notes: input.notes ?? null,
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Failed');
  revalidatePath('/calendar');
  revalidatePath('/campaigns');
  return data as Campaign;
}

export async function deleteCampaign(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from('campaigns').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/calendar');
  revalidatePath('/campaigns');
}
