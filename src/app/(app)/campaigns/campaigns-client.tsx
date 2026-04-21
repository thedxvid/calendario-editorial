'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { Campaign, Product } from '@/lib/data/types';
import { upsertCampaign, deleteCampaign } from '@/lib/data/campaign-actions';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Props = {
  initialProducts: Product[];
  initialCampaigns: Campaign[];
};

export function CampaignsClient({ initialProducts, initialCampaigns }: Props) {
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [editing, setEditing] = useState<Partial<Campaign> | null>(null);

  async function handleSave() {
    if (!editing?.name || !editing.start_date || !editing.end_date) {
      toast.error('Preencha nome, início e fim.');
      return;
    }
    try {
      const saved = await upsertCampaign(editing.id ?? null, {
        product_id: editing.product_id ?? null,
        name: editing.name,
        start_date: editing.start_date,
        end_date: editing.end_date,
        color: editing.color ?? '#E8734A',
        notes: editing.notes ?? null,
      });
      setCampaigns((prev) => {
        const idx = prev.findIndex((c) => c.id === saved.id);
        return idx >= 0 ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved];
      });
      setEditing(null);
      toast.success('Salvo');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir campanha?')) return;
    try {
      await deleteCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      toast.success('Excluída');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Campanhas</h1>
        <button
          onClick={() =>
            setEditing({
              name: '',
              color: '#E8734A',
              start_date: new Date().toISOString().slice(0, 10),
              end_date: new Date().toISOString().slice(0, 10),
            })
          }
          style={primaryBtn()}
        >
          + Nova campanha
        </button>
      </header>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {campaigns.map((c) => {
          const product = initialProducts.find((p) => p.id === c.product_id);
          return (
            <div
              key={c.id}
              style={{
                padding: 16,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderLeft: `4px solid ${c.color}`,
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                  {format(parseISO(c.start_date), "d 'de' MMM", { locale: ptBR })} →{' '}
                  {format(parseISO(c.end_date), "d 'de' MMM 'de' yyyy", { locale: ptBR })}
                  {product && ` · ${product.name}`}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setEditing(c)} style={secondaryBtn()}>Editar</button>
                <button onClick={() => handleDelete(c.id)} style={{ ...secondaryBtn(), color: '#B00020' }}>
                  Excluir
                </button>
              </div>
            </div>
          );
        })}
        {campaigns.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Nenhuma campanha cadastrada. Crie uma para pintar os dias de venda no calendário.
          </div>
        )}
      </div>

      {editing && (
        <Modal onClose={() => setEditing(null)}>
          <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>
            {editing.id ? 'Editar campanha' : 'Nova campanha'}
          </h2>
          <label style={formLabel()}>Nome</label>
          <input
            type="text"
            value={editing.name ?? ''}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            style={formInput()}
          />
          <label style={{ ...formLabel(), marginTop: 12 }}>Produto</label>
          <select
            value={editing.product_id ?? ''}
            onChange={(e) => {
              const pid = e.target.value || null;
              const prod = initialProducts.find((p) => p.id === pid);
              setEditing({
                ...editing,
                product_id: pid,
                color: prod?.color ?? editing.color,
              });
            }}
            style={formInput()}
          >
            <option value="">—</option>
            {initialProducts.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
            <div>
              <label style={formLabel()}>Início</label>
              <input
                type="date"
                value={editing.start_date ?? ''}
                onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
                style={formInput()}
              />
            </div>
            <div>
              <label style={formLabel()}>Fim</label>
              <input
                type="date"
                value={editing.end_date ?? ''}
                onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
                style={formInput()}
              />
            </div>
          </div>
          <label style={{ ...formLabel(), marginTop: 12 }}>Cor</label>
          <input
            type="color"
            value={editing.color ?? '#E8734A'}
            onChange={(e) => setEditing({ ...editing, color: e.target.value })}
            style={{ ...formInput(), height: 40, padding: 4 }}
          />
          <label style={{ ...formLabel(), marginTop: 12 }}>Notas</label>
          <textarea
            rows={3}
            value={editing.notes ?? ''}
            onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
            style={formInput()}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 20, justifyContent: 'flex-end' }}>
            <button onClick={() => setEditing(null)} style={secondaryBtn()}>Cancelar</button>
            <button onClick={handleSave} style={primaryBtn()}>Salvar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.2)', zIndex: 40 }} />
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(560px, 92vw)',
          background: 'var(--surface)',
          padding: 24,
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 50,
          maxHeight: '90vh',
          overflow: 'auto',
        }}
      >
        {children}
      </div>
    </>
  );
}

function primaryBtn(): React.CSSProperties {
  return {
    padding: '8px 16px',
    background: 'var(--coda-orange)',
    color: '#fff',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
  };
}

function secondaryBtn(): React.CSSProperties {
  return {
    padding: '6px 12px',
    background: 'var(--surface-2)',
    color: 'var(--text)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: 13,
    cursor: 'pointer',
  };
}

function formLabel(): React.CSSProperties {
  return {
    display: 'block',
    fontSize: 12,
    color: 'var(--text-muted)',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  };
}

function formInput(): React.CSSProperties {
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
