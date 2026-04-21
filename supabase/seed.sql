-- =====================================================================
-- Seed: pilares, plataformas, formatos
-- =====================================================================

insert into public.pillars (slug, label, color, target_percentage, order_index) values
  ('prova',     'Prova em tela',        '#2E7D57', 60, 1),
  ('contrato',  'Contrato / Resultado', '#E8734A', 25, 2),
  ('manifesto', 'Manifesto / Tese',     '#3B3B6D', 15, 3)
on conflict (slug) do nothing;

insert into public.platforms (slug, label, icon, order_index) values
  ('instagram_reel',     'Instagram Reel',     'instagram', 1),
  ('instagram_story',    'Instagram Story',    'instagram', 2),
  ('instagram_carousel', 'Instagram Carrossel','instagram', 3),
  ('youtube_shorts',     'YouTube Shorts',     'youtube',   4),
  ('youtube_long',       'YouTube Long',       'youtube',   5),
  ('tiktok',             'TikTok',             'tiktok',    6),
  ('linkedin',           'LinkedIn',           'linkedin',  7),
  ('x',                  'X (Twitter)',        'twitter',   8)
on conflict (slug) do nothing;

insert into public.formats (slug, label, order_index) values
  ('reel',           'Reel (vídeo curto)',    1),
  ('story_sequence', 'Sequência de Stories',  2),
  ('carousel',       'Carrossel',             3),
  ('long_form',      'Vídeo longo',           4),
  ('live',           'Live',                  5),
  ('static',         'Post estático',         6)
on conflict (slug) do nothing;
