import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { GoogleGenAI } from '@google/genai';
import type {
  GameCatalogItem,
  GameMemoryPair,
  GameQuizQuestion,
  GameType,
} from '../types';

// Ephemeral fallback avoids hardcoded secrets while keeping HMAC verification strict per boot.
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getGameSigningSecret(): string {
  return (
    process.env.GAME_SESSION_SECRET ||
    process.env.APEX_LEDGER_SECRET ||
    process.env.LEDGER_HMAC_SECRET ||
    EPHEMERAL_FALLBACK_SECRET
  );
}

export interface SignedGameSessionPayload {
  sessionId: string;
  nonce: string;
  userId: string;
  gameId: string;
  gameType: GameType;
  startedAtMs: number;
  expiresAtMs: number;
  minPlaySeconds: number;
  maxRewardCoins: number;
}

export function signGameSession(payload: SignedGameSessionPayload): string {
  const canonical = [
    payload.sessionId,
    payload.nonce,
    payload.userId,
    payload.gameId,
    payload.gameType,
    String(payload.startedAtMs),
    String(payload.expiresAtMs),
    String(payload.minPlaySeconds),
    String(payload.maxRewardCoins),
  ].join('|');
  return crypto
    .createHmac('sha256', getGameSigningSecret())
    .update(canonical)
    .digest('hex');
}

