import Anthropic from '@anthropic-ai/sdk';
import { buildContentGenSystem, userPromptFor, type GenerateKind } from './prompts/content-generation';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = 'claude-sonnet-4-6';

// Pricing estimate (input/output per MTok) — revisar periodicamente.
const PRICE_IN_PER_MTOK = 3.0;
const PRICE_OUT_PER_MTOK = 15.0;
const PRICE_CACHE_READ_PER_MTOK = 0.30;
const PRICE_CACHE_WRITE_PER_MTOK = 3.75;

export type GeneratedContent = {
  idea_title: string;
  idea_angle: string;
  pillar: 'prova' | 'contrato' | 'manifesto';
  script: string;
  caption: string;
  cta: string;
  written_hooks: string[];
  visual_hook_prompts: string[];
  story_cards: Array<{ text: string; visual_prompt: string }>;
};

const EMIT_TOOL: Anthropic.Messages.Tool = {
  name: 'emit_content',
  description: 'Emite o pacote de conteúdo editorial pronto para persistir.',
  input_schema: {
    type: 'object',
    properties: {
      idea_title: { type: 'string', description: 'Título curto e concreto da ideia' },
      idea_angle: { type: 'string', description: 'Ângulo em 1-2 frases — o que torna essa ideia específica' },
      pillar: { type: 'string', enum: ['prova', 'contrato', 'manifesto'] },
      script: { type: 'string', description: 'Roteiro bloco a bloco (gancho → ação → payoff → cta)' },
      caption: { type: 'string', description: 'Legenda para o post' },
      cta: { type: 'string', description: 'Call-to-action final curto' },
      written_hooks: {
        type: 'array',
        items: { type: 'string' },
        description: '3-5 variações de hook escrito, DIFERENTES entre si em estratégia',
      },
      visual_hook_prompts: {
        type: 'array',
        items: { type: 'string' },
        description: '2-3 prompts em inglês para geração de thumbnail (Gemini Flash Image)',
      },
      story_cards: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            text: { type: 'string' },
            visual_prompt: { type: 'string' },
          },
          required: ['text', 'visual_prompt'],
        },
        description: '0-5 cards de story (vazio se não for pedido de stories)',
      },
    },
    required: ['idea_title', 'idea_angle', 'pillar', 'script', 'caption', 'cta', 'written_hooks', 'visual_hook_prompts', 'story_cards'],
  },
};

export type GenerateInput = {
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
};

export type GenerateResult = {
  data: GeneratedContent;
  model: string;
  cost_usd: number;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_read_input_tokens: number;
    cache_creation_input_tokens: number;
  };
};

export async function generateContentWithClaude(input: GenerateInput): Promise<GenerateResult> {
  const userPrompt = userPromptFor(input);

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: [
      {
        type: 'text',
        text: buildContentGenSystem(),
        cache_control: { type: 'ephemeral' },
      },
    ],
    tools: [EMIT_TOOL],
    tool_choice: { type: 'tool', name: 'emit_content' },
    messages: [{ role: 'user', content: userPrompt }],
  });

  const toolUse = response.content.find((c) => c.type === 'tool_use');
  if (!toolUse || toolUse.type !== 'tool_use') {
    throw new Error('Claude did not call the emit_content tool');
  }
  const data = toolUse.input as GeneratedContent;

  const usage = response.usage;
  const cacheRead = (usage as unknown as { cache_read_input_tokens?: number }).cache_read_input_tokens ?? 0;
  const cacheCreate = (usage as unknown as { cache_creation_input_tokens?: number }).cache_creation_input_tokens ?? 0;

  const cost =
    (usage.input_tokens / 1_000_000) * PRICE_IN_PER_MTOK +
    (usage.output_tokens / 1_000_000) * PRICE_OUT_PER_MTOK +
    (cacheRead / 1_000_000) * PRICE_CACHE_READ_PER_MTOK +
    (cacheCreate / 1_000_000) * PRICE_CACHE_WRITE_PER_MTOK;

  return {
    data,
    model: MODEL,
    cost_usd: Number(cost.toFixed(6)),
    usage: {
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
      cache_read_input_tokens: cacheRead,
      cache_creation_input_tokens: cacheCreate,
    },
  };
}
