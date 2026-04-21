'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCalendarStore } from '@/lib/store/calendar-store';
import {
  STATUS_LABEL,
  type Content,
  type ContentStatus,
} from '@/lib/data/types';
import { createContent, updateContent, deleteContent } from '@/lib/data/content-actions';
import { AiGenerateButton } from './ai-generate-button';
import { HookVariants } from './hook-variants';
import { StorySequence } from './story-sequence';

type Props = {
  workspaceId: string;
  contentId: string | null;
  newDate: string | null;
  onClose: () => void;
};

type Tab = 'ideia' | 'roteiro' | 'hooks' | 'legenda' | 'stories';
const TABS: { id: Tab; label: string }[] = [
  { id: 'ideia', label: 'Ideia' },
  { id: 'roteiro', label: 'Roteiro' },
  { id: 'hooks', label: 'Hooks' },
  { id: 'legenda', label: 'Legenda + CTA' },
  { id: 'stories', label: 'Stories' },
];

const STATUS_OPTIONS: ContentStatus[] = [
  'ideia',
  'roteirizado',
  'gravar',
  'editar',
  'agendado',
  'publicado',
];

export function ContentEditor({
  workspaceId: _workspaceId,
  contentId,
  newDate,
  onClose,
}: Props) {
  const contents = useCalendarStore((s) => s.contents);
  const taxonomy = useCalendarStore((s) => s.taxonomy);
  const campaigns = useCalendarStore((s) => s.campaigns);
  const upsertContent = useCalendarStore((s) => s.upsertContent);
  const removeContent = useCalendarStore((s) => s.removeContent);

  const existing = contentId ? contents.find((c) => c.id === contentId) ?? null : null;

  const [draft, setDraft] = useState<Partial<Content>>(() => ({
    scheduled_date: existing?.scheduled_date ?? newDate ?? new Date().toISOString().slice(0, 10),
    record_date: existing?.record_date ?? null,
    pillar_id: existing?.pillar_id ?? null,
    format_id: existing?.format_id ?? null,
    platform_ids: existing?.platform_ids ?? [],
    campaign_id: existing?.campaign_id ?? null,
    status: existing?.status ?? 'ideia',
    idea_title: existing?.idea_title ?? '',
    idea_angle: existing?.idea_angle ?? '',
    script: existing?.script ?? '',
    caption: existing?.caption ?? '',
    cta: existing?.cta ?? '',
  }));
  const [tab, setTab] = useState<Tab>('ideia');
  const [saving, setSaving] = useState(false);

  // Recarrega draft quando muda o id selecionado
  useEffect(() => {
    if (existing) {
      setDraft({
        scheduled_date: existing.scheduled_date,
        record_date: existing.record_date,
        pillar_id: existing.pillar_id,
        format_id: existing.format_id,
        platform_ids: existing.platform_ids,
        campaign_id: existing.campaign_id,
        status: existing.status,
        idea_title: existing.idea_title ?? '',
        idea_angle: existing.idea_angle ?? '',
        script: existing.script ?? '',
        caption: existing.caption ?? '',
        cta: existing.cta ?? '',
      });
    }
  }, [existing]);

  const activeCampaigns = useMemo(() => {
    if (!draft.scheduled_date) return [];
    const d = draft.scheduled_date;
    return campaigns.filter((c) => d >= c.start_date && d <= c.end_date);
  }, [campaigns, draft.scheduled_date]);

  async function handleSave() {
    if (!draft.scheduled_date) {
      toast.error('Data de publicação é obrigatória.');
      return;
    }
    setSaving(true);
    try {
      if (existing) {
        const updated = await updateContent(existing.id, draft);
        upsertContent(updated);
        toast.success('Atualizado.');
      } else {
        const created = await createContent({
          scheduled_date: draft.scheduled_date,
          record_date: draft.record_date,
          pillar_id: draft.pillar_id,
          format_id: draft.format_id,
          platform_ids: draft.platform_ids ?? [],
          campaign_id: draft.campaign_id,
          status: draft.status ?? 'ideia',
          idea_title: draft.idea_title,
          idea_angle: draft.idea_angle,
          script: draft.script,
          caption: draft.caption,
          cta: draft.cta,
        });
        upsertContent(created);
        toast.success('Criado.');
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!existing) return;
    if (!confirm('Excluir este conteúdo?')) return;
    try {
      await deleteContent(existing.id);
      removeContent(existing.id);
      toast.success('Excluído.');
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao excluir');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {existing ? 'Editar conteúdo' : 'Novo conteúdo'}
          </div>
          <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>
            {draft.idea_title || 'Sem título'}
          </div>
          {activeCampaigns.length > 0 && (
            <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
              {activeCampaigns.map((c) => (
                <span
                  key={c.id}
                  className="pill"
                  style={{ background: c.color, color: '#fff' }}
                >
                  ⚑ {c.name}
                </span>
              ))}
            </div>
          )}
        </div>
        <button onClick={onClose} style={iconBtn()}>✕</button>
      </header>

      <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
        <Row label="Data de publicação">
          <input
            type="date"
            value={draft.scheduled_date ?? ''}
            onChange={(e) => setDraft({ ...draft, scheduled_date: e.target.value })}
            style={input()}
          />
        </Row>
        <Row label="Dia de gravação">
          <input
            type="date"
            value={draft.record_date ?? ''}
            onChange={(e) => setDraft({ ...draft, record_date: e.target.value || null })}
            style={input()}
          />
        </Row>
        <Row label="Status">
          <select
            value={draft.status ?? 'ideia'}
            onChange={(e) => setDraft({ ...draft, status: e.target.value as ContentStatus })}
            style={input()}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Pilar">
          <select
            value={draft.pillar_id ?? ''}
            onChange={(e) => setDraft({ ...draft, pillar_id: e.target.value || null })}
            style={input()}
          >
            <option value="">—</option>
            {taxonomy.pillars.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.target_percentage}%)
              </option>
            ))}
          </select>
        </Row>
        <Row label="Formato">
          <select
            value={draft.format_id ?? ''}
            onChange={(e) => setDraft({ ...draft, format_id: e.target.value || null })}
            style={input()}
          >
            <option value="">—</option>
            {taxonomy.formats.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Plataformas">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {taxonomy.platforms.map((p) => {
              const checked = (draft.platform_ids ?? []).includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    const current = draft.platform_ids ?? [];
                    setDraft({
                      ...draft,
                      platform_ids: checked
                        ? current.filter((x) => x !== p.id)
                        : [...current, p.id],
                    });
                  }}
                  className="pill"
                  style={{
                    background: checked ? 'var(--coda-orange)' : 'var(--surface-3)',
                    color: checked ? '#fff' : 'var(--text-muted)',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </Row>
      </div>

      <nav
        role="tablist"
        style={{
          display: 'flex',
          gap: 2,
          borderBottom: '1px solid var(--border)',
          padding: '0 20px',
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '12px 14px',
              background: 'transparent',
              border: 'none',
              borderBottom: `2px solid ${tab === t.id ? 'var(--coda-orange)' : 'transparent'}`,
              color: tab === t.id ? 'var(--text)' : 'var(--text-muted)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div style={{ flex: 1, padding: 20, overflow: 'auto' }}>
        {tab === 'ideia' && (
          <div>
            <label style={label()}>Título da ideia</label>
            <input
              type="text"
              value={draft.idea_title ?? ''}
              onChange={(e) => setDraft({ ...draft, idea_title: e.target.value })}
              placeholder="Ex: Como fiz um SaaS em 30s com Claude Code"
              style={{ ...input(), fontSize: 16 }}
            />
            <label style={{ ...label(), marginTop: 16 }}>Ângulo</label>
            <textarea
              rows={4}
              value={draft.idea_angle ?? ''}
              onChange={(e) => setDraft({ ...draft, idea_angle: e.target.value })}
              placeholder="Que perspectiva / ângulo vai usar?"
              style={input()}
            />
            <div style={{ marginTop: 20 }}>
              <AiGenerateButton
                kind="full_content"
                contentId={existing?.id ?? null}
                date={draft.scheduled_date ?? null}
                pillarId={draft.pillar_id ?? null}
              />
            </div>
          </div>
        )}

        {tab === 'roteiro' && (
          <div>
            <label style={label()}>Roteiro</label>
            <textarea
              rows={18}
              value={draft.script ?? ''}
              onChange={(e) => setDraft({ ...draft, script: e.target.value })}
              placeholder="Bloco a bloco: gancho → desenvolvimento → prova → CTA."
              style={{ ...input(), fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: 13 }}
            />
            <AiGenerateButton
              kind="script_only"
              contentId={existing?.id ?? null}
              date={draft.scheduled_date ?? null}
              pillarId={draft.pillar_id ?? null}
            />
          </div>
        )}

        {tab === 'hooks' && (
          <HooksTab contentId={existing?.id ?? null} />
        )}

        {tab === 'legenda' && (
          <div>
            <label style={label()}>Legenda</label>
            <textarea
              rows={6}
              value={draft.caption ?? ''}
              onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
              style={input()}
            />
            <label style={{ ...label(), marginTop: 16 }}>CTA</label>
            <input
              type="text"
              value={draft.cta ?? ''}
              onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
              placeholder="Ex: Comenta CLAUDE que mando o playbook."
              style={input()}
            />
          </div>
        )}

        {tab === 'stories' && <StoriesTab contentId={existing?.id ?? null} />}
      </div>

      <footer
        style={{
          padding: '12px 20px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {existing && (
          <button onClick={handleDelete} style={{ ...iconBtn(), color: '#B00020' }}>
            Excluir
          </button>
        )}
        <div style={{ flex: 1 }} />
        <button onClick={onClose} style={iconBtn()}>
          Cancelar
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: '8px 16px',
            background: 'var(--coda-orange)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 600,
            cursor: saving ? 'wait' : 'pointer',
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
      </footer>
    </div>
  );
}

function HooksTab({ contentId }: { contentId: string | null }) {
  if (!contentId) {
    return (
      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
        Salve o conteúdo primeiro para gerar hooks.
      </div>
    );
  }
  return <HookVariants contentId={contentId} />;
}

function StoriesTab({ contentId }: { contentId: string | null }) {
  if (!contentId) {
    return (
      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
        Salve o conteúdo primeiro para criar a sequência de stories.
      </div>
    );
  }
  return <StorySequence contentId={contentId} />;
}

function Row({ label: l, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '140px 1fr',
        gap: 12,
        alignItems: 'center',
        padding: '6px 0',
      }}
    >
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{l}</div>
      <div>{children}</div>
    </div>
  );
}

function input(): React.CSSProperties {
  return {
    width: '100%',
    padding: '8px 10px',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 13,
    background: 'var(--surface)',
    color: 'var(--text)',
  };
}

function label(): React.CSSProperties {
  return {
    display: 'block',
    fontSize: 12,
    color: 'var(--text-muted)',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  };
}

function iconBtn(): React.CSSProperties {
  return {
    padding: '6px 12px',
    background: 'var(--surface-2)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 13,
    cursor: 'pointer',
    color: 'var(--text)',
  };
}
