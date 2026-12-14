import { GoogleGenAI } from '@google/genai';
import { generateContentWithQuotaGuard } from './geminiHelper.ts';
import { stripControlChars } from './security.ts';

export type AiProviderId = 'gemini' | 'claude' | 'openai';

export type AiFeatureKey =
  | 'conciergeChatbot'
  | 'diagnosticsScanner'
  | 'promoBannerGenerator'
  | 'marketingCopywriter'
  | 'autoBlogRewriter'
  | 'engagementGenerator'
  | 'digitalProductGenerator';

export interface AiProviderProfile {
  id: AiProviderId;
  label: string;
  enabled: boolean;
  defaultModel: string;
  availableModels: string[];
  maxTokens: number;
  dailyLimit: number;
  requestsToday: number;
  lastUsedAt: string | null;
  lastError: string | null;
}

export interface AiProvidersRuntimeConfig {
  activeProvider: AiProviderId;
  fallbackProvider: AiProviderId | 'deterministic';
  globalSystemTone: string;
  autoEngagementSync: boolean;
  features: Record<AiFeatureKey, boolean>;
  providers: Record<AiProviderId, AiProviderProfile>;
  updatedAt: string;
  updatedBy?: string;
}

export interface AiActivityLogEntry {
  id: string;
  timestamp: string;
  provider: AiProviderId | 'deterministic';
  model: string;
  feature: AiFeatureKey | 'connection_test' | 'admin_copilot';
  status: 'success' | 'fallback' | 'error';
  latencyMs: number;
  detail: string;
}

const DEFAULT_AI_CONFIG: AiProvidersRuntimeConfig = {
  activeProvider: 'gemini',
  fallbackProvider: 'claude',
  globalSystemTone:
    'Futuristic, precise, courteous Aptfleet engineering & EV concierge tone for aptfleet.store.',
  autoEngagementSync: true,
  features: {
    conciergeChatbot: true,
    diagnosticsScanner: true,
    promoBannerGenerator: true,
    marketingCopywriter: true,
    autoBlogRewriter: true,
    engagementGenerator: true,
    digitalProductGenerator: true,
  },
  providers: {
    gemini: {
      id: 'gemini',
      label: 'Google Gemini (GenAI SDK)',
      enabled: true,
      defaultModel: 'gemini-4-hydrogen',
      availableModels: ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-4-neon'],
      maxTokens: 2048,
      dailyLimit: 2500,
      requestsToday: 0,
      lastUsedAt: null,
      lastError: null,
    },
    claude: {
      id: 'claude',
      label: 'Anthropic Claude (Messages API)',
      enabled: true,
      defaultModel: 'claude-sonnet-4-20250514',
      availableModels: [
        'claude-sonnet-4-20250514',
        'claude-3-7-sonnet-20250219',
        'claude-3-5-haiku-20241022',
      ],
      maxTokens: 2048,
      dailyLimit: 1500,
      requestsToday: 0,
      lastUsedAt: null,
      lastError: null,
    },
    openai: {
      id: 'openai',
      label: 'OpenAI GPT (Chat Completions)',
      enabled: false,
      defaultModel: 'gpt-4o-mini',
      availableModels: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
      maxTokens: 2048,
      dailyLimit: 1500,
      requestsToday: 0,
      lastUsedAt: null,
      lastError: null,
    },
  },
  updatedAt: new Date().toISOString(),
};

let aiConfig: AiProvidersRuntimeConfig = structuredClone(DEFAULT_AI_CONFIG);
const aiActivityLogs: AiActivityLogEntry[] = [];

