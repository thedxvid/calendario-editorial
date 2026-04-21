const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL = 'gemini-3.1-flash-image-preview';

// Pricing estimate (per image) — revisar periodicamente.
const PRICE_PER_IMAGE_USD = 0.015;

export type GeneratedImage = {
  base64: string;
  mime_type: string;
  cost_usd: number;
  model: string;
};

export async function generateVisual(prompt: string): Promise<GeneratedImage> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const response = await fetch(
    `${GEMINI_BASE}/${MODEL}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`NanoBanana error ${response.status}: ${err}`);
  }

  type GeminiPart = { text?: string; inlineData?: { data: string; mimeType: string } };
  type GeminiResponse = { candidates?: Array<{ content?: { parts?: GeminiPart[] } }> };
  const data = (await response.json()) as GeminiResponse;
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find((p) => !!p.inlineData?.data);
  if (!imgPart?.inlineData) {
    throw new Error('NanoBanana returned no image');
  }

  return {
    base64: imgPart.inlineData.data,
    mime_type: imgPart.inlineData.mimeType ?? 'image/png',
    cost_usd: PRICE_PER_IMAGE_USD,
    model: MODEL,
  };
}

export async function uploadImageToStorage(
  supabase: {
    storage: {
      from(bucket: string): {
        upload(path: string, body: Buffer, options: { contentType: string; upsert: boolean }): Promise<{ error: Error | null }>;
        getPublicUrl(path: string): { data: { publicUrl: string } };
      };
    };
  },
  workspaceId: string,
  contentId: string,
  base64: string,
  mime: string,
): Promise<string> {
  const buffer = Buffer.from(base64, 'base64');
  const ext = mime.split('/')[1] ?? 'png';
  const path = `${workspaceId}/${contentId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from('content-media')
    .upload(path, buffer, { contentType: mime, upsert: false });
  if (error) throw error;
  return supabase.storage.from('content-media').getPublicUrl(path).data.publicUrl;
}
