'use client';

import { useEffect, useState } from 'react';
import { useCalendarStore, type CalendarView } from '@/lib/store/calendar-store';
import type { Content, Campaign, Taxonomy } from '@/lib/data/types';
import { EditorialCalendar } from './editorial-calendar';
import { WeekView } from './week-view';
import { DayView } from './day-view';
import { ContentPanel } from '../content/content-panel';

type Props = {
  workspaceId: string;
  initialTaxonomy: Taxonomy;
  initialContents: Content[];
  initialCampaigns: Campaign[];
};

const VIEW_TABS: { id: CalendarView; label: string }[] = [
  { id: 'month', label: 'Mês' },
  { id: 'week', label: 'Semana' },
  { id: 'day', label: 'Dia' },
];

export function CalendarShell({
  workspaceId,
  initialTaxonomy,
  initialContents,
  initialCampaigns,
}: Props) {
  const hydrate = useCalendarStore((s) => s.hydrate);
  const view = useCalendarStore((s) => s.view);
  const setView = useCalendarStore((s) => s.setView);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    hydrate({
      contents: initialContents,
      campaigns: initialCampaigns,
      taxonomy: initialTaxonomy,
    });
    setHydrated(true);
  }, [hydrate, initialContents, initialCampaigns, initialTaxonomy]);

  if (!hydrated) {
    return (
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <div>
            <div
              style={{
                width: 120,
                height: 24,
                borderRadius: 6,
                background: 'var(--surface-3)',
                animation: 'skeleton-pulse 1.5s ease-in-out infinite',
              }}
            />
            <div
              style={{
                width: 200,
                height: 14,
                borderRadius: 6,
                background: 'var(--surface-3)',
                marginTop: 8,
                animation: 'skeleton-pulse 1.5s ease-in-out infinite',
              }}
            />
          </div>
          <div
            style={{
              width: 160,
              height: 36,
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-3)',
              animation: 'skeleton-pulse 1.5s ease-in-out infinite',
            }}
          />
        </div>
        <div
          style={{
            height: 'calc(100vh - 160px)',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--surface-3)',
            animation: 'skeleton-pulse 1.5s ease-in-out infinite',
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Calendário</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            Planejamento editorial e campanhas.
          </div>
        </div>
        <div
          role="tablist"
          style={{
            display: 'flex',
            gap: 4,
            background: 'var(--surface-3)',
            padding: 4,
            borderRadius: 'var(--radius-md)',
          }}
        >
          {VIEW_TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={view === tab.id}
              onClick={() => setView(tab.id)}
              style={{
                padding: '6px 14px',
                background: view === tab.id ? 'var(--surface)' : 'transparent',
                color: view === tab.id ? 'var(--text)' : 'var(--text-muted)',
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: view === tab.id ? 'var(--shadow-sm)' : 'none',
                transition: 'background 150ms ease, color 150ms ease, box-shadow 150ms ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {view === 'month' && <EditorialCalendar workspaceId={workspaceId} />}
      {view === 'week' && <WeekView workspaceId={workspaceId} />}
      {view === 'day' && <DayView workspaceId={workspaceId} />}

      <ContentPanel workspaceId={workspaceId} />
    </div>
  );
}
