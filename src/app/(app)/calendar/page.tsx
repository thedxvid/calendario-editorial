import { getWorkspaceContext } from '@/lib/data/workspace';
import { loadTaxonomy, loadContents, loadCampaigns } from '@/lib/data/queries';
import { CalendarShell } from '@/components/calendar/calendar-shell';

export const dynamic = 'force-dynamic';

export default async function CalendarPage() {
  const ctx = await getWorkspaceContext();
  if (!ctx) return null;

  const [taxonomy, contents, campaigns] = await Promise.all([
    loadTaxonomy(),
    loadContents(ctx.workspaceId),
    loadCampaigns(ctx.workspaceId),
  ]);

  return (
    <CalendarShell
      workspaceId={ctx.workspaceId}
      initialTaxonomy={taxonomy}
      initialContents={contents}
      initialCampaigns={campaigns}
    />
  );
}
