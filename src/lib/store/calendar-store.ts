'use client';

import { create } from 'zustand';
import type { Content, Campaign, Taxonomy } from '@/lib/data/types';

export type CalendarView = 'month' | 'week' | 'day';

type CalendarState = {
  view: CalendarView;
  cursor: Date; // data de referência (centro da view)
  selectedContentId: string | null;
  contents: Content[];
  campaigns: Campaign[];
  taxonomy: Taxonomy;

  setView: (v: CalendarView) => void;
  setCursor: (d: Date) => void;
  setSelectedContent: (id: string | null) => void;
  hydrate: (data: {
    contents: Content[];
    campaigns: Campaign[];
    taxonomy: Taxonomy;
  }) => void;
  upsertContent: (c: Content) => void;
  removeContent: (id: string) => void;
  upsertCampaign: (c: Campaign) => void;
};

export const useCalendarStore = create<CalendarState>((set) => ({
  view: 'month',
  cursor: new Date(),
  selectedContentId: null,
  contents: [],
  campaigns: [],
  taxonomy: { pillars: [], platforms: [], formats: [] },

  setView: (v) => set({ view: v }),
  setCursor: (d) => set({ cursor: d }),
  setSelectedContent: (id) => set({ selectedContentId: id }),
  hydrate: ({ contents, campaigns, taxonomy }) =>
    set({ contents, campaigns, taxonomy }),
  upsertContent: (c) =>
    set((s) => {
      const idx = s.contents.findIndex((x) => x.id === c.id);
      const next = [...s.contents];
      if (idx >= 0) next[idx] = c;
      else next.push(c);
      return { contents: next };
    }),
  removeContent: (id) =>
    set((s) => ({ contents: s.contents.filter((x) => x.id !== id) })),
  upsertCampaign: (c) =>
    set((s) => {
      const idx = s.campaigns.findIndex((x) => x.id === c.id);
      const next = [...s.campaigns];
      if (idx >= 0) next[idx] = c;
      else next.push(c);
      return { campaigns: next };
    }),
}));
