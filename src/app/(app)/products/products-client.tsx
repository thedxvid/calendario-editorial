'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { Product } from '@/lib/data/types';
import { upsertProduct, deleteProduct } from '@/lib/data/campaign-actions';

export function ProductsClient({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);

  async function handleSave() {
    if (!editing || !editing.name) return;
    try {
      const saved = await upsertProduct(editing.id ?? null, {
        name: editing.name,
        color: editing.color,
        notes: editing.notes ?? null,
      });
      setProducts((prev) => {
        const idx = prev.findIndex((p) => p.id === saved.id);
        return idx >= 0
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [...prev, saved];
      });
      setEditing(null);
      toast.success('Salvo');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir produto?')) return;
    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success('Excluído');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Produtos</h1>
        <button onClick={() => setEditing({ name: '', color: '#E8734A' })} style={primaryBtn()}>
          + Novo produto
        </button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {products.map((p) => (
          <div
            key={p.id}
            style={{
              padding: 16,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderLeft: `4px solid ${p.color}`,
              borderRadius: 'var(--radius-md)',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{p.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
              {p.notes || '—'}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setEditing(p)} style={secondaryBtn()}>Editar</button>
              <button onClick={() => handleDelete(p.id)} style={{ ...secondaryBtn(), color: '#B00020' }}>
                Excluir
              </button>
            </div>
          </div>
        ))}
        {products.length === 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Nenhum produto cadastrado.</div>
        )}
      </div>

      {editing && (
        <Modal onClose={() => setEditing(null)}>
          <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>
            {editing.id ? 'Editar produto' : 'Novo produto'}
          </h2>
          <label style={formLabel()}>Nome</label>
          <input
            type="text"
            value={editing.name ?? ''}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            style={formInput()}
          />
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
          width: 'min(500px, 90vw)',
          background: 'var(--surface)',
          padding: 24,
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 50,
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
