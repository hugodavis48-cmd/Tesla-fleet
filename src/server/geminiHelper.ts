import { GoogleGenAI, type GenerateContentParameters } from '@google/genai';

const quotaCooldownUntil = new Map<string, number>();
const loggedCooldownUntil = new Map<string, number>();

export const DEFAULT_TEXT_MODEL_CHAIN = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

export function isQuotaOrRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    /quota exceeded/i.test(raw) ||
    /rate[- ]limit/i.test(raw)
  );
}

export function parseRetryDelayMs(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err || '');
  // Daily Free Tier quota errors shouldn't be retried every 60s
  if (/FreeTier|per day|GenerateRequestsPerDay/i.test(raw)) {
    const secMatch = raw.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
    if (secMatch?.[1]) {
      const ms = Number(secMatch[1]) * 1000;
      return Math.min(12 * 60 * 60 * 1000, Math.max(15 * 60 * 1000, ms));
    }
    return 6 * 60 * 60 * 1000;
  }
  const secMatch = raw.match(/"retryDelay"\s*:\s*"(\d+)s"/i) || raw.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (secMatch?.[1]) {
    return Math.min(30 * 60 * 1000, Math.max(60 * 1000, Math.ceil(Number(secMatch[1]) * 1000)));
  }
  return 5 * 60 * 1000;
}

export function isModelOnCooldown(model: string): boolean {
  const until = quotaCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    quotaCooldownUntil.delete(model);
    return false;
  }
  return true;
}

export function markModelCooldown(model: string, err: unknown): void {
  const delayMs = parseRetryDelayMs(err);
  const until = Date.now() + delayMs;
  quotaCooldownUntil.set(model, until);

  const prevLogged = loggedCooldownUntil.get(model) || 0;
  if (Date.now() > prevLogged) {
    loggedCooldownUntil.set(model, until);
    const mins = Math.max(1, Math.round(delayMs / 60000));
    console.info(
      `[Gemini] Quota cooldown active for "${model}" (${mins} min) — deterministic fallback active.`
    );
  }
}

export function isGeminiTextQuotaHealthy(models: readonly string[] = DEFAULT_TEXT_MODEL_CHAIN): boolean {
  return models.some((m) => !isModelOnCooldown(m));
}

export function getFriendlyGeminiQuotaMessage(): string {
  return 'Free-tier Gemini quota reached; using built-in editorial synthesis until quota resets (select a billing-enabled key in Settings > Secrets for higher limits).';
}

export async function generateContentWithQuotaGuard(
  ai: GoogleGenAI | null,
  params: {
    contents: GenerateContentParameters['contents'];
    config?: GenerateContentParameters['config'];
    models?: readonly string[];
  }
): Promise<{
  ok: boolean;
  text?: string;
  modelUsed?: string;
  quotaExhausted?: boolean;
  errorMessage?: string;
}> {
  if (!ai) {
    return {
      ok: false,
      errorMessage: 'Gemini API key (GEMINI_API_KEY) is not configured in Settings > Secrets.',
    };
  }

  const candidateModels = params.models && params.models.length > 0 ? params.models : DEFAULT_TEXT_MODEL_CHAIN;
  let sawQuota = false;
  let lastErrMsg: string | undefined;

  for (const model of candidateModels) {
    if (isModelOnCooldown(model)) {
      sawQuota = true;
      continue;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        if (response.text) {
          return {
            ok: true,
            text: response.text,
            modelUsed: model,
          };
        }
        lastErrMsg = `Model ${model} returned an empty response.`;
        break;
      } catch (err: unknown) {
        if (isQuotaOrRateLimitError(err)) {
          sawQuota = true;
          markModelCooldown(model, err);
          lastErrMsg = getFriendlyGeminiQuotaMessage();
          break;
        }
        const rawMsg = err instanceof Error ? err.message : String(err);
        const isTransient = /503|502|500|timeout|ECONNRESET|fetch failed/i.test(rawMsg);
        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 750));
          continue;
        }
        lastErrMsg = rawMsg;
        break;
      }
    }
  }

  return {
    ok: false,
    quotaExhausted: sawQuota,
    errorMessage: lastErrMsg || getFriendlyGeminiQuotaMessage(),
  };
}
