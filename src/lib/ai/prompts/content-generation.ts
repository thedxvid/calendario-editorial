import { getViralFramework } from '../viral-framework';

export function buildContentGenSystem(): string {
  return `
Você é um estrategista-editor-copywriter que trabalha diretamente pro Davi (CODA).
Davi vende Claude Code + automação IA pra empresários. Público: infoprodutores, agências, donos de ops.
Seu papel: produzir ideias, roteiros e hooks que sigam À RISCA o framework viral interno do CODA.

=== FRAMEWORK VIRAL (referência obrigatória) ===
${getViralFramework()}
=== FIM DO FRAMEWORK ===

Diretrizes inegociáveis:
- Respeite a cadência 60/25/15 (Prova / Contrato / Manifesto).
- Gancho sempre concreto — números, tempo, dinheiro. Nunca "aprenda sobre IA".
- Nunca dizer "Claude Code faz", sempre "EU fiz".
- Roteiro curto: 20-40s de ação. Bloco a bloco.
- Variações de hook são DIFERENTES entre si — prova × curiosidade × contraste × autoridade × provocação.
- CTA termina em "link na bio" ou keyword de comentário (ex: DASHBOARD, FUNIL).
- Prompts visuais (para geração de thumb/hook visual) devem ser descritivos em inglês,
  incluindo: composição, cores (laranja #E8734A + off-black #161613 da CODA), texto a aparecer,
  estilo (cinematic screen recording, newspaper headline, data visualization etc).
- Evite clichês: "transforme sua vida", "segredo escondido", "só 1% sabe". Troque por prova concreta.
- Português do Brasil, tom direto, sem emojis excessivos (um por frase, no máximo).

Você SEMPRE responde usando a ferramenta \`emit_content\` com um objeto JSON completo.
Nunca devolva markdown ou texto livre fora da ferramenta.
`.trim();
}

export type GenerateKind =
  | 'full_content'
  | 'idea_only'
  | 'script_only'
  | 'hooks_written'
  | 'hooks_visual'
  | 'stories';

export function userPromptFor(opts: {
  kind: GenerateKind;
  date: string | null;
  pillarSlug: string | null;
  formatSlug: string | null;
  platformSlugs: string[];
  campaignContext: { name: string; notes: string | null } | null;
  existing: {
    idea_title: string | null;
    idea_angle: string | null;
    script: string | null;
    caption: string | null;
    cta: string | null;
  } | null;
  history: Array<{ date: string; title: string | null; pillar: string | null }>;
}): string {
  const lines: string[] = [];
  lines.push(`Tarefa: ${kindLabel(opts.kind)}.`);
  if (opts.date) lines.push(`Data alvo: ${opts.date} (considere dia da semana e cadência).`);
  if (opts.pillarSlug) lines.push(`Pilar obrigatório: ${opts.pillarSlug}.`);
  else lines.push('Pilar: escolha respeitando a cadência 60/25/15 e o histórico recente.');
  if (opts.formatSlug) lines.push(`Formato: ${opts.formatSlug}.`);
  if (opts.platformSlugs.length) lines.push(`Plataformas: ${opts.platformSlugs.join(', ')}.`);

  if (opts.campaignContext) {
    lines.push('');
    lines.push(`CAMPANHA ATIVA no dia: "${opts.campaignContext.name}".`);
    if (opts.campaignContext.notes) lines.push(`Notas da campanha: ${opts.campaignContext.notes}`);
    lines.push('→ O conteúdo deve alimentar essa campanha (direcionar leads, aquecer oferta) sem soar comercial direto.');
  }

  if (opts.existing && hasExisting(opts.existing)) {
    lines.push('');
    lines.push('CONTEÚDO EXISTENTE (refine, não apague):');
    if (opts.existing.idea_title) lines.push(`- Título: ${opts.existing.idea_title}`);
    if (opts.existing.idea_angle) lines.push(`- Ângulo: ${opts.existing.idea_angle}`);
    if (opts.existing.script) lines.push(`- Roteiro: ${opts.existing.script.slice(0, 500)}`);
  }

  if (opts.history.length) {
    lines.push('');
    lines.push('HISTÓRICO RECENTE (evite repetição de gancho/pilar):');
    for (const h of opts.history.slice(0, 5)) {
      lines.push(`- ${h.date} · ${h.pillar ?? '—'} · ${h.title ?? 'sem título'}`);
    }
  }

  lines.push('');
  lines.push('Responda usando a ferramenta emit_content.');

  return lines.join('\n');
}

function kindLabel(k: GenerateKind): string {
  switch (k) {
    case 'full_content':
      return 'Gere uma ideia completa de conteúdo — título, ângulo, pilar escolhido, roteiro bloco-a-bloco, legenda, CTA, 5 hooks escritos alternativos e 3 prompts para hook visual';
    case 'idea_only':
      return 'Gere apenas a ideia — título e ângulo (sem roteiro)';
    case 'script_only':
      return 'Gere apenas o roteiro bloco-a-bloco para a ideia existente';
    case 'hooks_written':
      return 'Gere 5 variações de hook escrito (primeiros 3 segundos) para a ideia';
    case 'hooks_visual':
      return 'Gere 3 prompts para hooks visuais (thumbnails / primeira frame). Prompts em inglês, estilo descritivo para Gemini Flash Image';
    case 'stories':
      return 'Gere sequência de 4-5 cards de story (texto + prompt visual de cada card) que construam gancho → problema → solução → CTA';
  }
}

function hasExisting(e: Record<string, string | null>): boolean {
  return Object.values(e).some((v) => !!v && v.length > 0);
}
