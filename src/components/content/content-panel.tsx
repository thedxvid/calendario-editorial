'use client';

import { useEffect, useState } from 'react';
import { useCalendarStore } from '@/lib/store/calendar-store';
import { ContentEditor } from './content-editor';

type Props = { workspaceId: string };

export function ContentPanel({ workspaceId }: Props) {
  const selectedContentId = useCalendarStore((s) => s.selectedContentId);
  const setSelectedContent = useCalendarStore((s) => s.setSelectedContent);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || !selectedContentId) return null;

  const isNew = selectedContentId.startsWith('__new__:');
  const newDate = isNew ? selectedContentId.slice('__new__:'.length) : null;
  const contentId = isNew ? null : selectedContentId;

  return (
    <>
      <div
        onClick={() => setSelectedContent(null)}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.2)',
          zIndex: 40,
        }}
      />
      <aside
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(720px, 90vw)',
          background: 'var(--surface)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 50,
          overflow: 'auto',
        }}
      >
        <ContentEditor
          workspaceId={workspaceId}
          contentId={contentId}
          newDate={newDate}
          onClose={() => setSelectedContent(null)}
        />
      </aside>
    </>
  );
}
