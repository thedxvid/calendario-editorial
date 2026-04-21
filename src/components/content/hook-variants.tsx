'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import type { HookVisual, HookWritten } from '@/lib/data/types';
import {
  listHooksVisual,
  listHooksWritten,
  selectHookVisual,
  selectHookWritten,
  updateHookWritten,
  deleteHookWritten,
  deleteHookVisual,
} from '@/lib/data/hook-actions';
import { AiGenerateButton } from './ai-generate-button';

export function HookVariants({ contentId }: { contentId: string }) {
  const [written, setWritten] = useState<HookWritten[]>([]);
  const [visual, setVisual] = useState<HookVisual[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const [w, v] = await Promise.all([listHooksWritten(contentId), listHooksVisual(contentId)]);
    setWritten(w);
    setVisual(v);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, [contentId]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section>
        <h3 style={sectionTitle()}>Hooks escritos</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {loading ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Carregando…</div>
          ) : written.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Nenhum hook ainda. Gere com IA abaixo.
            </div>
          ) : (
            written.map((h) => (
              <WrittenRow
                key={h.id}
                hook={h}
                onSelect={async () => {
                  await selectHookWritten(h.id, contentId);
                  await refresh();
                }}
                onChange={async (text) => {
                  await updateHookWritten(h.id, text);
                }}
                onDelete={async () => {
                  await deleteHookWritten(h.id);
                  await refresh();
                }}
              />
            ))
          )}
        </div>
        <AiGenerateButton
          kind="hooks_written"
          contentId={contentId}
          date={null}
          pillarId={null}
        />
      </section>

      <section>
        <h3 style={sectionTitle()}>Hooks visuais (thumbnails)</h3>
        {loading ? (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Carregando…</div>
        ) : visual.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Nenhum visual ainda. Gere com IA abaixo.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: 12,
            }}
          >
            {visual.map((h) => (
              <VisualCard
                key={h.id}
                hook={h}
                onSelect={async () => {
                  await selectHookVisual(h.id, contentId);
                  await refresh();
                }}
                onDelete={async () => {
                  if (!confirm('Excluir este hook visual?')) return;
                  await deleteHookVisual(h.id);
                  await refresh();
                }}
              />
            ))}
          </div>
        )}
        <AiGenerateButton
          kind="hooks_visual"
          contentId={contentId}
          date={null}
          pillarId={null}
        />
      </section>
    </div>
  );
}

function WrittenRow({
  hook,
  onSelect,
  onChange,
  onDelete,
}: {
  hook: HookWritten;
  onSelect: () => void;
  onChange: (text: string) => Promise<void>;
  onDelete: () => void;
}) {
  const [text, setText] = useState(hook.text);
  const [dirty, setDirty] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'start',
        gap: 8,
        padding: 10,
        background: hook.is_selected ? 'var(--coda-orange-soft)' : 'var(--surface-2)',
        border: `1px solid ${hook.is_selected ? 'var(--coda-orange)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-sm)',
      }}
    >
      <button
        type="button"
        onClick={onSelect}
        title={hook.is_selected ? 'Selecionado' : 'Marcar como favorito'}
        style={{
          width: 18,
          height: 18,
          marginTop: 4,
          borderRadius: '50%',
          border: `2px solid ${hook.is_selected ? 'var(--coda-orange)' : 'var(--border-strong)'}`,
          background: hook.is_selected ? 'var(--coda-orange)' : 'transparent',
          cursor: 'pointer',
          padding: 0,
          flexShrink: 0,
        }}
      />
      <textarea
        value={text}
        rows={2}
        onChange={(e) => {
          setText(e.target.value);
          setDirty(true);
        }}
        onBlur={async () => {
          if (dirty) {
            await onChange(text);
            setDirty(false);
            toast.success('Atualizado');
          }
        }}
        style={{
          flex: 1,
          padding: 6,
          border: 'none',
          background: 'transparent',
          fontSize: 13,
          color: 'var(--text)',
          resize: 'vertical',
          outline: 'none',
        }}
      />
      <button
        onClick={onDelete}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--text-subtle)',
          cursor: 'pointer',
          fontSize: 16,
          padding: 0,
        }}
      >
        ✕
      </button>
    </div>
  );
}

function VisualCard({
  hook,
  onSelect,
  onDelete,
}: {
  hook: HookVisual;
  onSelect: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      style={{
        position: 'relative',
        border: `2px solid ${hook.is_selected ? 'var(--coda-orange)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        cursor: 'pointer',
        background: 'var(--surface-2)',
      }}
      onClick={onSelect}
    >
      {hook.image_url ? (
        <Image
          src={hook.image_url}
          alt={hook.prompt ?? 'Hook visual'}
          width={400}
          height={500}
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      ) : (
        <div style={{ padding: 24, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
          Sem imagem
        </div>
      )}
      {hook.prompt && (
        <div
          style={{
            padding: 8,
            fontSize: 11,
            color: 'var(--text-muted)',
            borderTop: '1px solid var(--border)',
            background: 'var(--surface)',
            maxHeight: 60,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: 2,
          }}
        >
          {hook.prompt}
        </div>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          background: 'rgba(0,0,0,0.6)',
          color: '#fff',
          border: 'none',
          width: 22,
          height: 22,
          borderRadius: '50%',
          fontSize: 12,
          cursor: 'pointer',
        }}
      >
        ✕
      </button>
      {hook.is_selected && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            left: 6,
            background: 'var(--coda-orange)',
            color: '#fff',
            padding: '2px 8px',
            fontSize: 10,
            fontWeight: 600,
            borderRadius: 'var(--radius-sm)',
          }}
        >
          FAVORITO
        </div>
      )}
    </div>
  );
}

function sectionTitle(): React.CSSProperties {
  return {
    fontSize: 13,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    color: 'var(--text-muted)',
    marginBottom: 8,
    marginTop: 0,
  };
}
