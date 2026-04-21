import { getWorkspaceContext } from '@/lib/data/workspace';
import { loadCampaigns } from '@/lib/data/queries';
import { listProducts } from '@/lib/data/campaign-actions';
import { CampaignsClient } from './campaigns-client';

export const dynamic = 'force-dynamic';

export default async function CampaignsPage() {
  const ctx = await getWorkspaceContext();
  if (!ctx) return null;
  const [products, campaigns] = await Promise.all([
    listProducts(),
    loadCampaigns(ctx.workspaceId),
  ]);
  return <CampaignsClient initialProducts={products} initialCampaigns={campaigns} />;
}
