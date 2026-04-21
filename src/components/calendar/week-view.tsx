'use client';

import { useMemo } from 'react';
import { useCalendarStore } from '@/lib/store/calendar-store';
import { STATUS_COLOR, STATUS_LABEL, type ContentStatus } from '@/lib/data/types';
import { startOfWeek, addDays, format, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Props = { workspaceId: string };

const DEFAULT_STATUSES: ContentStatus[] = ['ideia', 'roteirizado', 'gravar'];

export function WeekView({ workspaceId: _workspaceId }: Props) {
  const cursor = useCalendarStore((s) => s.cursor);
  const contents = useCalendarStore((s) => s.contents);
  const campaigns = useCalendarStore((s) => s.campaigns);
  const taxonomy = useCalendarStore((s) => s.taxonomy);
  const setSelectedContent = useCalendarStore((s) => s.setSelectedContent);
  const setCursor = useCalendarStore((s) => s.setCursor);

  const weekStart = useMemo(() => startOfWeek(cursor, { weekStartsOn: 0 }), [cursor]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const pillarsById = useMemo(
    () => Object.fromEntries(taxonomy.pillars.map((p) => [p.id, p])),
    [taxonomy.pillars],
  );

  const formatsById = useMemo(
    () => Object.fromEntries(taxonomy.formats.map((f) => [f.id, f])),
    [taxonomy.formats],
  );

  function contentsForDay(day: Date) {
    return contents
      .filter((c) => {
        const target = c.record_date ?? c.scheduled_date;
        if (!isSameDay(parseISO(target), day)) return false;
        return DEFAULT_STATUSES.includes(c.status);
      });
  }

  function campaignsForDay(day: Date) {
    return campaigns.filter((c) => {
      const s = parseISO(c.start_date);
      const e = parseISO(c.end_date);
      return day >= s && day <= addDays(e, 1);
    });
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <button
          onClick={() => setCursor(addDays(cursor, -7))}
          style={navBtn()}
        >
          ←
        </button>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
          {format(weekStart, "dd 'de' MMM", { locale: ptBR })} —{' '}
          {format(addDays(weekStart, 6), "dd 'de' MMM, yyyy", { locale: ptBR })}
        </div>
        <button onClick={() => setCursor(addDays(cursor, 7))} style={navBtn()}>
          →
        </button>
        <button onClick={() => setCursor(new Date())} style={{ ...navBtn(), marginLeft: 8 }}>
          Hoje
        </button>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
          Mostrando: {DEFAULT_STATUSES.map((s) => STATUS_LABEL[s]).join(' · ')}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 8,
          height: 'calc(100vh - var(--header-height) - 120px)',
        }}
      >
        {days.map((day) => {
          const dayContents = contentsForDay(day);
          const dayCampaigns = campaignsForDay(day);
          const isToday = isSameDay(day, new Date());
          return (
            <div
              key={day.toISOString()}
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                border: `1px solid ${isToday ? 'var(--coda-orange)' : 'var(--border)'}`,
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '8px 10px',
                  borderBottom: '1px solid var(--border)',
                  background: isToday ? 'var(--coda-orange-soft)' : 'var(--surface-2)',
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {format(day, 'EEE', { locale: ptBR })}
                </div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{format(day, 'd')}</div>
                {dayCampaigns.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      marginTop: 6,
                      padding: '2px 6px',
                      fontSize: 10,
                      fontWeight: 600,
                      color: '#fff',
                      background: c.color,
                      borderRadius: 4,
                      display: 'inline-block',
                    }}
                  >
                    ⚑ {c.name}
                  </div>
                ))}
              </div>

              <div
                style={{
                  flex: 1,
                  padding: 8,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  overflow: 'auto',
                }}
              >
                {dayContents.length === 0 ? (
                  <div style={{ fontSize: 11, color: 'var(--text-subtle)', textAlign: 'center', padding: '20px 0' }}>
                    Sem conteúdos
                  </div>
                ) : (
                  dayContents.map((c) => {
                    const pillar = c.pillar_id ? pillarsById[c.pillar_id] : null;
                    const fmt = c.format_id ? formatsById[c.format_id] : null;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedContent(c.id)}
                        style={{
                          textAlign: 'left',
                          padding: '6px 8px',
                          background: pillar ? pillar.color + '1A' : 'var(--surface-3)',
                          borderLeft: `3px solid ${pillar?.color ?? 'var(--status-ideia)'}`,
                          border: '1px solid var(--border)',
                          borderLeftWidth: 3,
                          borderRadius: 4,
                          cursor: 'pointer',
                          fontSize: 12,
                          color: 'var(--text)',
                        }}
                      >
                        <div style={{ fontWeight: 600, marginBottom: 2 }}>
                          {c.idea_title || 'Sem título'}
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span
                            style={{
                              color: STATUS_COLOR[c.status],
                              fontWeight: 600,
                            }}
                          >
                            {STATUS_LABEL[c.status]}
                          </span>
                          {fmt && <span>· {fmt.label}</span>}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <AiGenerateInline date={day} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AiGenerateInline({ date }: { date: Date }) {
  const setSelectedContent = useCalendarStore((s) => s.setSelectedContent);
  return (
    <button
      onClick={() => setSelectedContent('__new__:' + format(date, 'yyyy-MM-dd'))}
      style={{
        padding: '6px 8px',
        background: 'transparent',
        borderTop: '1px dashed var(--border)',
        color: 'var(--coda-orange)',
        fontSize: 11,
        fontWeight: 600,
        cursor: 'pointer',
        border: 'none',
        borderTopStyle: 'dashed',
        borderTopWidth: 1,
        borderTopColor: 'var(--border)',
      }}
    >
      + Fazer com IA
    </button>
  );
}

function navBtn(): React.CSSProperties {
  return {
    padding: '4px 10px',
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 13,
    cursor: 'pointer',
  };
}
