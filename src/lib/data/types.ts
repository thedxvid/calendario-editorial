export type ContentStatus =
  | 'ideia'
  | 'roteirizado'
  | 'gravar'
  | 'editar'
  | 'agendado'
  | 'publicado';

export type Pillar = {
  id: string;
  slug: string;
  label: string;
  color: string;
  target_percentage: number;
};

export type Platform = {
  id: string;
  slug: string;
  label: string;
  icon: string | null;
};

export type Format = {
  id: string;
  slug: string;
  label: string;
};

export type Product = {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  notes: string | null;
};

export type Campaign = {
  id: string;
  workspace_id: string;
  product_id: string | null;
  name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  color: string;
  notes: string | null;
};

export type Content = {
  id: string;
  workspace_id: string;
  scheduled_date: string;
  record_date: string | null;
  pillar_id: string | null;
  format_id: string | null;
  platform_ids: string[];
  campaign_id: string | null;
  status: ContentStatus;
  idea_title: string | null;
  idea_angle: string | null;
  script: string | null;
  caption: string | null;
  cta: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type HookVisual = {
  id: string;
  content_id: string;
  order_index: number;
  image_url: string | null;
  prompt: string | null;
  is_selected: boolean;
};

export type HookWritten = {
  id: string;
  content_id: string;
  order_index: number;
  text: string;
  is_selected: boolean;
};

export type StoryCard = {
  id: string;
  content_id: string;
  order_index: number;
  card_image_url: string | null;
  card_text: string | null;
};

export type Taxonomy = {
  pillars: Pillar[];
  platforms: Platform[];
  formats: Format[];
};

export const STATUS_LABEL: Record<ContentStatus, string> = {
  ideia: 'Ideia',
  roteirizado: 'Roteirizado',
  gravar: 'Gravar',
  editar: 'Editar',
  agendado: 'Agendado',
  publicado: 'Publicado',
};

export const STATUS_COLOR: Record<ContentStatus, string> = {
  ideia: 'var(--status-ideia)',
  roteirizado: 'var(--status-roteirizado)',
  gravar: 'var(--status-gravar)',
  editar: 'var(--status-editar)',
  agendado: 'var(--status-agendado)',
  publicado: 'var(--status-publicado)',
};
