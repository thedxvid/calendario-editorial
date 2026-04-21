import { redirect } from 'next/navigation';
import { getWorkspaceContext } from '@/lib/data/workspace';
import { NavSidebar } from '@/components/ui/nav-sidebar';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getWorkspaceContext();
  if (!ctx) redirect('/login');

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'var(--sidebar-width) 1fr',
        minHeight: '100vh',
      }}
    >
      <NavSidebar workspaceName={ctx.workspaceName} />
      <main style={{ padding: 24, overflow: 'auto' }}>{children}</main>
    </div>
  );
}