function recordAiLog(entry: Omit<AiActivityLogEntry, 'id' | 'timestamp'>): void {
  aiActivityLogs.unshift({
    id: `ailog_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (aiActivityLogs.length > 120) {
    aiActivityLogs.length = 120;
  }
}

export function getAiEnvStatus(): Record<AiProviderId, boolean> {
  return {
    gemini: Boolean(String(process.env.GEMINI_API_KEY || '').trim()),
    claude: Boolean(String(process.env.ANTHROPIC_API_KEY || '').trim()),
    openai: Boolean(String(process.env.OPENAI_API_KEY || '').trim()),
  };
}

let lastCounterResetUtcDate = new Date().toISOString().slice(0, 10);

function ensureDailyCountersCurrent(): void {
  const todayUtc = new Date().toISOString().slice(0, 10);
  if (todayUtc !== lastCounterResetUtcDate) {
    lastCounterResetUtcDate = todayUtc;
    for (const pid of ['gemini', 'claude', 'openai'] as AiProviderId[]) {
      aiConfig.providers[pid].requestsToday = 0;
    }
  }
}

export function getAiProvidersConfig(): AiProvidersRuntimeConfig {
  ensureDailyCountersCurrent();
  return structuredClone(aiConfig);
}

export function getAiProvidersPublicSummary() {
  ensureDailyCountersCurrent();
  const active = aiConfig.providers[aiConfig.activeProvider];
  return {
    activeProvider: aiConfig.activeProvider,
    activeModel: active?.defaultModel || 'gemini-4-hydrogen',
    fallbackProvider: aiConfig.fallbackProvider,
    autoEngagementSync: aiConfig.autoEngagementSync,
    features: { ...aiConfig.features },
    updatedAt: aiConfig.updatedAt,
  };
}

export function getAiProvidersAdminSnapshot() {
  ensureDailyCountersCurrent();
  return {
    config: getAiProvidersConfig(),
    envConfigured: getAiEnvStatus(),
    logs: aiActivityLogs.slice(0, 50),
  };
}

export function hydrateAiProvidersConfig(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Partial<AiProvidersRuntimeConfig>;
  if (r.activeProvider && ['gemini', 'claude', 'openai'].includes(r.activeProvider)) {
    aiConfig.activeProvider = r.activeProvider;
  }
  if (
    r.fallbackProvider &&
    ['gemini', 'claude', 'openai', 'deterministic'].includes(r.fallbackProvider)
  ) {
    aiConfig.fallbackProvider = r.fallbackProvider;
  }
  if (typeof r.globalSystemTone === 'string' && r.globalSystemTone.trim()) {
    aiConfig.globalSystemTone = stripControlChars(r.globalSystemTone, 600);
  }
  if (typeof r.autoEngagementSync === 'boolean') {
    aiConfig.autoEngagementSync = r.autoEngagementSync;
  }
  if (r.features && typeof r.features === 'object') {
    for (const k of Object.keys(aiConfig.features) as AiFeatureKey[]) {
      if (typeof (r.features as any)[k] === 'boolean') {
        aiConfig.features[k] = (r.features as any)[k];
      }
    }
  }
  if (r.providers && typeof r.providers === 'object') {
    for (const pid of ['gemini', 'claude', 'openai'] as AiProviderId[]) {
      const incoming = (r.providers as any)[pid];
      if (!incoming || typeof incoming !== 'object') continue;
      aiConfig.providers[pid] = {
        ...aiConfig.providers[pid],
        enabled:
          typeof incoming.enabled === 'boolean'
            ? incoming.enabled
            : aiConfig.providers[pid].enabled,
        defaultModel:
          typeof incoming.defaultModel === 'string' && incoming.defaultModel.trim()
            ? stripControlChars(incoming.defaultModel, 80)
            : aiConfig.providers[pid].defaultModel,
        maxTokens:
          typeof incoming.maxTokens === 'number' && Number.isFinite(incoming.maxTokens)
            ? Math.max(256, Math.min(8192, Math.round(incoming.maxTokens)))
            : aiConfig.providers[pid].maxTokens,
        dailyLimit:
          typeof incoming.dailyLimit === 'number' && Number.isFinite(incoming.dailyLimit)
            ? Math.max(10, Math.min(100000, Math.round(incoming.dailyLimit)))
            : aiConfig.providers[pid].dailyLimit,
      };
    }
  }
  if (typeof r.updatedAt === 'string') aiConfig.updatedAt = r.updatedAt;
  if (typeof r.updatedBy === 'string') aiConfig.updatedBy = r.updatedBy;
}

export function updateAiProvidersConfig(
  patch: Partial<AiProvidersRuntimeConfig>,
  updatedBy = 'admin'
): AiProvidersRuntimeConfig {
  hydrateAiProvidersConfig(patch);
  aiConfig.updatedAt = new Date().toISOString();
  aiConfig.updatedBy = stripControlChars(updatedBy, 120);
  recordAiLog({
    provider: aiConfig.activeProvider,
    model: aiConfig.providers[aiConfig.activeProvider].defaultModel,
    feature: 'admin_copilot',
    status: 'success',
    latencyMs: 0,
    detail: `AI configuration updated by ${aiConfig.updatedBy} (primary=${aiConfig.activeProvider}, fallback=${aiConfig.fallbackProvider}).`,
  });
  return getAiProvidersConfig();
}

export function isAiFeatureEnabled(feature: AiFeatureKey): boolean {
  return aiConfig.features[feature] !== false;
}

async function callClaudeApi(params: {
  model: string;
  systemInstruction?: string;
  promptText: string;
  maxTokens: number;
}): Promise<{ ok: boolean; text?: string; error?: string }> {
  const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'ANTHROPIC_API_KEY is not configured in Settings > Secrets.',
    };
  }
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: params.model,
        max_tokens: params.maxTokens,
        ...(params.systemInstruction ? { system: params.systemInstruction } : {}),
        messages: [{ role: 'user', content: params.promptText }],
      }),
    });
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `Anthropic HTTP ${res.status}`,
      };
    }
    const text = Array.isArray(data?.content)
      ? data.content
          .filter((b: any) => b?.type === 'text' && typeof b?.text === 'string')
          .map((b: any) => b.text)
          .join('\n')
      : '';
    return text ? { ok: true, text } : { ok: false, error: 'Claude returned empty text.' };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Anthropic network failure',
    };
  }
}

async function callOpenAiApi(params: {
  model: string;
  systemInstruction?: string;
  promptText: string;
  maxTokens: number;
  jsonMode?: boolean;
}): Promise<{ ok: boolean; text?: string; error?: string }> {
  const apiKey = String(process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'OPENAI_API_KEY is not configured in Settings > Secrets.',
    };
  }
  try {
    const messages: Array<{ role: string; content: string }> = [];
    if (params.systemInstruction) {
      messages.push({ role: 'system', content: params.systemInstruction });
    }
    messages.push({ role: 'user', content: params.promptText });
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        max_tokens: params.maxTokens,
        messages,
        ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `OpenAI HTTP ${res.status}`,
      };
    }
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    return text ? { ok: true, text } : { ok: false, error: 'OpenAI returned empty response.' };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'OpenAI network failure',
    };
  }
}

export async function runOrchestratedAiPrompt(params: {
  geminiClient: GoogleGenAI | null;
  feature: AiFeatureKey | 'connection_test' | 'admin_copilot';
  promptText: string;
  systemInstruction?: string;
  jsonResponse?: boolean;
  preferredProvider?: AiProviderId;
}): Promise<{
  ok: boolean;
  text?: string;
  providerUsed: AiProviderId | 'deterministic';
  modelUsed: string;
  error?: string;
}> {
  ensureDailyCountersCurrent();
  if (
    params.feature !== 'connection_test' &&
    params.feature !== 'admin_copilot' &&
    !isAiFeatureEnabled(params.feature)
  ) {
    return {
      ok: false,
      providerUsed: 'deterministic',
      modelUsed: 'disabled-by-admin',
      error: `AI feature "${params.feature}" is currently disabled in Admin AI Management.`,
    };
  }

  const order: AiProviderId[] = [];
  const primary = params.preferredProvider || aiConfig.activeProvider;
  order.push(primary);
  if (
    !params.preferredProvider &&
    aiConfig.fallbackProvider !== 'deterministic' &&
    aiConfig.fallbackProvider !== primary
  ) {
    order.push(aiConfig.fallbackProvider);
  }

  const envStatus = getAiEnvStatus();
  const fullSystem = [aiConfig.globalSystemTone, params.systemInstruction || '']
    .filter(Boolean)
    .join('\n\n');

  let lastError = 'No AI provider key configured in Settings > Secrets.';

  for (const pid of order) {
    const profile = aiConfig.providers[pid];
    if (!profile.enabled || !envStatus[pid]) {
      if (!envStatus[pid]) {
        lastError = `${profile.label} key is not set in Settings > Secrets.`;
      }
      continue;
    }
    if (profile.requestsToday >= profile.dailyLimit) {
      lastError = `${profile.label} reached its daily admin quota (${profile.dailyLimit}).`;
      continue;
    }

    const started = Date.now();
    if (pid === 'gemini') {
      const res = await generateContentWithQuotaGuard(params.geminiClient, {
        contents: params.promptText,
        config: {
          systemInstruction: fullSystem,
          ...(params.jsonResponse ? { responseMimeType: 'application/json' } : {}),
        },
        models: [profile.defaultModel, 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'],
      });
      const latencyMs = Date.now() - started;
      if (res.ok && res.text) {
        profile.requestsToday += 1;
        profile.lastUsedAt = new Date().toISOString();
        profile.lastError = null;
        recordAiLog({
          provider: 'gemini',
          model: res.modelUsed || profile.defaultModel,
          feature: params.feature,
          status: 'success',
          latencyMs,
          detail: `Completed ${params.feature} via Gemini (${res.modelUsed || profile.defaultModel}).`,
        });
        return {
          ok: true,
          text: res.text,
          providerUsed: 'gemini',
          modelUsed: res.modelUsed || profile.defaultModel,
        };
      }
      profile.lastError = res.errorMessage || 'Gemini error';
      lastError = profile.lastError;
      recordAiLog({
        provider: 'gemini',
        model: profile.defaultModel,
        feature: params.feature,
        status: 'error',
        latencyMs,
        detail: lastError,
      });
    } else if (pid === 'claude') {
      const res = await callClaudeApi({
        model: profile.defaultModel,
        systemInstruction: fullSystem,
        promptText: params.jsonResponse
          ? `${params.promptText}\n\nReturn ONLY valid JSON without markdown fences.`
          : params.promptText,
        maxTokens: profile.maxTokens,
      });
      const latencyMs = Date.now() - started;
      if (res.ok && res.text) {
        profile.requestsToday += 1;
        profile.lastUsedAt = new Date().toISOString();
        profile.lastError = null;
        recordAiLog({
          provider: 'claude',
          model: profile.defaultModel,
          feature: params.feature,
          status: 'success',
          latencyMs,
          detail: `Completed ${params.feature} via Claude (${profile.defaultModel}).`,
        });
        return {
          ok: true,
          text: res.text,
          providerUsed: 'claude',
          modelUsed: profile.defaultModel,
        };
      }
      profile.lastError = res.error || 'Claude error';
      lastError = profile.lastError;
      recordAiLog({
        provider: 'claude',
        model: profile.defaultModel,
        feature: params.feature,
        status: 'error',
        latencyMs,
        detail: lastError,
      });
    } else if (pid === 'openai') {
      const res = await callOpenAiApi({
        model: profile.defaultModel,
        systemInstruction: fullSystem,
        promptText: params.promptText,
        maxTokens: profile.maxTokens,
        jsonMode: params.jsonResponse,
      });
      const latencyMs = Date.now() - started;
      if (res.ok && res.text) {
        profile.requestsToday += 1;
        profile.lastUsedAt = new Date().toISOString();
        profile.lastError = null;
        recordAiLog({
          provider: 'openai',
          model: profile.defaultModel,
          feature: params.feature,
          status: 'success',
          latencyMs,
          detail: `Completed ${params.feature} via OpenAI (${profile.defaultModel}).`,
        });
        return {
          ok: true,
          text: res.text,
          providerUsed: 'openai',
          modelUsed: profile.defaultModel,
        };
      }
      profile.lastError = res.error || 'OpenAI error';
      lastError = profile.lastError;
      recordAiLog({
        provider: 'openai',
        model: profile.defaultModel,
        feature: params.feature,
        status: 'error',
        latencyMs,
        detail: lastError,
      });
    }
  }

  return {
    ok: false,
    providerUsed: 'deterministic',
    modelUsed: 'fallback',
    error: lastError,
  };
}
