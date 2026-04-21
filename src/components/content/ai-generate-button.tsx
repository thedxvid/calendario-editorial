'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useCalendarStore } from '@/lib/store/calendar-store';

type Kind = 'full_content' | 'idea_only' | 'script_only' | 'hooks_written' | 'hooks_visual' | 'stories';

type Props = {
  kind: Kind;
  contentId: string | null;
  date: string | null;
  pillarId: string | null;
};

const KIND_LABEL: Record<Kind, string> = {
  full_content: 'Fazer ideia completa com IA',
  idea_only: 'Gerar ideia',
  script_only: 'Gerar roteiro',
  hooks_written: 'Gerar hooks escritos',
  hooks_visual: 'Gerar hooks visuais',
  stories: 'Gerar sequência de stories',
};

export function AiGenerateButton({ kind, contentId, date, pillarId }: Props) {
  const [loading, setLoading] = useState(false);
  const upsertContent = useCalendarStore((s) => s.upsertContent);

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/generate-content', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, content_id: contentId, date, pillar_id: pillarId }),
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(err || 'Erro ao gerar');
      }
      const data = await res.json();
      if (data.content) upsertContent(data.content);
      toast.success('Geração concluída.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao gerar');
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 16px',
        background: 'linear-gradient(135deg, var(--coda-orange), var(--coda-orange-hover))',
        color: '#fff',
        border: 'none',
        borderRadius: 'var(--radius-md)',
        fontSize: 13,
        fontWeight: 600,
        cursor: loading ? 'wait' : 'pointer',
        opacity: loading ? 0.6 : 1,
        marginTop: 12,
      }}
    >
      {loading ? 'Gerando…' : `✨ ${KIND_LABEL[kind]}`}
    </button>
  );
}
