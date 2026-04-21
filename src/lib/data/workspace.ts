// @ts-nocheck — Supabase Database types are placeholder; real types generated post-deploy
import { createClient } from '@/lib/supabase/server';
import { cache } from 'react';

export type WorkspaceContext = {
  userId: string;
  workspaceId: string;
  workspaceName: string;
  role: 'owner' | 'editor' | 'viewer';
};

export const getWorkspaceContext = cache(async (): Promise<WorkspaceContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: members } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces(name)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: true })
    .limit(1);

  const m = members?.[0];
  if (!m) return null;

  return {
    userId: user.id,
    workspaceId: m.workspace_id as string,
    // @ts-expect-error — relation join
    workspaceName: (m.workspaces?.name as string) ?? 'Workspace',
    role: m.role as 'owner' | 'editor' | 'viewer',
  };
});
