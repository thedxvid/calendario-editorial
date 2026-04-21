import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getWorkspaceContext } from '@/lib/data/workspace';
import { SignoutButton } from '@/components/ui/signout-button';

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
      <aside
        style={{
          background: 'var(--surface-2)',
          borderRight: '1px solid var(--border)',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        <div style={{ padding: '0 8px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontSize: 12, color: 'var(--text-subtle)', letterSpacing: 0.8 }}>
            WORKSPACE
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>{ctx.workspaceName}</div>
        </div>

        <NavLink href="/calendar" label="Calendário" />
        <NavLink href="/campaigns" label="Campanhas" />
        <NavLink href="/products" label="Produtos" />

        <div style={{ flex: 1 }} />
        <SignoutButton />
      </aside>

      <main style={{ padding: 24, overflow: 'auto' }}>{children}</main>
    </div>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      style={{
        display: 'block',
        padding: '8px 12px',
        borderRadius: 'var(--radius-sm)',
        color: 'var(--text)',
        textDecoration: 'none',
        fontSize: 14,
        fontWeight: 500,
      }}
    >
      {label}
    </Link>
  );
}
