# Calendário Editorial CODA

Dashboard para organizar a linha editorial e calendário de conteúdos do Davi, com geração de ideia/roteiro/hooks via IA (Claude + NanoBanana).

## Setup

```bash
pnpm install
cp .env.example .env.local  # preencher keys
supabase start              # roda Supabase local
supabase db reset           # aplica migrations + seed
pnpm types:gen              # gera src/types/database.ts
pnpm dev
```

## Stack

- Next.js 16.2 + React 19 + TS 5
- Schedule-X (calendário)
- Supabase (DB + Auth + Storage) — projeto dedicado
- Tailwind CSS 4
- Zustand (state)
- Anthropic SDK (texto) + Gemini 3.1 Flash Image (imagem)

## Paths

- Framework viral: sincronizado de `[cerebro]/second-brain/wiki/projetos/reels-reposicionamento-claudecode/` para `src/lib/ai/viral-framework.md` via `pnpm sync:framework`.
- Skills replicadas: `src/lib/ai/prompts/` (squad-conteudo + hormozi-hooks).
