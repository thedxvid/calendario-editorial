# Setup — Editorial Calendar CODA

## 1. Dependências locais

```bash
cd "/Users/offthedavid/ClaudeCode/[sites]/editorial-calendar"
pnpm install         # ou npm install
```

## 2. Supabase — projeto novo dedicado

### Opção A: cloud (recomendado para produção)

1. Criar projeto em https://supabase.com/dashboard — nome `editorial-calendar`.
2. Copiar URL + anon key + service role key.
3. Rodar migration manualmente no SQL Editor (copiar `supabase/migrations/0001_init.sql` + `supabase/seed.sql`).

### Opção B: local (recomendado para dev)

```bash
npx supabase start              # inicia docker
npx supabase db reset           # aplica migration + seed
pnpm types:gen                  # regenera src/types/database.ts
```

## 3. Variáveis de ambiente

Criar `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ANTHROPIC_API_KEY=...
GEMINI_API_KEY=...
```

- `ANTHROPIC_API_KEY`: obter em https://console.anthropic.com
- `GEMINI_API_KEY`: já existe em `[cerebro]/secrets.env` (`GEMINI_API_KEY`)
- Supabase keys: do dashboard do projeto novo

## 4. Rodar

```bash
pnpm dev
```

Abrir http://localhost:3000 → redireciona para /login → magic link no email.

## 5. Deploy Vercel

```bash
vercel link                     # vincular pasta ao projeto Vercel
vercel env pull .env.local      # baixar env vars já configuradas (se houver)
# Configurar todas as env vars no dashboard Vercel
vercel --prod                   # deploy produção
```

## 6. Atualização do framework viral

Quando `[cerebro]/second-brain/wiki/projetos/reels-reposicionamento-claudecode/*.md` mudar:

```bash
pnpm sync:framework
# revisar src/lib/ai/_source-*.md e mesclar mudanças em src/lib/ai/viral-framework.md
```

O arquivo `viral-framework.md` é lido em runtime pela função `getViralFramework()` (`src/lib/ai/viral-framework.ts`) e alimentado ao system prompt do Claude com prompt caching ephemeral.

## 7. Checklist de verificação E2E

- [ ] Login magic link funciona
- [ ] Workspace + member row criados automaticamente via trigger `handle_new_user`
- [ ] Criar produto → campanha 3 dias → abrir calendário, verificar fundo colorido
- [ ] Clicar dia vazio → editor abre → "Fazer ideia completa com IA"
- [ ] Verificar: 5 hooks escritos + 3 hooks visuais salvos + ai_generations com cost_usd
- [ ] Aba Stories: gerar + arrastar cards
- [ ] View Semana: filtro default status=gravar
- [ ] View Dia: banner de campanha ativa no topo