export function verifyGameSessionSignature(
  payload: SignedGameSessionPayload,
  providedSignature: string
): boolean {
  if (!providedSignature || typeof providedSignature !== 'string') return false;
  const expected = signGameSession(payload);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(providedSignature.trim(), 'utf8');
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function computeAuthoritativeCoinReward(params: {
  game: GameCatalogItem;
  outcome: 'won' | 'completed' | 'walkaway' | 'lost';
  score: number;
  elapsedSeconds: number;
}): number {
  const minC = Math.max(0, Math.round(params.game.rewardCoinsMin));
  const maxC = Math.max(minC, Math.round(params.game.rewardCoinsMax));
  const scoreNorm = Math.max(0, Math.min(1, Number(params.score || 0) / 100));

  if (params.outcome === 'lost') {
    // Small participation bonus only if user actually engaged well
    return params.elapsedSeconds >= params.game.minPlaySeconds
      ? Math.max(2, Math.round(minC * 0.35))
      : 0;
  }
  if (params.outcome === 'walkaway') {
    const ratio = Math.max(0.2, Math.min(0.85, scoreNorm));
    return Math.max(minC, Math.round(minC + (maxC - minC) * ratio));
  }
  if (params.outcome === 'won') {
    return Math.max(minC, Math.round(minC + (maxC - minC) * Math.max(0.65, scoreNorm)));
  }
  // completed
  return Math.max(minC, Math.round(minC + (maxC - minC) * Math.max(0.4, scoreNorm)));
}

export function sanitizePlainText(input: unknown, maxLen: number): string {
  return String(input ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `game-${Date.now().toString(36)}`;
}

export function sanitizeSafeExternalGameUrl(raw: unknown): string | null {
  const str = String(raw ?? '').trim();
  if (!str) return null;
  try {
    const u = new URL(str);
    if (u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '0.0.0.0') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80:')) return true;
  const v4 = normalized.startsWith('::ffff:') ? normalized.slice(7) : normalized;
  if (net.isIPv4(v4)) {
    const [a, b] = v4.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return false;
}

export async function validateAndFetchExternalGameApi(
  apiUrl: string
): Promise<{ ok: boolean; data?: unknown; error?: string }> {
  const safeUrl = sanitizeSafeExternalGameUrl(apiUrl);
  if (!safeUrl) {
    return { ok: false, error: 'API URL must be a valid public HTTPS URL without credentials.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(safeUrl);
  } catch {
    return { ok: false, error: 'Malformed API URL.' };
  }

  // DNS resolution SSRF check
  try {
    const lookups = await dns.lookup(parsed.hostname, { all: true });
    if (!lookups.length) {
      return { ok: false, error: 'Unable to resolve external host.' };
    }
    for (const addr of lookups) {
      if (isPrivateOrBlockedIp(addr.address)) {
        return { ok: false, error: 'Blocked private or internal IP destination.' };
      }
    }
  } catch {
    return { ok: false, error: 'DNS lookup failed for the provided host.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(safeUrl, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Aptfleet-Games-Importer/1.0',
      },
    });
    if (!response.ok) {
      return { ok: false, error: `External API returned HTTP ${response.status}.` };
    }
    const text = await response.text();
    if (text.length > 512_000) {
      return { ok: false, error: 'External payload exceeds 500 KB limit.' };
    }
    const json = JSON.parse(text);
    return { ok: true, data: json };
  } catch (err: any) {
    const msg = err?.name === 'AbortError' ? 'Request timed out (8s).' : err?.message || 'Failed to fetch JSON.';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timeout);
  }
}

export function normalizeIncomingGameItem(
  raw: any,
  opts?: { sourceLabel?: string; isAiGenerated?: boolean; order?: number }
): { ok: boolean; game?: GameCatalogItem; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Game item must be an object.' };
  }
  const title = sanitizePlainText(raw.title || raw.name, 90);
  if (title.length < 2) {
    return { ok: false, error: 'Game title is required (min 2 chars).' };
  }
  const allowedTypes: GameType[] = [
    'slide_puzzle',
    'ludo',
    'millionaire_quiz',
    'memory_puzzle',
    'external_url',
  ];
  const rawType = String(raw.type || '').trim() as GameType;
  const type: GameType = allowedTypes.includes(rawType)
    ? rawType
    : raw.externalUrl || raw.url
    ? 'external_url'
    : Array.isArray(raw.quizQuestions || raw.questions)
    ? 'millionaire_quiz'
    : Array.isArray(raw.memoryPairs || raw.pairs)
    ? 'memory_puzzle'
    : 'external_url';

  let externalUrl: string | undefined;
  if (type === 'external_url') {
    const checked = sanitizeSafeExternalGameUrl(raw.externalUrl || raw.url);
    if (!checked) {
      return { ok: false, error: 'External games require a valid public HTTPS URL.' };
    }
    externalUrl = checked;
  }

  let quizQuestions: GameQuizQuestion[] | undefined;
  const rawQs = raw.quizQuestions || raw.questions;
  if (Array.isArray(rawQs) && rawQs.length > 0) {
    quizQuestions = rawQs
      .slice(0, 20)
      .map((q: any, idx: number): GameQuizQuestion | null => {
        const question = sanitizePlainText(q?.question || q?.prompt, 240);
        const rawOpts = Array.isArray(q?.options) ? q.options : [];
        if (!question || rawOpts.length < 4) return null;
        const options: [string, string, string, string] = [
          sanitizePlainText(rawOpts[0], 120),
          sanitizePlainText(rawOpts[1], 120),
          sanitizePlainText(rawOpts[2], 120),
          sanitizePlainText(rawOpts[3], 120),
        ];
        const ciRaw = Number(q?.correctIndex ?? 0);
        const correctIndex = (ciRaw >= 0 && ciRaw <= 3 ? ciRaw : 0) as 0 | 1 | 2 | 3;
        const diffRaw = String(q?.difficulty || 'medium').toLowerCase();
        const difficulty = (
          ['easy', 'medium', 'hard', 'expert'].includes(diffRaw) ? diffRaw : 'medium'
        ) as GameQuizQuestion['difficulty'];
        return {
          id: sanitizePlainText(q?.id || `q-${idx + 1}`, 40),
          question,
          options,
          correctIndex,
          difficulty,
          category: sanitizePlainText(q?.category || 'General', 40),
          hint: q?.hint ? sanitizePlainText(q.hint, 180) : undefined,
          explanation: q?.explanation ? sanitizePlainText(q.explanation, 240) : undefined,
        };
      })
      .filter((item): item is GameQuizQuestion => item !== null);
  }

  let memoryPairs: GameMemoryPair[] | undefined;
  const rawPairs = raw.memoryPairs || raw.pairs;
  if (Array.isArray(rawPairs) && rawPairs.length > 0) {
    memoryPairs = rawPairs
      .slice(0, 12)
      .map((p: any, idx: number): GameMemoryPair | null => {
        const label = sanitizePlainText(p?.label || p?.name, 48);
        if (!label) return null;
        return {
          id: sanitizePlainText(p?.id || `pair-${idx + 1}`, 32),
          label,
          icon: sanitizePlainText(p?.icon || 'Zap', 12) || 'Zap',
          fact: p?.fact ? sanitizePlainText(p.fact, 160) : undefined,
        };
      })
      .filter((item): item is GameMemoryPair => item !== null);
  }

  const allowedCats: GameCatalogItem['category'][] = [
    'Puzzle',
    'Board',
    'Trivia',
    'Strategy',
    'Arcade',
    'External',
  ];
  const rawCat = sanitizePlainText(raw.category, 24) as GameCatalogItem['category'];
  const category: GameCatalogItem['category'] = allowedCats.includes(rawCat)
    ? rawCat
    : type === 'millionaire_quiz'
    ? 'Trivia'
    : type === 'ludo'
    ? 'Board'
    : type === 'external_url'
    ? 'External'
    : 'Puzzle';

  const allowedDiffs: GameCatalogItem['difficulty'][] = ['Easy', 'Medium', 'Hard', 'All Levels'];
  const rawDiff = sanitizePlainText(raw.difficulty, 20) as GameCatalogItem['difficulty'];
  const difficulty: GameCatalogItem['difficulty'] = allowedDiffs.includes(rawDiff) ? rawDiff : 'Medium';

  const minCoins = Math.max(1, Math.min(500, Math.round(Number(raw.rewardCoinsMin ?? 15))));
  const maxCoins = Math.max(minCoins, Math.min(1000, Math.round(Number(raw.rewardCoinsMax ?? Math.max(minCoins, 60)))));
  const now = new Date().toISOString();
  const id =
    typeof raw.id === 'string' && /^[a-z0-9_-]{4,64}$/i.test(raw.id)
      ? raw.id
      : `game-${sanitizeSlug(title).slice(0, 24)}-${crypto.randomBytes(3).toString('hex')}`;

  const rawAccent = String(raw.accentColor || '').trim();
  const accentColor = /^#[0-9a-f]{6}$/i.test(rawAccent) ? rawAccent : '#ef4444';
  const coverImageUrl = raw.coverImageUrl
    ? sanitizeSafeExternalGameUrl(raw.coverImageUrl) ||
      (String(raw.coverImageUrl).startsWith('/') ? String(raw.coverImageUrl).slice(0, 200) : undefined)
    : undefined;

  return {
    ok: true,
    game: {
      id,
      slug: sanitizeSlug(raw.slug || title),
      title,
      subtitle: sanitizePlainText(raw.subtitle || 'Interactive reward game on Aptfleet Arcade', 120),
      description: sanitizePlainText(
        raw.description || 'Play securely and earn verified Aptfleet Coins credited to your account.',
        600
      ),
      type,
      category,
      difficulty,
      coverImageUrl,
      accentColor,
      rewardCoinsMin: minCoins,
      rewardCoinsMax: maxCoins,
      minPlaySeconds: Math.max(5, Math.min(300, Math.round(Number(raw.minPlaySeconds ?? 12)))),
      cooldownSeconds: Math.max(5, Math.min(600, Math.round(Number(raw.cooldownSeconds ?? 15)))),
      maxDailyPlaysPerUser: Math.max(1, Math.min(50, Math.round(Number(raw.maxDailyPlaysPerUser ?? 10)))),
      isFeatured: Boolean(raw.isFeatured),
      isActive: raw.isActive === true,
      isBuiltIn: Boolean(raw.isBuiltIn),
      isAiGenerated: Boolean(opts?.isAiGenerated ?? raw.isAiGenerated),
      order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : Number(opts?.order ?? 10),
      sourceLabel: sanitizePlainText(opts?.sourceLabel || raw.sourceLabel || 'Admin Added', 60),
      externalUrl,
      quizQuestions,
      memoryPairs,
      puzzleGridSize: Number(raw.puzzleGridSize) === 4 ? 4 : 3,
      tags: Array.isArray(raw.tags)
        ? raw.tags.slice(0, 6).map((t: any) => sanitizePlainText(t, 20)).filter(Boolean)
        : [category],
      totalPlays: Math.max(0, Number(raw.totalPlays ?? 0)),
      totalCoinsAwarded: Math.max(0, Number(raw.totalCoinsAwarded ?? 0)),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
      updatedAt: now,
    },
  };
}

export async function generateGameWithGemini(params: {
  gameType: 'millionaire_quiz' | 'memory_puzzle';
  theme: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  itemCount: number;
}): Promise<{ ok: boolean; game?: GameCatalogItem; model?: string; status?: number; error?: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'GEMINI_API_KEY is not configured on the server. Add it to your environment variables to generate games with Gemini.',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const safeTheme = sanitizePlainText(params.theme || 'Electric Vehicles & Future Finance', 120);
  const count = Math.max(5, Math.min(params.gameType === 'millionaire_quiz' ? 15 : 8, Math.round(params.itemCount || 8)));

  try {
    if (params.gameType === 'millionaire_quiz') {
      const schema = {
        type: 'object',
        properties: {
          title: { type: 'string' },
          subtitle: { type: 'string' },
          description: { type: 'string' },
          accentColor: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          quizQuestions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                question: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                correctIndex: { type: 'integer' },
                difficulty: { type: 'string', enum: ['easy', 'medium', 'hard', 'expert'] },
                category: { type: 'string' },
                hint: { type: 'string' },
                explanation: { type: 'string' },
              },
              required: ['question', 'options', 'correctIndex', 'difficulty', 'category', 'hint', 'explanation'],
            },
          },
        },
        required: ['title', 'subtitle', 'description', 'accentColor', 'tags', 'quizQuestions'],
      };

      const prompt = `Create a fun, accurate, professional "Who Wants to Be a Millionaire"-style progressive trivia game for an EV & financial growth arcade.
Theme: ${safeTheme}
Target Difficulty: ${params.difficulty}
Number of questions: ${count}
Rules:
- Order questions from easiest to hardest.
- Each question must have EXACTLY 4 concise answer options.
- correctIndex must be 0, 1, 2, or 3 and point to the factually correct option.
- Keep accentColor a vibrant hex color like #f59e0b, #3b82f6, #10b981, or #ef4444.
- Do not include markdown or commentary outside the JSON.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });

      const rawText = interaction.output_text || '';
      if (!rawText) {
        return { ok: false, status: 502, error: 'Gemini returned an empty response.' };
      }
      const parsed = JSON.parse(rawText);
      const normalized = normalizeIncomingGameItem(
        {
          ...parsed,
          type: 'millionaire_quiz',
          category: 'Trivia',
          difficulty: params.difficulty,
          rewardCoinsMin: 15,
          rewardCoinsMax: params.difficulty === 'Hard' ? 140 : params.difficulty === 'Medium' ? 100 : 70,
          minPlaySeconds: 12,
          cooldownSeconds: 15,
          maxDailyPlaysPerUser: 8,
          isActive: false,
        },
        { sourceLabel: 'Gemini AI Studio Generator', isAiGenerated: true }
      );
      if (!normalized.ok || !normalized.game) {
        return { ok: false, status: 502, error: normalized.error || 'Generated quiz failed validation.' };
      }
      return { ok: true, game: normalized.game, model: 'gemini-helium' };
    }

    // Memory Match Puzzle
    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subtitle: { type: 'string' },
        description: { type: 'string' },
        accentColor: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        memoryPairs: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              icon: { type: 'string' },
              fact: { type: 'string' },
            },
            required: ['label', 'icon', 'fact'],
          },
        },
      },
      required: ['title', 'subtitle', 'description', 'accentColor', 'tags', 'memoryPairs'],
    };

    const prompt = `Create a crisp, engaging Memory Match Card Game for an EV & financial growth arcade.
Theme: ${safeTheme}
Target Difficulty: ${params.difficulty}
Number of unique pairs: ${count}
Rules:
- Each pair label should be short (1-3 words).
- Use a single clean Unicode symbol or short 1-2 char code for icon (e.g. ⚡, 🔋, 🚗, 💎, 📈, 🌞, 🏁, 🛡️).
- Include one concise, educational fact per pair.
- accentColor must be a valid 6-digit hex color like #10b981 or #3b82f6.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });

    const rawText = interaction.output_text || '';
    if (!rawText) {
      return { ok: false, status: 502, error: 'Gemini returned an empty response.' };
    }
    const parsed = JSON.parse(rawText);
    const normalized = normalizeIncomingGameItem(
      {
        ...parsed,
        type: 'memory_puzzle',
        category: 'Puzzle',
        difficulty: params.difficulty,
        rewardCoinsMin: 12,
        rewardCoinsMax: params.difficulty === 'Hard' ? 85 : params.difficulty === 'Medium' ? 65 : 45,
        minPlaySeconds: 10,
        cooldownSeconds: 12,
        maxDailyPlaysPerUser: 10,
        isActive: false,
      },
      { sourceLabel: 'Gemini AI Studio Generator', isAiGenerated: true }
    );
    if (!normalized.ok || !normalized.game) {
      return { ok: false, status: 502, error: normalized.error || 'Generated memory game failed validation.' };
    }
    return { ok: true, game: normalized.game, model: 'gemini-helium' };
  } catch (err: any) {
    const msg = err?.message || 'Gemini generation request failed.';
    const isQuota = /429|RESOURCE_EXHAUSTED|quota/i.test(msg);
    return {
      ok: false,
      status: isQuota ? 429 : 502,
      error: isQuota
        ? 'Gemini API quota reached. Please try again later or verify billing.'
        : `Gemini generation error: ${msg}`,
    };
  }
}
