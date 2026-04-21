'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { StoryCard } from '@/lib/data/types';
import {
  deleteStoryCard,
  listStoryCards,
  reorderStoryCards,
  upsertStoryCard,
} from '@/lib/data/hook-actions';
import { AiGenerateButton } from './ai-generate-button';

export function StorySequence({ contentId }: { contentId: string }) {
  const [cards, setCards] = useState<StoryCard[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    const data = await listStoryCards(contentId);
    setCards(data);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, [contentId]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function handleDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const oldIdx = cards.findIndex((c) => c.id === e.active.id);
    const newIdx = cards.findIndex((c) => c.id === e.over!.id);
    const next = arrayMove(cards, oldIdx, newIdx);
    setCards(next);
    try {
      await reorderStoryCards(contentId, next.map((c) => c.id));
      toast.success('Ordem salva');
    } catch {
      toast.error('Erro ao salvar ordem');
      refresh();
    }
  }

  async function handleAdd() {
    try {
      const c = await upsertStoryCard(contentId, {
        order_index: cards.length,
        card_text: '',
      });
      setCards([...cards, c]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  async function handleUpdate(id: string, patch: Partial<StoryCard>) {
    const c = cards.find((x) => x.id === id);
    if (!c) return;
    try {
      const saved = await upsertStoryCard(contentId, {
        id: c.id,
        order_index: patch.order_index ?? c.order_index,
        card_text: patch.card_text ?? c.card_text,
        card_image_url: patch.card_image_url ?? c.card_image_url,
      });
      setCards(cards.map((x) => (x.id === id ? saved : x)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir este card?')) return;
    try {
      await deleteStoryCard(id);
      setCards(cards.filter((x) => x.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Reordene arrastando. Clique num card para editar.
        </div>
        <button
          onClick={handleAdd}
          style={{
            padding: '6px 12px',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          + Card
        </button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Carregando…</div>
      ) : cards.length === 0 ? (
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Nenhum card ainda. Gere com IA ou adicione manualmente.
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {cards.map((c, i) => (
                <SortableStory
                  key={c.id}
                  card={c}
                  index={i}
                  onUpdate={(patch) => handleUpdate(c.id, patch)}
                  onDelete={() => handleDelete(c.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <AiGenerateButton kind="stories" contentId={contentId} date={null} pillarId={null} />
    </div>
  );
}

function SortableStory({
  card,
  index,
  onUpdate,
  onDelete,
}: {
  card: StoryCard;
  index: number;
  onUpdate: (patch: Partial<StoryCard>) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  });
  const [text, setText] = useState(card.card_text ?? '');
  const [dirty, setDirty] = useState(false);

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        display: 'grid',
        gridTemplateColumns: '40px 140px 1fr auto',
        gap: 10,
        padding: 10,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        alignItems: 'start',
      }}
    >
      <div
        {...attributes}
        {...listeners}
        style={{
          cursor: 'grab',
          color: 'var(--text-subtle)',
          fontSize: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 4px',
          userSelect: 'none',
        }}
        title="Arrastar"
      >
        ⋮⋮
      </div>
      <div
        style={{
          aspectRatio: '9 / 16',
          background: 'var(--surface-3)',
          borderRadius: 4,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {card.card_image_url ? (
          <Image
            src={card.card_image_url}
            alt={`Card ${index + 1}`}
            fill
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              fontSize: 11,
              color: 'var(--text-subtle)',
              textAlign: 'center',
              padding: 8,
            }}
          >
            Sem imagem
          </div>
        )}
      </div>
      <textarea
        value={text}
        rows={4}
        placeholder={`Texto do card ${index + 1}`}
        onChange={(e) => {
          setText(e.target.value);
          setDirty(true);
        }}
        onBlur={() => {
          if (dirty) {
            onUpdate({ card_text: text });
            setDirty(false);
          }
        }}
        style={{
          padding: 8,
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          fontSize: 13,
          resize: 'vertical',
          outline: 'none',
          background: 'var(--surface)',
          color: 'var(--text)',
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
