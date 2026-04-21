// @ts-nocheck — Schedule-X event callbacks use custom props; DB types are placeholder
'use client';

import { useEffect, useMemo } from 'react';
import { useNextCalendarApp, ScheduleXCalendar } from '@schedule-x/react';
import { createViewMonthGrid, createViewMonthAgenda } from '@schedule-x/calendar';
import { createEventsServicePlugin } from '@schedule-x/events-service';
import '@schedule-x/theme-default/dist/index.css';
import { useCalendarStore } from '@/lib/store/calendar-store';
import { STATUS_LABEL } from '@/lib/data/types';

type Props = { workspaceId: string };

export function EditorialCalendar({ workspaceId: _workspaceId }: Props) {
  const contents = useCalendarStore((s) => s.contents);
  const campaigns = useCalendarStore((s) => s.campaigns);
  const taxonomy = useCalendarStore((s) => s.taxonomy);
  const setSelectedContent = useCalendarStore((s) => s.setSelectedContent);

  const eventsService = useMemo(() => createEventsServicePlugin(), []);

  const pillarsById = useMemo(
    () => Object.fromEntries(taxonomy.pillars.map((p) => [p.id, p])),
    [taxonomy.pillars],
  );

  // Calendars definidos pelos pilares + um calendário especial para campanhas
  const calendars = useMemo(() => {
    const out: Record<string, { colorName: string; lightColors: { main: string; container: string; onContainer: string } }> = {};
    for (const p of taxonomy.pillars) {
      out[`pillar_${p.slug}`] = {
        colorName: `pillar_${p.slug}`,
        lightColors: {
          main: p.color,
          container: p.color + '33',
          onContainer: '#161613',
        },
      };
    }
    out['campaign'] = {
      colorName: 'campaign',
      lightColors: {
        main: '#E8734A',
        container: '#E8734A22',
        onContainer: '#161613',
      },
    };
    out['content_none'] = {
      colorName: 'content_none',
      lightColors: {
        main: '#6B7280',
        container: '#6B728033',
        onContainer: '#161613',
      },
    };
    return out;
  }, [taxonomy.pillars]);

  // Map contents + campaigns → Schedule-X events
  const events = useMemo(() => {
    const out: Array<{
      id: string;
      title: string;
      start: string;
      end: string;
      calendarId: string;
      _editorialKind: 'content' | 'campaign';
      _contentId?: string;
    }> = [];

    for (const c of contents) {
      const pillar = c.pillar_id ? pillarsById[c.pillar_id] : null;
      const title =
        c.idea_title ??
        `${STATUS_LABEL[c.status]}${pillar ? ' · ' + pillar.label : ''}`;
      out.push({
        id: `content_${c.id}`,
        title,
        start: c.scheduled_date,
        end: c.scheduled_date,
        calendarId: pillar ? `pillar_${pillar.slug}` : 'content_none',
        _editorialKind: 'content',
        _contentId: c.id,
      });
    }

    for (const camp of campaigns) {
      out.push({
        id: `campaign_${camp.id}`,
        title: `⚑ ${camp.name}`,
        start: camp.start_date,
        end: camp.end_date,
        calendarId: 'campaign',
        _editorialKind: 'campaign',
      });
    }

    return out;
  }, [contents, campaigns, pillarsById]);

  const calendar = useNextCalendarApp({
    views: [createViewMonthGrid(), createViewMonthAgenda()],
    defaultView: 'month-grid',
    events,
    calendars,
    plugins: [eventsService],
    locale: 'pt-BR',
    firstDayOfWeek: 0,
    callbacks: {
      onEventClick: (ev) => {
        // @ts-expect-error — custom props attached above
        const kind = ev._editorialKind;
        // @ts-expect-error
        const contentId = ev._contentId;
        if (kind === 'content' && contentId) {
          setSelectedContent(contentId);
        }
      },
      onClickDate: (dateStr) => {
        // Abre side panel vazio numa data
        setSelectedContent('__new__:' + dateStr);
      },
    },
  });

  // Re-sync quando contents/campaigns mudarem (upsert/remove no store)
  useEffect(() => {
    if (!calendar) return;
    eventsService.set(events);
  }, [calendar, eventsService, events]);

  if (!calendar) return null;

  return <ScheduleXCalendar calendarApp={calendar} />;
}
