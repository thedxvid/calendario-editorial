'use client';

import { useMemo } from 'react';
import { useCalendarStore } from '@/lib/store/calendar-store';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/data/types';
import { format, addDays, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Props = { workspaceId: string };

export function DayView({ workspaceId: _workspaceId }: Props) {
  const cursor = useCalendarStore((s) => s.cursor);
  const setCursor = useCalendarStore((s) => s.setCursor);
  const contents = useCalendarStore((s) => s.contents);
  const campaigns = useCalendarStore((s) => s.campaigns);
  const taxonomy = useCalendarStore((s) => s.taxonomy);
  const setSelectedContent = useCalendarStore((s) => s.setSelectedContent);

  const pillarsById = useMemo(
    () => Object.fromEntries(taxonomy.pillars.map((p) => [p.id, p])),
    [taxonomy.pillars],
  );

  const dayContents = useMemo(
    () =>
      contents.filter((c) => {
        const target = c.record_date ?? c.scheduled_date;
        return isSameDay(parseISO(target), cursor);
      }),
    [contents, cursor],
  );

  const activeCampaigns = useMemo(
    () =>
      campaigns.filter((c) => {
        const s = parseISO(c.start_date);
        const e = parseISO(c.end_date);
        return cursor >= s && cursor <= addDays(e, 1);
      }),
    [campaigns, cursor],
  );

  const dateStr = format(cursor, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 16,
        }}
      >
        <button onClick={() => setCursor(addDays(cursor, -1))} style={navBtn()}>
          ←
        </button>
        <div style={{ fontSize: 16, fontWeight: 600, textTransform: 'capitalize' }}>
          {dateStr}
        </div>
        <button onClick={() => setCursor(addDays(cursor, 1))} style={navBtn()}>
          →
        </button>
        <button onClick={() => setCursor(new Date())} style={{ ...navBtn(), marginLeft: 8 }}>
          Hoje
        </button>
      </div>

      {activeCampaigns.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {activeCampaigns.map((camp) => (
            <div
              key={camp.id}
              style={{
                padding: '10px 14px',
                background: camp.color,
                color: '#fff',
                borderRadius: 'var(--radius-md)',
                marginBottom: 8,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              ⚑ Campanha ativa: {camp.name}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {dayContents.length === 0 ? (
          <div
            style={{
              padding: 32,
              background: 'var(--surface)',
              border: '1px dashed var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              textAlign: 'center',
              color: 'var(--text-muted)',
            }}
          >
            Nenhum conteúdo agendado para este dia.
            <div style={{ marginTop: 12 }}>
              <button
                onClick={() =>
                  setSelectedContent('__new__:' + format(cursor, 'yyyy-MM-dd'))
                }
                style={{
                  padding: '10px 20px',
                  background: 'var(--coda-orange)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Fazer com IA
              </button>
            </div>
          </div>
        ) : (
          dayContents.map((c) => {
            const pillar = c.pillar_id ? pillarsById[c.pillar_id] : null;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedContent(c.id)}
                style={{
                  textAlign: 'left',
                  padding: 16,
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderLeft: `4px solid ${pillar?.color ?? 'var(--status-ideia)'}`,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                      {c.idea_title || 'Sem título'}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {c.idea_angle || 'Sem ângulo definido.'}
                    </div>
                  </div>
                  <div
                    className="pill"
                    style={{
                      background: STATUS_COLOR[c.status] + '22',
                      color: STATUS_COLOR[c.status],
                    }}
                  >
                    {STATUS_LABEL[c.status]}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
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
