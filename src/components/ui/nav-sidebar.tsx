'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, Megaphone, Package, LogOut } from 'lucide-react';
import { SignoutButton } from './signout-button';

const NAV_ITEMS = [
  { href: '/calendar', label: 'Calendário', Icon: CalendarDays },
  { href: '/campaigns', label: 'Campanhas', Icon: Megaphone },
  { href: '/products', label: 'Produtos', Icon: Package },
];

export function NavSidebar({ workspaceName }: { workspaceName: string }) {
  const pathname = usePathname();

  return (
    <aside
      style={{
        background: 'var(--surface-2)',
        borderRight: '1px solid var(--border)',
        padding: '20px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <div style={{ padding: '0 8px 20px', borderBottom: '1px solid var(--border)', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span
            style={{
              color: 'var(--coda-orange)',
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            ✳
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.01em' }}>
            CODA
          </span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-subtle)', letterSpacing: 0.6, textTransform: 'uppercase' }}>
          Workspace
        </div>
        <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2, color: 'var(--text)' }}>
          {workspaceName}
        </div>
      </div>

      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + '/');
        return (
          <Link
            key={href}
            href={href}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 12px',
              borderRadius: 'var(--radius-sm)',
              color: active ? 'var(--coda-orange)' : 'var(--text-muted)',
              textDecoration: 'none',
              fontSize: 14,
              fontWeight: active ? 600 : 500,
              background: active ? 'var(--coda-orange-soft)' : 'transparent',
              transition: 'background 150ms ease, color 150ms ease',
            }}
          >
            <Icon size={16} strokeWidth={active ? 2.5 : 2} />
            {label}
          </Link>
        );
      })}

      <div style={{ flex: 1 }} />
      <SignoutButton />
    </aside>
  );
}
