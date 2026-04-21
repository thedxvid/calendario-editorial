import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Lê o snapshot committado no build. Atualizar via `pnpm sync:framework`.
let cached: string | null = null;

export function getViralFramework(): string {
  if (cached) return cached;
  const path = join(process.cwd(), 'src/lib/ai/viral-framework.md');
  cached = readFileSync(path, 'utf-8');
  return cached;
}
