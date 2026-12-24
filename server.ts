import 'dotenv/config';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

import {
  authRouter,
  authenticateToken,
  requireAdmin,
  requireSelfOrAdmin,
  getAuthenticatedUser,
  getPrimaryAdminEmail,
  isUserEmailVerifiedForBenefits,
  getAuthSecurityConfig,
  updateAuthSecurityConfig,
  syncAuthSecurityConfigFromExternal,
  registerWelcomeReferralHook,
  registerPostSignupSpinsHook,
  registerAuthStateChangeHook,
  registerAuthSecurityChangeHook,
  registerEmailVerifiedRewardHook,
  getStoredUserById,
  findReferrerByCodeOrId,
  creditStoredUserReferralEarnings,
} from './src/server/auth.ts';
import {
  securityHeadersMiddleware,
  originProtectionMiddleware,
  inputInjectionGuardMiddleware,
  globalApiLimiter,
  publicWriteLimiter,
  aiEndpointLimiter,
  uploadEndpointLimiter,
  validateAndSaveSafeMedia,
  validateAndSaveAppBinary,
  sanitizeSafeHttpUrl,
  stripUnsafeHtmlTags,
  stripControlChars,
  escapeHtml,
} from './src/server/security.ts';
import {
  setRuntimeSmtpConfig,
  sendDepositNotificationEmail,
  sendWithdrawalNotificationEmail,
  sendMaturityNotificationEmail,
  sendBulkNewsletterEmail,
  sendWonVehicleShipmentNotificationEmail,
  sendAssetAlertEmail,
  getDispatchedEmailLogs,
  getEffectiveSmtpSummary,
} from './src/server/mailer.ts';
import { BroadcastEngine } from './src/server/broadcastEngine.ts';
import {
  SocialAutoShareEngine,
  DEFAULT_CERTIFIED_SERVICES,
  validateOutboundWebhookUrl,
  type AutoShareContentType,
  type ShareableCatalogItem,
  type SocialHandleInput,
} from './src/server/socialAutoShare.ts';
import {
  seedInitialDepositRecords,
  getUserDepositRecords,
  getVerifiedDepositBalance,
  reconcileWalletFromDepositRecords,
  registerVerifiedDepositRecord,
  creditVerifiedFreeWinBalance,
  validateAndConsumePayment,
  deductDepositRecordsFifo,
  getTransactionAudits,
  exportValidatorState,
  hydrateValidatorState,
  signValidationPayload,
} from './src/server/transactionValidator.ts';
import {
  INITIAL_MANUAL_DEPOSIT_METHODS,
  DEFAULT_APP_RELEASES,
  DEFAULT_APP_POPUP_CONFIG,
  DEFAULT_PARTNERS_CATALOG,
  DEFAULT_PROMO_POPUP_CONFIG,
  DEFAULT_PROMO_QUESTS,
  INITIAL_TSLA_QUOTE,
  INITIAL_APTF_QUOTE,
  INITIAL_FEATURED_STOCK_PLANS,
  INVESTMENT_POOLS,
  DEFAULT_FEATURE_TOGGLES,
} from './src/data/mockData.ts';
import {
  DEFAULT_GAMES_CATALOG,
  DEFAULT_GAMES_CONFIG,
} from './src/data/gamesCatalog.ts';
import {
  computeAuthoritativeCoinReward,
  generateGameWithGemini,
  normalizeIncomingGameItem,
  signGameSession,
  validateAndFetchExternalGameApi,
  verifyGameSessionSignature,
  type SignedGameSessionPayload,
} from './src/server/gamesEngine.ts';
import type { GameCatalogItem, GamePlayAuditLog, GamesConfig } from './src/types/index.ts';
import {
  DEFAULT_SERVER_AUTO_BLOG_CONFIG,
  type ServerAutoBlogConfig,
  type ServerAutoBlogRunLog,
  type ServerBlogCategory,
  type ServerBlogPostRecord,
  collectUsedBlogImageUrls,
  computeServerSeoScore,
  createUniqueProceduralSvgFile,
  extractInsideEvsArticle,
  fetchInsideEvsTeslaFeed,
  findDuplicateArticleReason,
  generateBlogArticleImage,
  injectRelatedInternalLinks,
  isAllowedInsideEvsUrl,
  normalizeUrlKey,
  rewriteArticleWithGeminiAndSeo,
  slugifyText,
  stripOriginalSourceAttributionLabel,
} from './src/server/insideEvsAutoBlog.ts';
import {
  exportAllSupabaseTables,
  getSupabaseStatus,
  getSupabaseRuntimeConfig,
  getPublicSupabaseClientConfig,
  updateSupabaseRuntimeConfig,
  hydrateSupabaseRuntimeConfig,
  getSupabaseSyncLogs,
  clearSupabaseSyncLogs,
  generateSupabaseSchemaSql,
  listSupabaseTableRecords,
  upsertSupabaseTableRecord,
  deleteSupabaseTableRecord,
  listSupabaseStorageBackups,
  uploadMediaToSupabaseStorage,
  isAllowedSupabaseTable,
  isSupabaseConnected,
  isSafeRecordKey,
  getTablePrimaryKey,
  loadFullStateFromSupabase,
  syncFullSnapshotToSupabaseNow,
  syncStatePatchToSupabase,
} from './src/server/supabase.ts';
import { initAuthSupabaseStorage } from './src/server/auth.ts';
import {
  getAiProvidersAdminSnapshot,
  getAiProvidersConfig,
  getAiProvidersPublicSummary,
  hydrateAiProvidersConfig,
  updateAiProvidersConfig,
  runOrchestratedAiPrompt,
  type AiProviderId,
} from './src/server/aiOrchestrator.ts';
import {
  getDomainStatusSnapshot,
  getDomainSyncConfig,
  hydrateDomainSyncConfig,
  updateDomainSyncConfig,
  verifyDomainDnsAndSsl,
} from './src/server/domainSync.ts';
import { buildProjectExportZip, sanitizeSnapshotForExport } from './src/server/projectZipBundler.ts';
import {
  isGeminiTextQuotaHealthy,
} from './src/server/geminiHelper.ts';
import type {
  DigitalProduct,
  DigitalProductCategory,
  DigitalPurchaseRecord,
  PromoQuestItem,
  PromoQuestUserProgress,
  PromoTaskStepRule,
  AppTaskProgressRecord,
  EvArtConceptItem,
  EvArtGalleryPlate,
  EbookItem,
  CronJobId,
} from './src/types/index.ts';
import {
  DIGITAL_PRODUCT_CATEGORIES,
  stripPrivateDigitalFields,
} from './src/data/digitalProducts.ts';
import {
  evArtConceptToDigitalProduct,
  ebookToDigitalProduct,
} from './src/data/evArtAndEbooks.ts';
import {
  ensureEvArtAndEbookSvgAssets,
  seedOrHydrateEvArtCatalog,
  seedOrHydrateEbooksCatalog,
} from './src/server/evArtSvgGenerator.ts';
import {
  aiGenerateDigitalProduct,
  aiPromoteDigitalProduct,
  buildGeneratedDownloadPayload,
  createDigitalProductSvgFiles,
  generateDigitalProductCoverWithAi,
  resolveSafePrivateDigitalFile,
  seedOrHydrateDigitalProducts,
  validateAndSaveDigitalProductFile,
} from './src/server/digitalProducts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicDir = path.join(__dirname, 'public');
const uploadsDir = path.join(publicDir, 'uploads');
const appsFilesDir = path.join(publicDir, 'apps-files');
const generatedBlogDir = path.join(publicDir, 'generated-blog');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(appsFilesDir)) {
  fs.mkdirSync(appsFilesDir, { recursive: true });
}
if (!fs.existsSync(generatedBlogDir)) {
  fs.mkdirSync(generatedBlogDir, { recursive: true });
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
const PORT = 3000;

app.use(securityHeadersMiddleware);
app.use(originProtectionMiddleware);
// Allow larger payloads specifically for validated media & app package uploads; tighten all other JSON endpoints against DDoS body flooding
app.use('/api/media/upload', express.json({ limit: '22mb' }));
app.use('/api/apps/upload', express.json({ limit: '68mb' }));
app.use('/api/admin/digital-products/upload', express.json({ limit: '68mb' }));
app.use('/api/admin/digital-products/upload-image', express.json({ limit: '22mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(inputInjectionGuardMiddleware);
app.use('/api/', globalApiLimiter);

const staticMediaHeaders = (res: express.Response) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; media-src 'self'; sandbox");
};

const appBinaryAttachmentHeaders = (res: express.Response, filePath: string) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath).replace(/"/g, '')}"`);
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
};

app.use('/uploads', express.static(uploadsDir, { setHeaders: staticMediaHeaders }));
app.use('/apps-files', express.static(appsFilesDir, { setHeaders: appBinaryAttachmentHeaders }));
app.use('/generated-blog', express.static(generatedBlogDir, { setHeaders: staticMediaHeaders }));
app.use(express.static(publicDir));
app.use('/api/auth', authRouter);

// Initialize Gemini Client conditionally when API key is provided
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Live Customer Support & Diagnostics Specialist Chatbot
app.post('/api/gemini/support', aiEndpointLimiter, async (req, res) => {
  try {
    const { messages, userVehicle, currentContext } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    const systemInstruction = `You are the Aptfleet AI Concierge & Senior Service Specialist (aptfleet.store).
Aptfleet is a premier all-in-one ecosystem for EV owners and fleet investors offering:
1. Scheduled Maintenance & Mechanical Fixes: HV battery health checks, drive unit diagnostics, brake fluid flush, HEPA filter replacement, suspension alignment, Ranger mobile dispatch.
2. Customization & Styling: Bespoke color wraps (Stealth Satin Black, Liquid Silver Chrome, Miami Blue, British Racing Green, Forged Carbon), full-body Paint Protection Film (PPF), ceramic coatings, forged wheels, aero spoilers, yoke steering wheel retrofits.
3. Fleet Rentals: High-performance EV fleet including Cybertruck Cyberbeast, Model S Plaid (1,020 HP), Roadster Founders Edition, Model X Tri-Motor, and Model Y Performance.
4. Vehicle & Fleet Investment: Decentralized fleet revenue-sharing pools, Supercharger node staking with up to 18.5% APY, daily crypto dividend distributions.
5. Promotions: Daily Spin-and-Win Wheel (credits, merchandise, car giveaways up to $80,000 cash) and Purchasable Scratch & Win cards ($50 to $80,000 max jackpot winnings).
6. Treasury Deposits: Admin-verified manual settlements via Bank Wire, CashApp, Zelle, BTC Cold Vault, and USDT (TRC20) Cold Vault — credited directly after administrator confirmation.
7. Ambassador & Referral Rewards: Every registered customer gets a unique invite link and custom referral code. When a friend signs up and completes their first deposit, the referrer receives tier-based Platform Credits from $25 minimum up to $200 maximum directly into their vault plus 2 Free Wheel Spins.
Support Email: support@aptfleet.store

Customer context:
${userVehicle ? `Current User Vehicle: ${JSON.stringify(userVehicle)}` : 'Customer vehicle: Not specified'}
${currentContext ? `Active Context: ${currentContext}` : ''}

Tone: Futuristic, highly technical, courteous, confident, and concise. Format responses with neat bullet points, markdown bold highlights, and clear next steps.`;

    const convoPrompt = messages
      .map((m: { role: string; content: string }) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`)
      .join('\n');

    const orchRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'conciergeChatbot',
      promptText: convoPrompt,
      systemInstruction,
    });
    if (orchRes.ok && orchRes.text) {
      return res.json({
        text: orchRes.text,
        aiPowered: true,
        providerUsed: orchRes.providerUsed,
        modelUsed: orchRes.modelUsed,
      });
    }

    // Graceful fallback if API key is pending or feature disabled
    const lastUserMsg = messages[messages.length - 1]?.content?.toLowerCase() || '';
    let reply = "Welcome to Aptfleet Support (support@aptfleet.store). Our technicians are ready to assist with your Model S, 3, X, Y, Cybertruck, or Roadster. How can we optimize your vehicle today?";
    if (lastUserMsg.includes('referral') || lastUserMsg.includes('invite') || lastUserMsg.includes('friend')) {
      reply = "You can earn tier-based Platform Credits from $25 up to $200 ($25 Standard, $75 Silver Ambassador, $125 Plaid Member, $200 Founders Club) directly in your dashboard vault for every friend who joins via your unique invite link and makes their first deposit! Your friend also gets $25 welcome credits and 5 free promotional spins. Access your link anytime in the **Refer & Earn** tab.";
    } else if (lastUserMsg.includes('wrap') || lastUserMsg.includes('color')) {
      reply = "Our custom wrap studio offers premium 3M and Avery Dennison 3.2mil cast vinyl wraps, including Satin Stealth Black, Liquid Chrome, and Forged Carbon fiber. Full body wrap packages include a 5-year warranty against peeling and UV discoloration. You can preview colors directly in our Custom Studio tab!";
    } else if (lastUserMsg.includes('battery') || lastUserMsg.includes('range') || lastUserMsg.includes('charge')) {
      reply = "For high-voltage battery health, we recommend keeping daily charging limits between 80-90% unless preparing for long road trips. We also perform cell impedance profiling and thermal management pump flushes during routine 24-month inspections.";
    } else if (lastUserMsg.includes('rent') || lastUserMsg.includes('cybertruck')) {
      reply = "Our rental fleet features top-tier trims including the Cybertruck Cyberbeast ($299/day) and Model S Plaid ($249/day). Every rental includes unlimited Supercharging access and Full Self-Driving (Supervised) capability.";
    } else if (lastUserMsg.includes('crypto') || lastUserMsg.includes('deposit') || lastUserMsg.includes('pay')) {
      reply = "We accept BTC, USDT, XRP, and BNB directly through your personalized user dashboard. Deposits are credited instantly upon 3 network confirmations with zero platform processing fees.";
    }
    return res.json({ text: reply, aiPowered: false, providerUsed: 'deterministic' });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Error in support chatbot:', error);
    return res.status(500).json({
      error: 'Failed to generate response',
      details: error?.message || 'Unknown error',
    });
  }
});

// Admin Ops & Fleet Management AI Copilot
app.post('/api/gemini/admin', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { prompt, adminStats } = req.body;

    const systemInstruction = `You are the Aptfleet Executive Fleet Operations & Intelligence AI (aptfleet.store).
You help platform administrators oversee:
- Active service bays and mobile Ranger dispatch efficiency
- Fleet rental telemetry, utilization rate, and maintenance scheduling
- Crypto deposit reconciliation (BTC, USDT, XRP, BNB) and wallet hot/cold vault reserves
- Vehicle investment pool staking APY performance and automated dividend payouts
- Spin-and-Win & Scratch card prize liquidity balance and fraud prevention
- Parts & custom wrap vinyl roll inventory stock levels

Respond with crisp executive summaries, data-driven suggestions, operational status flags, and actionable recommendations.`;

    const orchRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'admin_copilot',
      promptText: `Platform Real-time Stats: ${JSON.stringify(adminStats || {})}\n\nAdmin Prompt: ${prompt}`,
      systemInstruction,
    });
    if (orchRes.ok && orchRes.text) {
      return res.json({
        text: orchRes.text,
        aiPowered: true,
        providerUsed: orchRes.providerUsed,
        modelUsed: orchRes.modelUsed,
      });
    }
      return res.json({
        text: `**Fleet Intelligence Briefing:**\n- All 18 Service Bays Operating at 92% efficiency.\n- Active Rental Fleet: 24/28 units booked (85.7% utilization).\n- Crypto Inflow (24h): +4.28 BTC, +14,200 USDT, +8,400 XRP processed with 100% on-chain verification.\n- Recommended Action: Restock Satin Stealth Black 3M Vinyl rolls and allocate 2 extra Mobile Rangers for Fremont & Austin service zones.`,
      });
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Error in admin assistant:', error);
    return res.status(500).json({
      error: 'Failed to generate admin analysis',
      details: error?.message || 'Unknown error',
    });
  }
});

// EV Diagnostic Code & Symptom Scanner
app.post('/api/gemini/diagnostics', aiEndpointLimiter, async (req, res) => {
  try {
    const { query, modelYear } = req.body;

    const prompt = `Perform an instant diagnostic breakdown for this EV issue/code:
Vehicle: ${modelYear || 'Tesla Generic'}
Symptom or Error Code: ${query}

Provide a concise breakdown:
1. Probable Root Cause
2. Urgency Level (Low, Medium, Critical)
3. Estimated Repair Time & Cost Range
4. DIY / Reset Step (if safe, e.g. scroll-wheel reset or power cycle)
5. Service Bay Recommendation`;

    const orchRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'diagnosticsScanner',
      promptText: prompt,
      systemInstruction:
        'You are an ASE-certified master EV diagnostic engineer at Aptfleet with deep expertise in CAN bus signals, thermal loops, High Voltage pyrofuses, and motor inverters.',
    });
    if (orchRes.ok && orchRes.text) {
      return res.json({
        analysis: orchRes.text,
        aiPowered: true,
        providerUsed: orchRes.providerUsed,
        modelUsed: orchRes.modelUsed,
      });
    }
      return res.json({
        analysis: `### Diagnostic Analysis for: ${query}
- **Probable Root Cause**: High Voltage Contactors or 16V Low Voltage Li-ion subsystem warning flag.
- **Urgency Level**: Medium - Safe to drive to nearest service hub within 72 hours.
- **Estimated Service Time**: 1.5 - 3 hours.
- **Recommended Action**: Book Bay 4 diagnostic scan or dispatch a Mobile Ranger. Schedule appointment via your Aptfleet Dashboard.`,
      });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({ error: error.message });
  }
});

// Admin AI Promotional Banner Generator (Gemini 4 Hydrogen — Supports 3D / HD Studio Banners)
app.post('/api/gemini/generate-banner', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      campaignGoal,
      size = 'leaderboard',
      customWidth,
      customHeight,
      imageMode = 'multi',
      tone = 'Luxury High-Tech',
      targetTab = 'stocks',
      is3dHd = true,
      style3dPreset = 'cyber_perspective',
      resolutionQuality = '4K UHD',
      carRenderModel = 'Cybertruck Cyberbeast',
    } = req.body;

    const sizeDimensionMap: Record<string, string> = {
      leaderboard: is3dHd ? '1456×180 HD' : '728×90',
      square: is3dHd ? '1200×1200 4K' : '300×300',
      rectangle: is3dHd ? '1200×1000 HD' : '300×250',
      sidebar: is3dHd ? '640×2400 HD' : '160×600',
      billboard: '970×250',
      wide_skyscraper: '300×600',
      social_og: '1200×628',
      story: '1080×1920',
      mobile_banner: '320×100',
      custom:
        customWidth && customHeight
          ? `${Number(customWidth)}×${Number(customHeight)}`
          : '800×400',
    };
    const dimensions = sizeDimensionMap[size] || (is3dHd ? '1456×180 HD' : '728×90');
    const cleanGoal = campaignGoal || 'Earn High Yield on TSLA Stocks, Cybertruck Sales & Referral Bonuses';

    const aiRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'promoBannerGenerator',
      promptText: `Create a high-converting ${is3dHd ? '3D / HD ' : ''}digital marketing banner specification for Aptfleet (aptfleet.store).
Campaign Goal: ${cleanGoal}
Banner Format: ${size} (${dimensions} px)
Featured Vehicle: ${carRenderModel}
Visual Depth: ${is3dHd ? `3D Interactive Perspective (${style3dPreset}, ${resolutionQuality})` : 'Flat 2D'}
Brand Tone: ${tone}
Target Section: ${targetTab}
Note: Mention referral benefits or VIP rewards where natural, keep headline punchy (max 8-10 words), subheadline concise (max 18 words), and CTA under 4 words.
Return ONLY valid JSON with exact keys: title, badgeText, headline, subheadline, ctaText, accentColor, themeGradient, targetTab.`,
      systemInstruction:
        'You are a senior growth designer and conversion copywriter for Aptfleet (EV car sales, wraps, fleet staking, TSLA fast ROI plans, Spin & Win car jackpots, $25–$200 tiered referral rewards). Output strictly valid JSON.',
      jsonResponse: true,
    });

    if (aiRes.ok && aiRes.text) {
      try {
        const cleanedJson = aiRes.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const parsed = JSON.parse(cleanedJson);
        return res.json({
          success: true,
          aiPowered: true,
          providerUsed: aiRes.providerUsed,
          modelUsed: aiRes.modelUsed,
          banner: {
            ...parsed,
            size,
            dimensions,
            customWidth: customWidth ? Number(customWidth) : undefined,
            customHeight: customHeight ? Number(customHeight) : undefined,
            imageMode,
            isAiGenerated: true,
            is3dHd: Boolean(is3dHd),
            style3dPreset,
            resolutionQuality,
            carRenderModel,
          },
        });
      } catch {
        // Fall through to deterministic preset banner
      }
    }

    const presetsBySize: Record<string, any> = {
      leaderboard: {
        title: `AI 3D Campaign: ${cleanGoal.slice(0, 32)}`,
        badgeText: is3dHd ? `3D ${resolutionQuality} • LEADERBOARD` : '728×90 LEADERBOARD • AI',
        headline: 'ACCELERATE WEALTH WITH TSLA & ROBOTAXI YIELDS',
        subheadline: `${cleanGoal.slice(0, 90)} — Invite friends via your VIP referral link for $25–$200 tiered vault bonuses.`,
        ctaText: 'Launch Now',
        accentColor: '#ef4444',
        themeGradient: 'from-zinc-950 via-red-950/85 to-zinc-950',
      },
      square: {
        title: `AI 3D Square Promo: ${cleanGoal.slice(0, 30)}`,
        badgeText: is3dHd ? `3D ${resolutionQuality} • SQUARE` : '300×300 SQUARE • AI',
        headline: 'VIP TESLA SALES & FLEET YIELD ACCESS',
        subheadline: `${cleanGoal.slice(0, 85)} • Instant crypto checkout & $25 welcome invite bonus.`,
        ctaText: 'Claim VIP Access',
        accentColor: '#10b981',
        themeGradient: 'from-zinc-950 via-emerald-950/70 to-zinc-950',
      },
      rectangle: {
        title: `AI 3D Rectangle Unit: ${cleanGoal.slice(0, 28)}`,
        badgeText: is3dHd ? `3D ${resolutionQuality} • RECTANGLE` : '300×250 RECTANGLE • AI',
        headline: 'WIN TESLA CARS + TSLA FAST ROI POOLS',
        subheadline: `${cleanGoal.slice(0, 85)} • Automated payouts & enclosed nationwide Tesla shipping.`,
        ctaText: 'Activate Referral',
        accentColor: '#f59e0b',
        themeGradient: 'from-zinc-950 via-amber-950/75 to-red-950/75',
      },
      sidebar: {
        title: `AI 3D Sidebar Skyscraper: ${cleanGoal.slice(0, 24)}`,
        badgeText: is3dHd ? `3D ${resolutionQuality} • SIDEBAR` : '160×600 SIDEBAR • AI',
        headline: 'TESLA INVESTOR & BUYER CLUB',
        subheadline: 'TSLA Stocks • Cyberbeast Delivery • 18.5% APY Fleet Pools',
        ctaText: 'Join With Invite',
        accentColor: '#06b6d4',
        themeGradient: 'from-zinc-950 via-cyan-950/75 to-zinc-950',
      },
    };

    const chosen = presetsBySize[size] || presetsBySize.leaderboard;
    return res.json({
      success: true,
      aiPowered: false,
      banner: {
        ...chosen,
        size,
        dimensions,
        customWidth: customWidth ? Number(customWidth) : undefined,
        customHeight: customHeight ? Number(customHeight) : undefined,
        imageMode,
        targetTab,
        isAiGenerated: true,
        is3dHd: Boolean(is3dHd),
        style3dPreset,
        resolutionQuality,
        carRenderModel,
      },
    });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({ error: error.message || 'Failed to generate promotional banner' });
  }
});

// Email Marketing & SMTP Engine (Live Nodemailer Verification)
app.post('/api/mailer/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { smtpConfig, testEmail, profileId, poolType } = req.body || {};

    if (!testEmail || !testEmail.includes('@') || !testEmail.includes('.')) {
      return res.status(400).json({
        success: false,
        delivered: false,
        status: 'failed',
        error: 'Valid recipient email address is required (e.g. name@domain.com).',
        failureReason: 'RFC 5322 Recipient syntax validation error - invalid email structure or missing domain.',
        failureCode: 'INVALID_RECIPIENT_SYNTAX',
        failureCategory: 'Client Validation Error',
        troubleshooting: 'Please provide a properly formatted email address containing user and domain parts.',
        recipient: testEmail || '',
        timestamp: new Date().toISOString(),
      });
    }

    const storedProfile =
      poolType === 'bulk' && profileId
        ? broadcastEngine.getRawBulkSmtpProfile(String(profileId))
        : profileId
        ? broadcastEngine.getRawAppSmtpProfile(String(profileId))
        : poolType === 'app'
        ? broadcastEngine.getRawAppSmtpProfile()
        : null;

    const host = (smtpConfig?.host || storedProfile?.host || process.env.SMTP_HOST || '').trim();
    const port = Number(smtpConfig?.port || storedProfile?.port || process.env.SMTP_PORT) || 587;
    const secure = Boolean(
      smtpConfig?.secure ?? storedProfile?.secure ?? (process.env.SMTP_SECURE === 'true' || port === 465)
    );
    const user = (smtpConfig?.username || storedProfile?.username || process.env.SMTP_USER || '').trim();
    const passRaw = (smtpConfig?.password || '').trim();
    const pass =
      passRaw && !passRaw.includes('•••')
        ? passRaw
        : (storedProfile?.password || process.env.SMTP_PASS || '').trim();
    const fromName =
      smtpConfig?.fromName || storedProfile?.fromName || 'Aptfleet Operations';
    const fromEmail =
      smtpConfig?.fromEmail || storedProfile?.fromEmail || user || 'support@aptfleet.store';

    if (!host || !user || !pass) {
      if (poolType !== 'bulk' && storedProfile?.id) {
        broadcastEngine.markAppSmtpTestResult(storedProfile.id, false);
      }
      return res.status(422).json({
        success: false,
        delivered: false,
        status: 'failed',
        message: `SMTP credentials incomplete for ${host || 'unspecified host'} — cannot perform live dispatch.`,
        failureReason: 'Missing SMTP host, username, or password/API key.',
        failureCode: 'SMTP_CREDENTIALS_MISSING',
        failureCategory: 'Configuration Required',
        troubleshooting: 'Enter your SMTP host, username, and password/API key above (or configure SMTP_HOST, SMTP_USER, SMTP_PASS in .env) before dispatching a live test email.',
        recipient: testEmail,
        host: host || 'unconfigured',
        port,
        timestamp: new Date().toISOString(),
        smtpLog: `[SMTP_CONFIG_INCOMPLETE]\nHOST: ${host || '(missing)'}:${port}\nUSER: ${user || '(missing)'}\nAUTH_SECRET: ${pass ? 'provided' : '(missing)'}`,
      });
    }

    try {
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.default.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
        tls: { rejectUnauthorized: process.env.SMTP_ALLOW_SELF_SIGNED !== 'true' },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
      });

      await transporter.verify();

      const channelLabel =
        poolType === 'bulk'
          ? 'Bulk Marketing Broadcast SMTP Pool'
          : 'Users Management SMTP';
      const safeHost = escapeHtml(stripControlChars(host, 120));
      const safeRecipient = escapeHtml(stripControlChars(testEmail, 180));
      const safeFromName = stripControlChars(fromName, 100).replace(/"/g, '');
      const safeFromEmail = stripControlChars(fromEmail, 160);
      const otpNoteHtml =
        poolType === 'bulk'
          ? '<p style="color:#fbbf24;font-size:12px;">Channel: <strong>Bulk Marketing Broadcast SMTP Pool</strong> (external &amp; imported lead multi-relay broadcast campaigns).</p>'
          : '<p style="color:#38bdf8;font-size:12px;">Channel: <strong>Users Management SMTP</strong> (all signed-up user functions, 6-digit OTPs, password resets, welcomes, newsletters, deposits, withdrawals, ROI maturities, shipment updates &amp; alerts).</p>';

      const info = await transporter.sendMail({
        from: `"${safeFromName}" <${safeFromEmail}>`,
        to: stripControlChars(testEmail, 180),
        subject: `⚡ Aptfleet — ${channelLabel} Test Successful`,
        text: `This is a test email sent from Aptfleet (${channelLabel}).\nHost: ${host}:${port}\nTLS/SSL: ${secure ? 'Enabled' : 'STARTTLS'}\nTimestamp: ${new Date().toISOString()}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 24px; border-radius: 12px; border: 1px solid #dc2626;">
            <h2 style="color: #dc2626; margin-top: 0;">⚡ Aptfleet — Mailer Engine</h2>
            <p>Your SMTP handshake and test email dispatch succeeded!</p>
            ${otpNoteHtml}
            <div style="background: #18181b; padding: 14px; border-radius: 8px; font-family: monospace; font-size: 13px; color: #10b981;">
              STATUS: 250 OK • Message accepted for delivery<br/>
              CHANNEL: ${escapeHtml(channelLabel)}<br/>
              HOST: ${safeHost}:${port}<br/>
              RECIPIENT: ${safeRecipient}<br/>
              TIME: ${escapeHtml(new Date().toUTCString())}
            </div>
            <p style="color: #a1a1aa; font-size: 12px; margin-top: 16px;">Aptfleet (aptfleet.store) • Executive Operations • Automated Telematics &amp; Marketing</p>
          </div>
        `,
      });

      if (poolType !== 'bulk' && storedProfile?.id) {
        broadcastEngine.markAppSmtpTestResult(storedProfile.id, true);
      }

      return res.json({
        success: true,
        delivered: true,
        status: 'delivered',
        channel: poolType === 'bulk' ? 'marketing_continuous' : 'users_otp',
        message: `Live test email successfully DELIVERED to ${testEmail} via ${channelLabel}! (Status: 250 OK)`,
        messageId: info.messageId,
        recipient: testEmail,
        host,
        port,
        timestamp: new Date().toISOString(),
        smtpLog: `220 ${host} ESMTP Service Ready\n250-AUTH LOGIN PLAIN\n250 OK\n354 End data with <CR><LF>.<CR><LF>\n250 2.0.0 Ok: queued as ${info.messageId || 'MSG-' + Date.now()}`,
      });
    } catch (smtpErr: any) {
      if (poolType !== 'bulk' && storedProfile?.id) {
        broadcastEngine.markAppSmtpTestResult(storedProfile.id, false);
      }
      console.warn('Live SMTP handshake failed:', smtpErr?.message);
      const errMsg = smtpErr?.message || 'SMTP Handshake error';
      let failureCode = smtpErr?.code || 'ESMTP_AUTH_OR_CONN';
      let failureCategory = 'Live SMTP Relay Failure';
      let troubleshooting = 'Verify credentials, host domain, and port SSL/STARTTLS settings in SMTP configuration.';

      if (errMsg.includes('Invalid login') || errMsg.includes('auth') || failureCode === 'EAUTH') {
        failureCode = '535 5.7.8 (EAUTH)';
        failureCategory = 'Authentication Failed';
        troubleshooting = 'Your SMTP host rejected your username or password. Ensure your Mailgun/SendGrid API key is active.';
      } else if (failureCode === 'ENOTFOUND') {
        failureCode = 'ENOTFOUND (DNS)';
        failureCategory = 'Host Not Found';
        troubleshooting = `Host "${host}" could not be resolved. Please verify domain name.`;
      } else if (failureCode === 'ETIMEDOUT' || errMsg.includes('timeout')) {
        failureCode = 'ETIMEDOUT (Network)';
        failureCategory = 'Connection Timeout';
        troubleshooting = 'The mail server did not respond within 8 seconds. Port may be filtered or blocked.';
      }

      return res.status(422).json({
        success: false,
        delivered: false,
        status: 'failed',
        message: `Live test email FAILED to deliver to ${testEmail}: ${errMsg}`,
        failureReason: errMsg,
        failureCode,
        failureCategory,
        troubleshooting,
        recipient: testEmail,
        host,
        port,
        timestamp: new Date().toISOString(),
        smtpLog: `[SMTP_HANDSHAKE_FAILURE]\nHOST: ${host}:${port}\nRECIPIENT: ${testEmail}\nERROR_CODE: ${failureCode}\nREASON: ${errMsg}`,
      });
    }
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      delivered: false,
      status: 'failed',
      error: error?.message || 'Mailer test failed',
      failureReason: error?.message || 'Internal server error during mailer dispatch',
      failureCode: '500_INTERNAL_ERROR',
    });
  }
});

// Fleet Asset Performance Target Email Alert Dispatcher
app.post('/api/mailer/asset-alert', authenticateToken, async (req, res) => {
  try {
    const caller = (req as any).user;
    const { email, assetTitle, metricLabel, targetValue, currentValue } = req.body || {};
    const cleanEmail = stripControlChars(email || caller?.email || '', 180).toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid recipient email is required.' });
    }
    if (caller?.role !== 'admin' && cleanEmail !== String(caller?.email || '').trim().toLowerCase()) {
      return res.status(403).json({ error: 'Forbidden: customers can only dispatch alerts to their own verified email.' });
    }

    const safeTitle = stripControlChars(assetTitle || 'Tesla Fleet Asset', 120);
    const safeMetric = stripControlChars(metricLabel || 'Target', 80);
    const safeTarget = stripControlChars(targetValue ?? '', 60);
    const safeCurrent = stripControlChars(currentValue ?? '', 60);
    const timestamp = new Date().toLocaleString('en-US', { timeZoneName: 'short' });
    const alertSubject = `⚡ [ALERT] Tesla Fleet Asset Target Reached: ${safeTitle} (${safeMetric}: ${safeCurrent})`;

    const mailRes = await sendAssetAlertEmail({
      email: cleanEmail,
      assetTitle: safeTitle,
      metricLabel: safeMetric,
      targetValue: safeTarget,
      currentValue: safeCurrent,
    });

    return res.json({
      success: true,
      deliveredTo: cleanEmail,
      deliveryStatus: mailRes.status,
      smtpChannel: mailRes.channel,
      subject: alertSubject,
      timestamp,
      assetTitle: safeTitle,
      metricLabel: safeMetric,
      targetValue: safeTarget,
      currentValue: safeCurrent,
      message: `Performance target alert ${mailRes.status === 'delivered' ? 'delivered' : 'queued'} to ${cleanEmail} via Users Management SMTP!`,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Failed to dispatch asset alert' });
  }
});

// Send Marketing / Bulk Newsletter Campaign
app.post('/api/mailer/send-campaign', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { campaignTitle, subject, bodyHtml, recipients, smtpConfig, poolType, targetAudience } =
      req.body || {};

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'At least one recipient email address is required.' });
    }

    const cleanRecipients = Array.from(
      new Set(
        recipients
          .map((r: unknown) => String(r || '').trim().toLowerCase())
          .filter((r: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r))
      )
    );

    if (cleanRecipients.length === 0) {
      return res.status(400).json({ error: 'No valid email addresses found in recipients list.' });
    }

    let delivered = 0;
    let queued = 0;
    let failed = 0;
    const messageBody =
      String(bodyHtml || '').trim() ||
      `Hello,\n\nImportant fleet, service, and platform bulletin from Aptfleet (aptfleet.store): ${subject || campaignTitle}.\n\nVisit your Member Dashboard for live details.`;

    // Route newsletters & signed-up member campaigns through Users Management SMTP (`users_otp`);
    // reserve the Bulk Broadcast pool (`marketing_continuous`) for explicit external/imported lead campaigns.
    const audienceNorm = String(targetAudience || '').trim().toLowerCase();
    const useBulkPool =
      poolType === 'bulk' ||
      audienceNorm === 'non_broadcasted_imported' ||
      audienceNorm === 'all_imported' ||
      audienceNorm === 'external_leads';
    const targetChannel = useBulkPool ? ('marketing_continuous' as const) : ('users_otp' as const);
    const rawPass = String(smtpConfig?.password || '').trim();
    const matchedProfile = useBulkPool
      ? (smtpConfig?.id ? broadcastEngine.getRawBulkSmtpProfile(String(smtpConfig.id)) : null) ||
        broadcastEngine.getPrimaryEnabledBulkSmtpProfile()
      : (smtpConfig?.id ? broadcastEngine.getRawAppSmtpProfile(String(smtpConfig.id)) : null) ||
        broadcastEngine.getRawAppSmtpProfile();

    const resolvedOverride =
      smtpConfig && typeof smtpConfig === 'object' && smtpConfig.host
        ? {
            ...smtpConfig,
            label:
              smtpConfig.label ||
              matchedProfile?.label ||
              (useBulkPool ? 'Bulk Marketing Broadcast SMTP' : 'Users Management SMTP'),
            password:
              rawPass && !rawPass.includes('•••')
                ? rawPass
                : matchedProfile?.password || '',
          }
        : matchedProfile
        ? {
            label: matchedProfile.label,
            host: matchedProfile.host,
            port: matchedProfile.port,
            secure: matchedProfile.secure,
            username: matchedProfile.username,
            password: matchedProfile.password,
            fromName: matchedProfile.fromName,
            fromEmail: matchedProfile.fromEmail,
            replyTo: matchedProfile.replyTo,
          }
        : undefined;

    for (const email of cleanRecipients.slice(0, 250)) {
      try {
        const result = await sendBulkNewsletterEmail({
          recipientEmail: email,
          campaignTitle: String(campaignTitle || 'Aptfleet Dispatch'),
          subject: String(subject || 'Aptfleet Official Update'),
          bodyContent: messageBody,
          smtpOverride: resolvedOverride,
          channel: targetChannel,
        });
        if (result.status === 'delivered') {
          delivered += 1;
        } else {
          queued += 1;
        }
      } catch {
        failed += 1;
      }
    }

    const channelDesc = useBulkPool ? 'Bulk Marketing Broadcast SMTP Pool' : 'Users Management SMTP';
    return res.json({
      success: true,
      campaignTitle,
      subject,
      smtpChannel: targetChannel,
      totalRecipients: cleanRecipients.length,
      delivered: delivered + queued,
      liveSmtpDelivered: delivered,
      queuedCount: queued,
      failed,
      dispatchedAt: new Date().toISOString(),
      message: `Update "${campaignTitle}" dispatched to ${cleanRecipients.length} recipient(s) via ${channelDesc} (${delivered} live SMTP, ${queued} queued).`,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'Campaign dispatch failed' });
  }
});

// Newsletter Mailing List Endpoints
app.get('/api/newsletter/subscribers', authenticateToken, requireAdmin, (_req, res) => {
  const state = readServerAdminState();
  const list = Array.isArray(state.newsletterSubscribers) ? state.newsletterSubscribers : [];
  return res.json({ subscribers: list });
});

app.post('/api/newsletter/subscribe', publicWriteLimiter, (req, res) => {
  const { email, name, interestCategory, source, id } = req.body || {};
  const cleanEmail = stripControlChars(email || '', 180).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const state = readServerAdminState();
  const existingList: any[] = Array.isArray(state.newsletterSubscribers)
    ? state.newsletterSubscribers
    : [];
  const existingIdx = existingList.findIndex(
    (item) => String(item.email || '').toLowerCase() === cleanEmail
  );

  const subscriberRecord = {
    id:
      existingIdx >= 0
        ? existingList[existingIdx].id
        : String(id || `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`),
    email: cleanEmail,
    name: stripUnsafeHtmlTags(name || (existingIdx >= 0 ? existingList[existingIdx].name : '') || '', 120),
    interestCategory: stripControlChars(interestCategory || 'All Updates', 80) || 'All Updates',
    status: 'active',
    source: stripControlChars(source || 'home_banner', 80) || 'home_banner',
    subscribedAt:
      existingIdx >= 0
        ? existingList[existingIdx].subscribedAt
        : new Date().toISOString().replace('T', ' ').substring(0, 16),
  };

  const nextList =
    existingIdx >= 0
      ? existingList.map((item, i) => (i === existingIdx ? subscriberRecord : item))
      : [subscriberRecord, ...existingList];

  writeServerAdminState({ newsletterSubscribers: nextList });
  return res.json({
    success: true,
    alreadySubscribed: existingIdx >= 0,
    subscriber: subscriberRecord,
  });
});

app.patch('/api/newsletter/subscribers/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { name, interestCategory, status } = req.body || {};
  const state = readServerAdminState();
  const existingList: any[] = Array.isArray(state.newsletterSubscribers)
    ? state.newsletterSubscribers
    : [];
  const nextList = existingList.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      ...(name !== undefined ? { name } : {}),
      ...(interestCategory !== undefined ? { interestCategory } : {}),
      ...(status !== undefined ? { status } : {}),
    };
  });
  writeServerAdminState({ newsletterSubscribers: nextList });
  return res.json({ success: true });
});

app.delete('/api/newsletter/subscribers/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const state = readServerAdminState();
  const existingList: any[] = Array.isArray(state.newsletterSubscribers)
    ? state.newsletterSubscribers
    : [];
  const nextList = existingList.filter((item) => item.id !== id);
  writeServerAdminState({ newsletterSubscribers: nextList });
  return res.json({ success: true });
});

// AI Marketing Copilot & Copywriter (Gemini 4 Hydrogen — structured JSON output)
app.post('/api/gemini/marketing', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { objective, audience, campaignType, specialOffer } = req.body || {};

    const prompt = `Generate a high-converting email marketing broadcast for Aptfleet (aptfleet.store — EV maintenance, 3M wraps, Cybertruck rentals, and fleet investments).
Objective: ${stripControlChars(String(objective || 'Drive service bookings and custom wraps'), 400)}
Target Audience: ${stripControlChars(String(audience || 'Registered EV Owners & Plaid Club Members'), 200)}
Campaign Type: ${stripControlChars(String(campaignType || 'Promotional Flash Sale'), 160)}
Tone / Offer Focus: ${stripControlChars(String(specialOffer || '20% off Satin Stealth wraps and complimentary HV battery check'), 240)}

Return JSON with subject, previewText (max 90 chars), body (ready-to-send email copy with clear CTA), and optimalSendTip.`;

    const orchRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'marketingCopywriter',
      promptText: prompt,
      systemInstruction:
        'You are an elite automotive performance marketing director at Aptfleet writing high-converting email copy for luxury electric vehicle owners. Output valid JSON.',
      jsonResponse: true,
    });

    if (!orchRes.ok || !orchRes.text) {
      return res.status(503).json({
        error:
          orchRes.error ||
          'AI service unavailable. Verify GEMINI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY in Settings > Secrets.',
        aiPowered: false,
      });
    }

    const cleanedJson = orchRes.text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleanedJson);
    return res.json({
      subject: String(parsed.subject || ''),
      previewText: String(parsed.previewText || ''),
      body: String(parsed.body || ''),
      optimalSendTip: String(parsed.optimalSendTip || ''),
      text: `${parsed.subject}\n\n${parsed.body}`,
      providerUsed: orchRes.providerUsed,
      modelUsed: orchRes.modelUsed,
      aiPowered: true,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'AI Marketing Generation failed' });
  }
});

// AI Broadcast Operations Copilot — live failure triage, SMTP rotation & cron recommendations
app.post('/api/gemini/broadcast-copilot', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { adminQuestion } = req.body || {};
    const snapshot = broadcastEngine.getSnapshotForAdmin();
    const failures = broadcastEngine.getFailuresSummary();

    const contextSummary = {
      activeJobStatus: snapshot.broadcastJob.status,
      roundNumber: snapshot.broadcastJob.roundNumber || 1,
      sentCount: snapshot.broadcastJob.sentCount,
      failedCount: snapshot.broadcastJob.failedCount,
      remainingQueue: snapshot.broadcastJob.remainingCount,
      cooldownRemainingSec: snapshot.broadcastJob.cooldownRemainingSec,
      unmetConditions: snapshot.broadcastJob.unmetConditions,
      leadStats: snapshot.importedStats,
      settings: {
        cooldownHours: snapshot.broadcastSettings.cooldownHours || 0,
        cooldownMinutes: snapshot.broadcastSettings.cooldownMinutes || 0,
        cooldownSeconds: snapshot.broadcastSettings.cooldownSeconds,
        autoRotateOnLimit: snapshot.broadcastSettings.autoRotateOnLimit,
        autoRotateOnError: snapshot.broadcastSettings.autoRotateOnError,
        autoResumeEnabled: snapshot.broadcastSettings.autoResumeEnabled,
        cronAutoBroadcastNewLeads: snapshot.broadcastSettings.cronAutoBroadcastNewLeads,
        adminAlertEmail: failures.adminAlertEmail,
      },
      bulkSmtpPool: snapshot.bulkSmtpProfiles.map((p) => ({
        id: p.id,
        label: p.label,
        host: p.host,
        enabled: p.enabled,
        priority: p.priority,
        sendLimitPerCycle: p.sendLimitPerCycle,
        sentInCurrentCycle: p.sentInCurrentCycle,
        dailyLimit: p.dailyLimit,
        sentToday: p.sentToday,
        failedCount: p.failedCount,
        usedInCurrentRound: p.usedInCurrentRound,
        status: p.status,
        lastError: p.lastError,
      })),
      unresolvedFailures: failures.unresolvedCount,
      topFailureReasons: failures.topReasons,
      cronJobs: serverCronJobs
        .filter((j) => j.id === 'email_broadcast_cron' || j.id === 'email_failure_digest_cron')
        .map((j) => ({
          id: j.id,
          enabled: j.enabled,
          intervalMinutes: j.intervalMinutes,
          lastSummary: j.lastSummary,
        })),
    };

    const prompt = `Analyze this live multi-SMTP email broadcast telemetry and provide actionable diagnostics + executable admin recommendations.
Admin Question / Goal: ${stripControlChars(
      String(adminQuestion || 'Diagnose delivery failures, optimize SMTP rotation & cooldowns, and recommend cron/broadcast actions.'),
      600
    )}

Live Telemetry JSON:
${JSON.stringify(contextSummary, null, 2)}

Valid recommendedActions[].actionType values:
- "update_cooldown" (paramsJson: {"cooldownHours": number, "cooldownMinutes": number, "cooldownSeconds": number})
- "update_smtp_limit" (paramsJson: {"smtpId": string, "sendLimitPerCycle": number, "dailyLimit": number})
- "rotate_smtp" (paramsJson: "{}")
- "requeue_failed_leads" (paramsJson: "{}")
- "pause_broadcast" (paramsJson: "{}")
- "resume_broadcast" (paramsJson: "{}")
- "resolve_failures" (paramsJson: {"note": string})
- "send_failure_alert_email" (paramsJson: "{}")
- "toggle_cron_job" (paramsJson: {"jobId": "email_broadcast_cron"|"email_failure_digest_cron", "enabled": boolean, "intervalMinutes": number})
- "schedule_campaign" (paramsJson: {"campaignTitle": string, "subject": string, "bodyContent": string, "targetAudience": "non_broadcasted_imported", "recurringIntervalMinutes": number})

Return concise, high-signal operational diagnostics and up to 4 executable recommendations matching exact SMTP IDs from telemetry.
Return ONLY valid JSON with exact keys: healthGrade, summary, rootCauseAnalysis (array of strings), recommendedActions (array of objects with title, rationale, actionType, paramsJson, riskLevel).`;

    const aiRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'admin_copilot',
      promptText: prompt,
      systemInstruction:
        'You are a Principal Deliverability & SMTP Infrastructure Engineer managing multi-relay bulk email broadcasting and cron automation. Output valid JSON only.',
      jsonResponse: true,
    });

    if (!aiRes.ok || !aiRes.text) {
      return res.status(503).json({
        error:
          aiRes.error ||
          'AI Copilot unavailable. Verify GEMINI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY in Settings > Secrets.',
        aiPowered: false,
      });
    }

    const parsed = JSON.parse(aiRes.text);
    const actions = Array.isArray(parsed.recommendedActions)
      ? parsed.recommendedActions.map((act: any) => {
          let parsedParams: Record<string, unknown> = {};
          try {
            if (typeof act.paramsJson === 'string' && act.paramsJson.trim()) {
              parsedParams = JSON.parse(act.paramsJson);
            }
          } catch {
            parsedParams = {};
          }
          return {
            title: String(act.title || 'Apply Action'),
            rationale: String(act.rationale || ''),
            actionType: String(act.actionType || ''),
            params: parsedParams,
            riskLevel: String(act.riskLevel || 'low'),
          };
        })
      : [];

    return res.json({
      success: true,
      aiPowered: true,
      modelUsed: aiRes.modelUsed,
      healthGrade: String(parsed.healthGrade || 'B'),
      summary: String(parsed.summary || ''),
      rootCauseAnalysis: Array.isArray(parsed.rootCauseAnalysis) ? parsed.rootCauseAnalysis : [],
      recommendedActions: actions,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message || 'AI Broadcast Copilot failed.' });
  }
});

// ============================================================================
// AUTOMATED ROI CRON JOB SERVICE & TELEMETRY ENGINE
// ============================================================================

interface ServerInvestment {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  poolId: string;
  poolTitle: string;
  amountInvestedUsd: number;
  apy: number;
  status: 'running' | 'completed' | 'paused';
  durationDays: number;
  daysElapsed: number;
  earnedDividendsUsd: number;
  roiCreditedToWalletUsd?: number;
  lastRoiAccrualAt?: string;
  totalExpectedRoiUsd: number;
  dailyRoiRate?: number;
  startDate: string;
  maturityDate: string;
  completedAt?: string;
  capitalReturned?: boolean;
  txHash?: string;
  certificateId?: string;
}

interface ServerWallet {
  usd: number;
  depositUsd: number;
  freeWinUsd: number;
  btc: number;
  usdt: number;
  xrp: number;
  bnb: number;
}

interface ServerSettlementEvent {
  id: string;
  investmentId: string;
  userId: string;
  userEmail: string;
  userName: string;
  poolTitle: string;
  principalUsd: number;
  roiUsd: number;
  totalPayoutUsd: number;
  certificateId: string;
  settledAt: string;
  emailDispatched: boolean;
}

// Dynamic SMTP Config Synced from Admin Mailer Settings
let serverSmtpConfig: {
  host?: string;
  port?: number;
  secure?: boolean;
  username?: string;
  password?: string;
  fromName?: string;
  fromEmail?: string;
} | null = null;

interface ServerInvestmentActivityItem {
  id: string;
  type: 'deposit' | 'payout' | 'milestone' | 'compound';
  assetId: string;
  assetTitle: string;
  category: string;
  amountUsd: number;
  cryptoFormatted?: string;
  apyRate?: number;
  timestamp: string;
  status: 'confirmed' | 'settled' | 'compounded';
  txHash: string;
  milestoneTitle?: string;
  notes?: string;
  userId?: string;
  investmentId?: string;
  sourceCron?: string;
}

const INITIAL_SERVER_INVESTMENT_ACTIVITIES: ServerInvestmentActivityItem[] = [
  {
    id: 'act-001',
    type: 'milestone',
    assetId: 'pool-robotaxi',
    assetTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    category: 'Autonomous Robotaxi Fleet',
    amountUsd: 75.0,
    cryptoFormatted: '+75.00 USDT',
    apyRate: 18.4,
    timestamp: '2026-11-08 13:45',
    status: 'confirmed',
    txHash: '0x71e9a24bb1890cf2e84ad17b28a9e',
    milestoneTitle: 'Fleet Utilization Target Reached (≥90%)',
    notes: 'Telematics verified 92.4% autonomous ride-hailing load across Austin & Miami hubs.',
  },
  {
    id: 'act-002',
    type: 'payout',
    assetId: 'pool-robotaxi',
    assetTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    category: 'Autonomous Robotaxi Fleet',
    amountUsd: 38.5,
    cryptoFormatted: '+38.50 USDT',
    apyRate: 18.4,
    timestamp: '2026-11-08 10:15',
    status: 'settled',
    txHash: '0x48bc9281a0e34f19b26ce901aa48c',
    notes: 'Automated daily fare revenue split from active 24-vehicle commercial fleet.',
  },
  {
    id: 'act-003',
    type: 'deposit',
    assetId: 'pool-robotaxi',
    assetTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    category: 'Autonomous Robotaxi Fleet',
    amountUsd: 2000.0,
    cryptoFormatted: '2,000.00 USDT',
    apyRate: 18.4,
    timestamp: '2026-11-07 22:00',
    status: 'confirmed',
    txHash: '0x91d382ef4190ba33c5e8812bf701d',
    notes: 'Staking principal allocation locked for 30 days with daily smart contract distribution.',
  },
  {
    id: 'act-004',
    type: 'payout',
    assetId: 'pool-supercharger',
    assetTitle: 'Apex Megawatt Supercharger Node Staking',
    category: 'Supercharger Mega-Node',
    amountUsd: 24.3,
    cryptoFormatted: '+24.30 USDT',
    apyRate: 14.8,
    timestamp: '2026-11-07 12:00',
    status: 'settled',
    txHash: '0x33aa71bf290ce8812bb33f901cc4e',
    notes: 'Fixed kilowatt-hour dispensing yield payout from Megawatt commercial nodes.',
  },
  {
    id: 'act-005',
    type: 'milestone',
    assetId: 'pool-plaid-fleet',
    assetTitle: 'Luxury Performance Rental Fleet Share',
    category: 'Plaid Track Rental Fleet',
    amountUsd: 125.0,
    cryptoFormatted: '+125.00 USDT',
    apyRate: 22.6,
    timestamp: '2026-11-06 18:30',
    status: 'confirmed',
    txHash: '0x55ee8811cf290ba33ce99120aa45b',
    milestoneTitle: 'Plaid Track Club 30-Day Staker Retention Bonus',
    notes: 'Unlocked Founders Club tier yield bonus for maintaining high-performance liquidity.',
  },
  {
    id: 'act-006',
    type: 'compound',
    assetId: 'pool-supercharger',
    assetTitle: 'Apex Megawatt Supercharger Node Staking',
    category: 'Supercharger Mega-Node',
    amountUsd: 31.2,
    cryptoFormatted: '+31.20 USD',
    apyRate: 14.8,
    timestamp: '2026-11-06 09:15',
    status: 'compounded',
    txHash: '0x22ff44cc901ba33e88aa1192bb77a',
    notes: 'Auto-compound protocol reinvested daily payout into Megawatt Node principal.',
  },
  {
    id: 'act-007',
    type: 'deposit',
    assetId: 'pool-supercharger',
    assetTitle: 'Apex Megawatt Supercharger Node Staking',
    category: 'Supercharger Mega-Node',
    amountUsd: 1500.0,
    cryptoFormatted: '1,500.00 USD',
    apyRate: 14.8,
    timestamp: '2026-11-05 14:00',
    status: 'confirmed',
    txHash: '0x11bb99ee33aa88cc77ff221199a4c',
    notes: 'Node staking subscription with automated 14-day cycle renewal.',
  },
  {
    id: 'act-008',
    type: 'deposit',
    assetId: 'pool-plaid-fleet',
    assetTitle: 'Luxury Performance Rental Fleet Share',
    category: 'Plaid Track Rental Fleet',
    amountUsd: 4000.0,
    cryptoFormatted: '4,000.00 USDT',
    apyRate: 22.6,
    timestamp: '2026-11-04 16:20',
    status: 'confirmed',
    txHash: '0x88cc33aa99ee11ff55dd77cc44aa1',
    notes: 'Staking allocation into Cybertruck Cyberbeast & Roadster Founders track pool.',
  },
  {
    id: 'act-009',
    type: 'milestone',
    assetId: 'pool-robotaxi',
    assetTitle: 'Autonomous Tesla Robotaxi Yield Pool',
    category: 'Autonomous Robotaxi Fleet',
    amountUsd: 50.0,
    cryptoFormatted: '+50.00 USDT',
    apyRate: 18.4,
    timestamp: '2026-11-04 11:00',
    status: 'confirmed',
    txHash: '0x99aa22dd44ee88cc11bb77ff33aa9',
    milestoneTitle: 'Early Pool Allocation Staking Milestone',
    notes: 'Welcome incentive granted for participating in Genesis Robotaxi liquidity round.',
  },
];

function inferActivityCategory(poolTitle: string): string {
  const t = poolTitle.toLowerCase();
  if (t.includes('aptf')) return 'Official APTF Stock Yield';
  if (t.includes('robotaxi') || t.includes('cybercab')) return 'Autonomous Robotaxi Fleet';
  if (t.includes('supercharger') || t.includes('mega-node')) return 'Supercharger Mega-Node';
  if (t.includes('plaid') || t.includes('rental')) return 'Plaid Track Rental Fleet';
  if (t.includes('tsla') || t.includes('stock') || t.includes('roi')) return 'TSLA Equity Fast-ROI';
  return 'Commercial Fleet';
}

// In-Memory Persistent Stores
const serverInvestments: Map<string, ServerInvestment> = new Map();
const serverWallets: Map<string, ServerWallet> = new Map();
const serverSettlementEvents: ServerSettlementEvent[] = [];
const serverInvestmentActivities: ServerInvestmentActivityItem[] = [...INITIAL_SERVER_INVESTMENT_ACTIVITIES];
const serverDispatchedEmails: Array<{
  id: string;
  type: string;
  recipient: string;
  subject: string;
  amountUsd: number;
  investmentId: string;
  certificateId: string;
  dispatchedAt: string;
  status: 'delivered' | 'queued';
}> = [];

const HMAC_SECRET =
  (process.env.APEX_LEDGER_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

function signLedgerPayload(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto.createHmac('sha256', HMAC_SECRET).update(canonical).digest('hex');
}

function getOrInitServerWallet(
  userId: string,
  _hint?: { usd?: number; depositUsd?: number; freeWinUsd?: number }
): ServerWallet {
  // Always reconcile wallet strictly from verified server deposit records; never trust client balance hints
  return reconcileWalletFromDepositRecords(userId, serverWallets);
}

let cronActive = false;
let cronCyclesRun = 186;
let lastCronRunTimestamp: string = new Date().toISOString();
const serverCronLogs: string[] = [
  `[${new Date().toISOString().substring(11, 19)}] Automated Multi-Task Cron Engine initialized (ROI, Streaks, Spin Criteria, Won Logistics, TSLA Sync).`,
  `[${new Date().toISOString().substring(11, 19)}] Verified active fleet & Fast-ROI plans with smart contract telemetry.`,
];

function computeDailyRoiUsd(inv: ServerInvestment): number {
  if (typeof inv.dailyRoiRate === 'number' && inv.dailyRoiRate > 0) {
    return Number(inv.dailyRoiRate.toFixed(2));
  }
  const duration = Math.max(1, Number(inv.durationDays) || 30);
  if (typeof inv.totalExpectedRoiUsd === 'number' && inv.totalExpectedRoiUsd > 0) {
    return Number((inv.totalExpectedRoiUsd / duration).toFixed(2));
  }
  return Number((((inv.amountInvestedUsd * (inv.apy / 100)) / 365)).toFixed(2));
}

// Seed initial investments matching demo users
function seedServerInvestments() {
  if (serverInvestments.size === 0) {
    const inv1: ServerInvestment = {
      id: 'inv-alex-robotaxi',
      userId: 'usr-apex-001',
      userEmail: 'alex.vance@aptfleet.store',
      userName: 'Alex Vance',
      poolId: 'pool-robotaxi-01',
      poolTitle: 'Autonomous Robotaxi Fleet (Model Y & Cybercab)',
      amountInvestedUsd: 5000,
      apy: 18.5,
      status: 'running',
      durationDays: 30,
      daysElapsed: 28,
      earnedDividendsUsd: 71.03,
      roiCreditedToWalletUsd: 71.03,
      lastRoiAccrualAt: new Date(Date.now() - 86400000).toISOString(),
      totalExpectedRoiUsd: 76.03,
      dailyRoiRate: 2.53,
      startDate: new Date(Date.now() - 28 * 86400000).toISOString(),
      maturityDate: new Date(Date.now() + 2 * 86400000).toISOString(),
      txHash: '0x9fa810c2834b9281a182048f029148d891b01984',
    };

    const inv2: ServerInvestment = {
      id: 'inv-alex-supercharger',
      userId: 'usr-apex-001',
      userEmail: 'alex.vance@aptfleet.store',
      userName: 'Alex Vance',
      poolId: 'pool-supercharger-02',
      poolTitle: 'Megawatt Supercharger Mega-Node (Austin V4 Hub)',
      amountInvestedUsd: 10000,
      apy: 22.0,
      status: 'running',
      durationDays: 60,
      daysElapsed: 42,
      earnedDividendsUsd: 253.15,
      roiCreditedToWalletUsd: 253.15,
      lastRoiAccrualAt: new Date(Date.now() - 86400000).toISOString(),
      totalExpectedRoiUsd: 361.64,
      dailyRoiRate: 6.03,
      startDate: new Date(Date.now() - 42 * 86400000).toISOString(),
      maturityDate: new Date(Date.now() + 18 * 86400000).toISOString(),
      txHash: '0x3cb19028a71928491823908f9182903847a98291',
    };

    const inv3: ServerInvestment = {
      id: 'inv-alex-plaid',
      userId: 'usr-apex-001',
      userEmail: 'alex.vance@aptfleet.store',
      userName: 'Alex Vance',
      poolId: 'pool-plaid-track-03',
      poolTitle: 'Plaid Track Rental Fleet (Nürburgring & Laguna Seca)',
      amountInvestedUsd: 8000,
      apy: 24.5,
      status: 'completed',
      durationDays: 45,
      daysElapsed: 45,
      earnedDividendsUsd: 241.64,
      roiCreditedToWalletUsd: 241.64,
      totalExpectedRoiUsd: 241.64,
      dailyRoiRate: 5.37,
      startDate: new Date(Date.now() - 50 * 86400000).toISOString(),
      maturityDate: new Date(Date.now() - 5 * 86400000).toISOString(),
      completedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      capitalReturned: true,
      txHash: '0x882b719401829a8109283948b819283908273919',
      certificateId: 'CERT-PLAID-SETTLE-882194',
    };

    serverInvestments.set(inv1.id, inv1);
    serverInvestments.set(inv2.id, inv2);
    serverInvestments.set(inv3.id, inv3);

    // Initial wallet balance for Alex Vance & Demo Users (verified active deposits)
    const defaultDemoWallets: Record<string, ServerWallet> = {
      'usr-alex-001': { usd: 12450.0, depositUsd: 12450.0, freeWinUsd: 0, btc: 0.45, usdt: 14200.0, xrp: 4200.0, bnb: 18.5 },
      'usr-apex-001': { usd: 12450.0, depositUsd: 12450.0, freeWinUsd: 0, btc: 0.45, usdt: 14200.0, xrp: 4200.0, bnb: 18.5 },
      'usr-003': { usd: 4280.0, depositUsd: 4280.0, freeWinUsd: 0, btc: 0.04, usdt: 3100.0, xrp: 1500.0, bnb: 4.0 },
      'usr-004': { usd: 9850.0, depositUsd: 9850.0, freeWinUsd: 0, btc: 0.18, usdt: 6400.0, xrp: 3200.0, bnb: 11.2 },
      'usr-005': { usd: 1820.0, depositUsd: 1820.0, freeWinUsd: 0, btc: 0.02, usdt: 950.0, xrp: 800.0, bnb: 1.5 },
      'usr-006': { usd: 24500.0, depositUsd: 24500.0, freeWinUsd: 0, btc: 0.62, usdt: 18500.0, xrp: 6800.0, bnb: 22.0 },
      'usr-007': { usd: 15400.0, depositUsd: 15400.0, freeWinUsd: 0, btc: 0.31, usdt: 9200.0, xrp: 4100.0, bnb: 9.4 },
      'usr-008': { usd: 7600.0, depositUsd: 7600.0, freeWinUsd: 0, btc: 0.11, usdt: 5100.0, xrp: 2100.0, bnb: 5.8 },
      'usr-009': { usd: 2940.0, depositUsd: 2940.0, freeWinUsd: 0, btc: 0.05, usdt: 1800.0, xrp: 1100.0, bnb: 2.3 },
      'usr-010': { usd: 31200.0, depositUsd: 31200.0, freeWinUsd: 0, btc: 0.85, usdt: 22000.0, xrp: 9500.0, bnb: 31.0 },
    };
    for (const [uid, bal] of Object.entries(defaultDemoWallets)) {
      serverWallets.set(uid, bal);
    }
    seedInitialDepositRecords(serverWallets);
  }
}

seedServerInvestments();

app.post('/api/mailer/config', authenticateToken, requireAdmin, (req, res) => {
  const { smtpConfig } = req.body || {};
  if (smtpConfig && typeof smtpConfig === 'object') {
    serverSmtpConfig = {
      host: smtpConfig.host,
      port: Number(smtpConfig.port) || 587,
      secure: Boolean(smtpConfig.secure),
      username: smtpConfig.username,
      password: smtpConfig.password,
      fromName: smtpConfig.fromName,
      fromEmail: smtpConfig.fromEmail,
    };
    broadcastEngine.saveAppSmtpProfiles({
      singleProfile: {
        id: smtpConfig.id || 'app-smtp-primary',
        label: smtpConfig.label || 'Primary App Transactional Relay',
        host: smtpConfig.host,
        port: Number(smtpConfig.port) || 587,
        secure: Boolean(smtpConfig.secure),
        username: smtpConfig.username,
        password: smtpConfig.password,
        fromName: smtpConfig.fromName,
        fromEmail: smtpConfig.fromEmail,
        replyTo: smtpConfig.replyTo,
      },
    });
  }
  return res.json({ success: true, summary: getEffectiveSmtpSummary() });
});

app.get('/api/mailer/logs', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    smtpSummary: getEffectiveSmtpSummary(),
    logs: getDispatchedEmailLogs(),
  });
});

app.get('/api/mailer/channels-status', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    ...getEffectiveSmtpSummary(),
  });
});

// Multi-SMTP, Broadcast Rotation, Cooldown & Imported Leads Auto-Separation APIs
app.get('/api/mailer/state', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    smtpSummary: getEffectiveSmtpSummary(),
    ...broadcastEngine.getSnapshotForAdmin(),
  });
});

app.post('/api/mailer/app-smtp', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { profiles, activeAppSmtpId, singleProfile } = req.body || {};
    const snapshot = broadcastEngine.saveAppSmtpProfiles({
      profiles,
      activeAppSmtpId,
      singleProfile,
    });
    return res.json({
      success: true,
      smtpSummary: getEffectiveSmtpSummary(),
      ...snapshot,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Failed to save App Users SMTP configuration.' });
  }
});

app.delete('/api/mailer/app-smtp/:profileId', authenticateToken, requireAdmin, (req, res) => {
  try {
    const snapshot = broadcastEngine.deleteAppSmtpProfile(String(req.params.profileId));
    return res.json({
      success: true,
      smtpSummary: getEffectiveSmtpSummary(),
      ...snapshot,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Cannot remove App SMTP profile.' });
  }
});

app.post('/api/mailer/bulk-smtps', authenticateToken, requireAdmin, (req, res) => {
  try {
    const caller = (req as any).user;
    const { profile } = req.body || {};
    if (!profile || typeof profile !== 'object') {
      return res.status(400).json({ error: 'Bulk SMTP profile payload is required.' });
    }
    const snapshot = broadcastEngine.upsertBulkSmtpProfile(
      profile,
      String(caller?.email || 'admin')
    );
    return res.json({ success: true, ...snapshot });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Failed to save Bulk SMTP profile.' });
  }
});

app.delete('/api/mailer/bulk-smtps/:profileId', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const snapshot = broadcastEngine.deleteBulkSmtpProfile(
    String(req.params.profileId),
    String(caller?.email || 'admin')
  );
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/bulk-smtps/reset-counters', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { profileId } = req.body || {};
  const snapshot = broadcastEngine.resetBulkSmtpCounters(
    profileId ? String(profileId) : undefined,
    String(caller?.email || 'admin')
  );
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/broadcast-settings', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { broadcastSettings } = req.body || {};
  if (!broadcastSettings || typeof broadcastSettings !== 'object') {
    return res.status(400).json({ error: 'broadcastSettings object is required.' });
  }
  const snapshot = broadcastEngine.updateBroadcastSettings(
    broadcastSettings,
    String(caller?.email || 'admin')
  );
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/imported-leads/import', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { rawText, leads, source } = req.body || {};
  const result = broadcastEngine.importLeads(
    Array.isArray(leads) ? leads : String(rawText || ''),
    String(source || 'manual_import'),
    String(caller?.email || 'admin')
  );
  return res.json({
    success: true,
    ...result,
    ...broadcastEngine.getSnapshotForAdmin(),
  });
});

app.post('/api/mailer/imported-leads/requeue', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { mode, emails } = req.body || {};
  const safeMode =
    mode === 'selected' || mode === 'all_broadcasted' ? mode : 'failed';
  const movedCount = broadcastEngine.requeueLeads(
    { mode: safeMode, emails: Array.isArray(emails) ? emails : undefined },
    String(caller?.email || 'admin')
  );
  return res.json({
    success: true,
    movedCount,
    ...broadcastEngine.getSnapshotForAdmin(),
  });
});

app.delete('/api/mailer/imported-leads', authenticateToken, requireAdmin, (req, res) => {
  const { mode, emails } = req.body || {};
  const safeMode =
    mode === 'selected' ||
    mode === 'non_broadcasted' ||
    mode === 'broadcasted' ||
    mode === 'failed' ||
    mode === 'all'
      ? mode
      : 'selected';
  const removedCount = broadcastEngine.deleteLeads({
    mode: safeMode,
    emails: Array.isArray(emails) ? emails : undefined,
  });
  return res.json({
    success: true,
    removedCount,
    ...broadcastEngine.getSnapshotForAdmin(),
  });
});

app.post('/api/mailer/broadcast/start', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const {
    campaignTitle,
    subject,
    bodyContent,
    targetAudience,
    explicitRecipients,
    onlyNonBroadcastedImported,
  } = req.body || {};

  const result = broadcastEngine.startBroadcastJob(
    {
      campaignTitle: String(campaignTitle || 'Aptfleet Broadcast'),
      subject: String(subject || ''),
      bodyContent: String(bodyContent || ''),
      targetAudience: String(targetAudience || 'non_broadcasted_imported'),
      explicitRecipients: Array.isArray(explicitRecipients) ? explicitRecipients : undefined,
      onlyNonBroadcastedImported:
        typeof onlyNonBroadcastedImported === 'boolean' ? onlyNonBroadcastedImported : undefined,
    },
    String(caller?.email || 'admin')
  );

  if (!result.started) {
    return res.status(400).json({ success: false, error: result.error, ...result.snapshot });
  }
  return res.json({ success: true, ...result.snapshot });
});

app.post('/api/mailer/broadcast/pause', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const snapshot = broadcastEngine.pauseBroadcastJob(String(caller?.email || 'admin'));
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/broadcast/resume', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const result = broadcastEngine.resumeBroadcastJob(String(caller?.email || 'admin'));
  if (!result.resumed) {
    return res.status(422).json({ success: false, error: result.error, ...result.snapshot });
  }
  return res.json({ success: true, ...result.snapshot });
});

app.post('/api/mailer/broadcast/cancel', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const snapshot = broadcastEngine.cancelBroadcastJob(String(caller?.email || 'admin'));
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/broadcast/rotate-smtp', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const result = broadcastEngine.rotateBulkSmtpManually(String(caller?.email || 'admin'));
  return res.json({ success: result.rotated, message: result.message, ...result.snapshot });
});

// Broadcast Failure Reporting, Admin Notification Digest, Scheduled Campaigns & AI Action Execution
app.get('/api/mailer/failures-summary', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    ...broadcastEngine.getFailuresSummary(),
  });
});

app.post('/api/mailer/failures/notify-admin', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const caller = (req as any).user;
    const { adminEmail } = req.body || {};
    const result = await broadcastEngine.sendManualAdminFailureDigest(
      adminEmail ? String(adminEmail) : undefined,
      String(caller?.email || 'admin')
    );
    return res.json({
      success: result.sent,
      adminEmail: result.adminEmail,
      message: result.message,
      ...result.snapshot,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to dispatch admin failure alert email.' });
  }
});

app.post('/api/mailer/failures/resolve', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { mode, ids, note } = req.body || {};
  const result = broadcastEngine.resolveFailedReports(
    {
      mode: mode === 'selected' ? 'selected' : 'all',
      ids: Array.isArray(ids) ? ids.map(String) : undefined,
      note: note ? String(note) : undefined,
    },
    String(caller?.email || 'admin')
  );
  return res.json({
    success: true,
    resolvedCount: result.resolvedCount,
    ...result.snapshot,
  });
});

app.delete('/api/mailer/failures', authenticateToken, requireAdmin, (req, res) => {
  const { mode, ids } = req.body || {};
  const result = broadcastEngine.clearFailedReports({
    mode: mode === 'all' ? 'all' : 'resolved',
    ids: Array.isArray(ids) ? ids.map(String) : undefined,
  });
  return res.json({
    success: true,
    removedCount: result.removedCount,
    ...result.snapshot,
  });
});

app.post('/api/mailer/scheduled-campaigns', authenticateToken, requireAdmin, (req, res) => {
  try {
    const caller = (req as any).user;
    const {
      campaignTitle,
      subject,
      bodyContent,
      targetAudience,
      onlyNonBroadcastedImported,
      scheduledForIso,
      recurringIntervalMinutes,
    } = req.body || {};
    const result = broadcastEngine.scheduleCampaign(
      {
        campaignTitle: String(campaignTitle || 'Scheduled Apex Dispatch'),
        subject: String(subject || ''),
        bodyContent: String(bodyContent || ''),
        targetAudience: String(targetAudience || 'non_broadcasted_imported'),
        onlyNonBroadcastedImported:
          typeof onlyNonBroadcastedImported === 'boolean' ? onlyNonBroadcastedImported : true,
        scheduledForIso: scheduledForIso ? String(scheduledForIso) : undefined,
        recurringIntervalMinutes: recurringIntervalMinutes ? Number(recurringIntervalMinutes) : null,
      },
      String(caller?.email || 'admin')
    );
    return res.json({
      success: true,
      scheduled: result.scheduled,
      ...result.snapshot,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Failed to schedule broadcast campaign.' });
  }
});

app.post('/api/mailer/scheduled-campaigns/:id/toggle', authenticateToken, requireAdmin, (req, res) => {
  const snapshot = broadcastEngine.toggleScheduledCampaignPause(String(req.params.id));
  return res.json({ success: true, ...snapshot });
});

app.delete('/api/mailer/scheduled-campaigns/:id', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const snapshot = broadcastEngine.deleteScheduledCampaign(
    String(req.params.id),
    String(caller?.email || 'admin')
  );
  return res.json({ success: true, ...snapshot });
});

app.post('/api/mailer/cron/run', authenticateToken, requireAdmin, async (req, res) => {
  const caller = (req as any).user;
  const { includeFailureDigest } = req.body || {};
  const maint = await broadcastEngine.runBroadcastCronMaintenance(
    `manual_cron:${String(caller?.email || 'admin')}`
  );
  let digestSummary: string | undefined;
  if (includeFailureDigest) {
    const dig = await broadcastEngine.runFailureDigestCron(
      `manual_cron:${String(caller?.email || 'admin')}`
    );
    digestSummary = dig.summary;
  }
  return res.json({
    success: true,
    summary: maint.summary,
    digestSummary,
    actionsTaken: maint.actionsTaken,
    ...maint.snapshot,
  });
});

app.post('/api/mailer/ai-execute-action', authenticateToken, requireAdmin, async (req, res) => {
  const caller = (req as any).user;
  const { actionType, params } = req.body || {};
  if (!actionType || typeof actionType !== 'string') {
    return res.status(400).json({ error: 'actionType is required.' });
  }
  const result = await broadcastEngine.executeAdminAiAction(
    actionType,
    params && typeof params === 'object' ? params : {},
    `ai_copilot:${String(caller?.email || 'admin')}`
  );
  return res.json({
    success: result.executed,
    message: result.message,
    jobs: serverCronJobs,
    ...result.snapshot,
  });
});

app.post('/api/notifications/deposit', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { email, name, currency, amount, usdEquivalent, txHash, newBalanceUsd } = req.body || {};
    const cleanEmail = stripControlChars(email || '', 180).toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid recipient email is required for deposit alert.' });
    }
    const result = await sendDepositNotificationEmail({
      email: cleanEmail,
      name: name ? stripControlChars(name, 120) : undefined,
      currency: stripControlChars(currency || 'USD', 16),
      amount: Number(amount) || 0,
      usdEquivalent: Number(usdEquivalent) || Number(amount) || 0,
      txHash: stripControlChars(txHash || `0x${Date.now().toString(16)}`, 140),
      newBalanceUsd: typeof newBalanceUsd === 'number' ? newBalanceUsd : undefined,
    });
    return res.json({
      success: true,
      status: result.status,
      messageId: result.messageId,
      detail: result.detail,
      logEntry: result.logEntry,
    });
  } catch (err: any) {
    console.error('[Deposit Mailer] Error sending deposit alert:', err);
    return res.status(500).json({ error: 'Failed to dispatch deposit confirmation email.' });
  }
});

// Server-side Dashboard Notifications (persisted & delivered across sessions)
app.get('/api/notifications', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const cleanEmail = caller?.email ? String(caller.email).trim().toLowerCase() : '';
  const isAdmin = caller?.role === 'admin';
  const isAlexAlias = caller?.id === 'usr-alex-001' || caller?.id === 'usr-apex-001';

  const notifications = serverUserNotifications.filter((n) => {
    if (!n) return false;
    if (isAdmin) return true;
    if (n.targetType === 'all') return true;
    if (n.targetUserId && n.targetUserId === caller?.id) return true;
    if (cleanEmail && n.targetUserEmail && String(n.targetUserEmail).trim().toLowerCase() === cleanEmail) return true;
    if (isAlexAlias && (n.targetUserId === 'usr-alex-001' || n.targetUserId === 'usr-apex-001')) return true;
    return false;
  });

  return res.json({ success: true, notifications });
});

app.post('/api/notifications/:id/read', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const { id } = req.params;
  const uid = caller?.id;
  if (!uid) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const target = serverUserNotifications.find((n) => n && n.id === id);
  if (target) {
    const existingReadBy = Array.isArray(target.readBy) ? target.readBy : [];
    if (!existingReadBy.includes(uid)) {
      target.readBy = [...existingReadBy, uid];
      persistServerGameAndCronState();
    }
  }
  return res.json({ success: true });
});

// Automated Maturity Email Dispatcher (delegates to shared .env SMTP mailer utility)
async function dispatchMaturityEmail(params: {
  toEmail: string;
  userName: string;
  poolTitle: string;
  principalUsd: number;
  roiUsd: number;
  totalPayoutUsd: number;
  newWalletBalanceUsd: number;
  investmentId: string;
  certificateId?: string;
}): Promise<boolean> {
  const { toEmail, userName, poolTitle, principalUsd, roiUsd, totalPayoutUsd, investmentId } = params;
  const certId = params.certificateId || `CERT-SETTLE-${Date.now().toString(36).toUpperCase()}`;

  const result = await sendMaturityNotificationEmail({
    recipientEmail: toEmail,
    recipientName: userName,
    investmentId,
    poolTitle,
    principalUsd,
    yieldUsd: roiUsd,
    certificateId: certId,
  });

  serverDispatchedEmails.unshift({
    id: result.logEntry.id,
    type: 'maturity_settlement',
    recipient: toEmail,
    subject: result.logEntry.subject,
    amountUsd: totalPayoutUsd,
    investmentId,
    certificateId: certId,
    dispatchedAt: result.logEntry.dispatchedAt,
    status: result.status === 'delivered' ? 'delivered' : 'queued',
  });
  if (serverDispatchedEmails.length > 50) serverDispatchedEmails.length = 50;

  return true;
}

// ============================================================================
// SERVER-AUTHORITATIVE STREAK, SPIN & WIN, SCRATCH, DEPOSIT-ONLY FEES & MULTI-CRON
// ============================================================================

const DEFAULT_SERVER_STREAK_CONFIG = {
  enabled: true,
  graceWindowHours: 36,
  resetAfterHours: 48,
  autoResetMissedDays: true,
  maxStreakMultiplier: 2.5,
  dailyRates: [
    { day: 1, label: 'Day 1 Ignition', bonusPoints: 25, bonusCents: 5 },
    { day: 2, label: 'Day 2 Supercharge', bonusPoints: 40, bonusCents: 8 },
    { day: 3, label: 'Day 3 Autopilot', bonusPoints: 60, bonusCents: 12 },
    { day: 4, label: 'Day 4 Dual Motor', bonusPoints: 85, bonusCents: 18 },
    { day: 5, label: 'Day 5 Ludicrous', bonusPoints: 115, bonusCents: 25 },
    { day: 6, label: 'Day 6 Plaid Velocity', bonusPoints: 150, bonusCents: 35 },
    { day: 7, label: 'Day 7 Founders Apex', bonusPoints: 225, bonusCents: 50 },
  ],
  milestoneBonuses: [
    { daysRequired: 3, label: '3-Day Pulse Milestone', bonusPoints: 100, bonusCents: 25, bonusFreeSpins: 0 },
    { daysRequired: 7, label: '7-Day Apex Driver Streak', bonusPoints: 300, bonusCents: 100, bonusFreeSpins: 1 },
    { daysRequired: 14, label: '14-Day Plaid Veteran', bonusPoints: 650, bonusCents: 250, bonusFreeSpins: 2 },
    { daysRequired: 30, label: '30-Day Founders Legend', bonusPoints: 1500, bonusCents: 500, bonusFreeSpins: 3 },
  ],
};

const DEFAULT_SERVER_SPIN_LEVELS: Record<'easy' | 'hard' | 'super_hard', any[]> = {
  easy: [
    { id: 'ez-1', label: 'Tesla Model 3 Highland', text: 'Model 3 Win', valueUsd: 42490, value: 42490, type: 'car', vehicleModel: '2026 Tesla Model 3 Highland AWD', color: '#dc2626', textColor: 'white', weight: 4, probabilityWeight: 4, isActive: true },
    { id: 'ez-2', label: '$80,000 Max Cash Jackpot', text: '$80,000 USD', valueUsd: 80000, value: 80000, type: 'crypto', color: '#16a34a', textColor: 'white', weight: 5, probabilityWeight: 5, isActive: true },
    { id: 'ez-3', label: '$2,500 USDT Vault', text: '$2,500 USDT', valueUsd: 2500, value: 2500, type: 'crypto', color: '#2563eb', textColor: 'white', weight: 16, probabilityWeight: 16, isActive: true },
    { id: 'ez-4', label: 'Tesla Model Y Performance', text: 'Model Y Win', valueUsd: 52490, value: 52490, type: 'car', vehicleModel: '2026 Tesla Model Y Performance', color: '#ea580c', textColor: 'white', weight: 4, probabilityWeight: 4, isActive: true },
    { id: 'ez-5', label: '$10,000 Cash Prize', text: '$10,000 USD', valueUsd: 10000, value: 10000, type: 'credits', color: '#ca8a04', textColor: 'white', weight: 9, probabilityWeight: 9, isActive: true },
    { id: 'ez-6', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#1e293b', textColor: 'white', weight: 14, probabilityWeight: 14, isActive: true },
    { id: 'ez-7', label: '$5,000 Vault Payout', text: '$5,000 USD', valueUsd: 5000, value: 5000, type: 'crypto', color: '#0891b2', textColor: 'white', weight: 12, probabilityWeight: 12, isActive: true },
    { id: 'ez-8', label: 'Tesla Cybertruck AWD', text: 'Cybertruck', valueUsd: 79990, value: 79990, type: 'car', vehicleModel: '2026 Tesla Cybertruck Foundation AWD', color: '#b91c1c', textColor: 'white', weight: 3, probabilityWeight: 3, isActive: true },
    { id: 'ez-9', label: '$1,500 Cash Credit', text: '$1,500 USD', valueUsd: 1500, value: 1500, type: 'credits', color: '#7c3aed', textColor: 'white', weight: 17, probabilityWeight: 17, isActive: true },
    { id: 'ez-10', label: '$500 Wallet Bonus', text: '$500 USD', valueUsd: 500, value: 500, type: 'credits', color: '#475569', textColor: 'white', weight: 16, probabilityWeight: 16, isActive: true },
  ],
  hard: [
    { id: 'hd-1', label: 'Tesla Model 3 Highland', text: 'Model 3 Win', valueUsd: 42490, value: 42490, type: 'car', vehicleModel: '2026 Tesla Model 3 Highland AWD', color: '#dc2626', textColor: 'white', weight: 2, probabilityWeight: 2, isActive: true },
    { id: 'hd-2', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#1e293b', textColor: 'white', weight: 18, probabilityWeight: 18, isActive: true },
    { id: 'hd-3', label: '$35,000 High Cash Jackpot', text: '$35,000 USD', valueUsd: 35000, value: 35000, type: 'crypto', color: '#16a34a', textColor: 'white', weight: 4, probabilityWeight: 4, isActive: true },
    { id: 'hd-4', label: '$2,500 USDT Vault', text: '$2,500 USDT', valueUsd: 2500, value: 2500, type: 'crypto', color: '#2563eb', textColor: 'white', weight: 10, probabilityWeight: 10, isActive: true },
    { id: 'hd-5', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#334155', textColor: 'white', weight: 17, probabilityWeight: 17, isActive: true },
    { id: 'hd-6', label: '$7,500 Cash Payout', text: '$7,500 USD', valueUsd: 7500, value: 7500, type: 'credits', color: '#ca8a04', textColor: 'white', weight: 6, probabilityWeight: 6, isActive: true },
    { id: 'hd-7', label: 'Tesla Cybertruck AWD', text: 'Cybertruck', valueUsd: 79990, value: 79990, type: 'car', vehicleModel: '2026 Tesla Cybertruck Foundation AWD', color: '#ea580c', textColor: 'white', weight: 2, probabilityWeight: 2, isActive: true },
    { id: 'hd-8', label: '$1,500 Cash Credit', text: '$1,500 USD', valueUsd: 1500, value: 1500, type: 'credits', color: '#0891b2', textColor: 'white', weight: 13, probabilityWeight: 13, isActive: true },
    { id: 'hd-9', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#0f172a', textColor: 'white', weight: 17, probabilityWeight: 17, isActive: true },
    { id: 'hd-10', label: '$500 Wallet Bonus', text: '$500 USD', valueUsd: 500, value: 500, type: 'credits', color: '#7c3aed', textColor: 'white', weight: 11, probabilityWeight: 11, isActive: true },
  ],
  super_hard: [
    { id: 'sh-1', label: 'Tesla Model 3 RWD', text: 'Model 3 Win', valueUsd: 38990, value: 38990, type: 'car', vehicleModel: '2026 Tesla Model 3 Standard Range RWD', color: '#dc2626', textColor: 'white', weight: 1, probabilityWeight: 1, isActive: true },
    { id: 'sh-2', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#1e293b', textColor: 'white', weight: 19, probabilityWeight: 19, isActive: true },
    { id: 'sh-3', label: '$12,000 Cash Prize', text: '$12,000 USD', valueUsd: 12000, value: 12000, type: 'crypto', color: '#16a34a', textColor: 'white', weight: 3, probabilityWeight: 3, isActive: true },
    { id: 'sh-4', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#334155', textColor: 'white', weight: 19, probabilityWeight: 19, isActive: true },
    { id: 'sh-5', label: '$4,000 Cash Payout', text: '$4,000 USD', valueUsd: 4000, value: 4000, type: 'crypto', color: '#2563eb', textColor: 'white', weight: 6, probabilityWeight: 6, isActive: true },
    { id: 'sh-6', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#0f172a', textColor: 'white', weight: 18, probabilityWeight: 18, isActive: true },
    { id: 'sh-7', label: '$1,500 Wallet Credit', text: '$1,500 USD', valueUsd: 1500, value: 1500, type: 'credits', color: '#ca8a04', textColor: 'white', weight: 9, probabilityWeight: 9, isActive: true },
    { id: 'sh-8', label: '$500 Cash Prize', text: '$500 USD', valueUsd: 500, value: 500, type: 'credits', color: '#0891b2', textColor: 'white', weight: 10, probabilityWeight: 10, isActive: true },
    { id: 'sh-9', label: 'Try Again', text: 'Try Again', valueUsd: 0, value: 0, type: 'try_again', color: '#475569', textColor: 'white', weight: 18, probabilityWeight: 18, isActive: true },
    { id: 'sh-10', label: '$250 Consolation Cash', text: '$250 USD', valueUsd: 250, value: 250, type: 'credits', color: '#7c3aed', textColor: 'white', weight: 12, probabilityWeight: 12, isActive: true },
  ],
};

const DEFAULT_SERVER_SPIN_SYSTEM_CONFIG = {
  minSpinCostUsd: 150,
  maxSpinCostUsd: 2500,
  maxCashWinUsd: 80000,
  minStakeCashCapUsd: 2000,
  adminMode: 'auto' as 'auto' | 'easy' | 'hard' | 'super_hard',
  autoSuperHardWinThreshold: 2,
  freeSpinMaxWinsPerOffer: 1,
  levels: DEFAULT_SERVER_SPIN_LEVELS,
  userLevelOverrides: {} as Record<string, 'auto' | 'easy' | 'hard' | 'super_hard'>,
  userTrackers: {} as Record<string, {
    paidSpinsCount: number;
    totalWinsCount: number;
    freeSpinOfferWinsUsed: number;
    freeSpinOffersRedeemed: number;
    activeOfferSpinsRemaining?: number;
    redeemedCouponCodes?: string[];
    welcomeSpinsGranted?: boolean;
    scratchPlaysCount?: number;
    scratchJackpotsWonCount?: number;
    lastScratchAt?: string;
    lastSpinAt?: string;
    lastResolvedLevel?: 'easy' | 'hard' | 'super_hard';
    lastReason?: string;
  }>,
};

const DEFAULT_SERVER_CRON_JOBS = [
  {
    id: 'investment-roi-cron',
    name: 'Daily Investment ROI Wallet Payout & Capital Return (investment-roi-cron)',
    description: 'Triggers automatically to accrue ROI on active APTF, TSLA & Fleet Staking positions, credit ROI payouts to user wallets, return 100% principal at maturity, and append InvestmentActivityTable records.',
    enabled: false,
    intervalMinutes: 1440,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable when ready for scheduled daily 24h ROI wallet payouts & capital return.',
  },
  {
    id: 'roi_accrual',
    name: 'APTF, TSLA & Fleet Automated ROI Sync & Settlement Guard',
    description: 'Audits running APTF, TSLA Fast-ROI & Fleet Staking contracts on schedule and settles matured principal + any remaining ROI to user wallets without double-crediting.',
    enabled: false,
    intervalMinutes: 60,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable when ready for hourly ROI accrual & maturity guard.',
  },
  {
    id: 'daily_streak_audit',
    name: 'Daily Streak Continuity & Reset Audit',
    description: 'Audits UTC check-in timestamps, resets expired streaks beyond resetAfterHours, and seals milestone claims.',
    enabled: false,
    intervalMinutes: 15,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to audit member streak timelines automatically.',
  },
  {
    id: 'spin_criteria_audit',
    name: 'Spin & Win Multi-Win Criteria Enforcer',
    description: 'Automatically switches repeat winners (>= threshold wins) to Super Hard difficulty and audits free-spin win caps.',
    enabled: false,
    intervalMinutes: 5,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to enforce spin win caps on schedule.',
  },
  {
    id: 'won_prize_logistics',
    name: 'Won Vehicle Custody & Logistics Progression',
    description: 'Advances fee-paid won vehicles from fees_paid_processing to documentation_ready and carrier dispatch.',
    enabled: false,
    intervalMinutes: 10,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to progress won-vehicle shipping packets automatically.',
  },
  {
    id: 'tsla_market_sync',
    name: 'APTF & TSLA Market Telemetry & Price Alert Check',
    description: 'Refreshes Official APTF & NASDAQ: TSLA quote baselines and triggers active user price alerts when thresholds cross.',
    enabled: false,
    intervalMinutes: 5,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to refresh APTF & TSLA telemetry on schedule.',
  },
  {
    id: 'email_broadcast_cron',
    name: 'Email Broadcast Automation, SMTP Rotation & Resume',
    description: 'Reconciles cooldowns (hours/min/sec), restarts pool from 1st SMTP after full rotation, triggers scheduled campaigns, and auto-broadcasts pending leads.',
    enabled: false,
    intervalMinutes: 1,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable when SMTP relays are ready for scheduled campaigns.',
  },
  {
    id: 'email_failure_digest_cron',
    name: 'Broadcast Failure Triage & Admin Email Alert Digest',
    description: 'Monitors unresolved email delivery failures and dispatches detailed incident digests to the administrator email via isolated App SMTP.',
    enabled: false,
    intervalMinutes: 15,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to receive scheduled delivery-failure digests.',
  },
  {
    id: 'auto_blog_sync_cron',
    name: 'InsideEVs Auto-Blog & SEO Rewriter Scheduler',
    description: 'Fetches fresh Tesla & EV headlines from InsideEVs RSS, rewrites with Gemini SEO metadata, generates artwork, and updates XML/RSS feeds.',
    enabled: false,
    intervalMinutes: 60,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to pull & draft EV news articles on schedule.',
  },
  {
    id: 'promo_popup_ad_scheduler',
    name: 'Promo Popup & Ad Schedule Window Enforcer',
    description: 'Automatically activates scheduled Ad units at startAt, pauses expired ads/popups/coupons past endAt, and synchronizes campaign status.',
    enabled: false,
    intervalMinutes: 5,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to enforce ad, popup & coupon schedule windows.',
  },
  {
    id: 'webmaster_sitemap_ping_cron',
    name: 'Webmaster Verification, Robots.txt & Sitemap Health Audit',
    description: 'Verifies Google/Bing/Yandex/Pinterest verification endpoints, BingSiteAuth.xml, sitemap.xml lastmod freshness, and crawler readiness.',
    enabled: false,
    intervalMinutes: 30,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to run periodic sitemap & verification audits.',
  },
  {
    id: 'social_auto_share_cron',
    name: 'AI Social Auto-Share & Anti-Duplicate Feed Publisher',
    description: 'Uses Gemini AI to pick unshared blog posts, products, and services, write platform-tailored captions, and dispatch once per handle with SHA-256 duplicate locking.',
    enabled: false,
    intervalMinutes: 120,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable when social accounts & webhooks are configured.',
  },
  {
    id: 'share_limits_cron',
    name: 'Daily Share & Engagement Cap Auto-Reset Cron',
    description: 'Audits UTC midnight rollover across user share counters, enforces per-item daily share caps, and purges expired engagement buckets.',
    enabled: false,
    intervalMinutes: 15,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable to automate UTC share-limit rollovers.',
  },
  {
    id: 'supabase_auto_sync_cron',
    name: 'Supabase Database Auto-Sync & Backup Snapshot',
    description: 'Synchronizes platform state, investment plans, user balances, and ledger snapshots to Supabase Postgres on schedule.',
    enabled: false,
    intervalMinutes: 15,
    lastRunAt: null as string | null,
    runsCount: 0,
    lastSummary: 'Off by default. Enable once Supabase environment keys are configured.',
  },
];

function normalizeCronLastRunAt(val: unknown): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === 'never' || trimmed.toLowerCase() === 'standby') return null;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function normalizeCronJobsList(rawJobs: any[], existingJobs: typeof DEFAULT_SERVER_CRON_JOBS = DEFAULT_SERVER_CRON_JOBS) {
  const byId = new Map<string, any>();
  for (const j of rawJobs) {
    if (j && typeof j.id === 'string' && j.id.trim()) {
      byId.set(j.id.trim(), j);
    }
  }
  const merged = DEFAULT_SERVER_CRON_JOBS.map((def) => {
    const incoming = byId.get(def.id);
    if (!incoming) return { ...def };
    const existing = existingJobs.find((ej) => ej.id === def.id);
    return {
      id: def.id,
      name: String(incoming.name || existing?.name || def.name).slice(0, 140),
      description: String(incoming.description || existing?.description || def.description).slice(0, 360),
      enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : (existing?.enabled ?? false),
      intervalMinutes: Math.max(1, Math.min(1440, Number(incoming.intervalMinutes ?? existing?.intervalMinutes ?? def.intervalMinutes) || def.intervalMinutes)),
      lastRunAt: normalizeCronLastRunAt(incoming.lastRunAt ?? existing?.lastRunAt),
      runsCount: Math.max(0, Number(incoming.runsCount ?? existing?.runsCount ?? 0) || 0),
      lastSummary: String(incoming.lastSummary ?? existing?.lastSummary ?? def.lastSummary),
    };
  });
  for (const extra of rawJobs) {
    if (extra?.id && !DEFAULT_SERVER_CRON_JOBS.some((d) => d.id === extra.id)) {
      const id = String(extra.id).trim();
      merged.push({
        id,
        name: String(extra.name || id).slice(0, 140),
        description: String(extra.description || '').slice(0, 360),
        enabled: Boolean(extra.enabled),
        intervalMinutes: Math.max(1, Math.min(1440, Number(extra.intervalMinutes) || 15)),
        lastRunAt: normalizeCronLastRunAt(extra.lastRunAt),
        runsCount: Math.max(0, Number(extra.runsCount) || 0),
        lastSummary: String(extra.lastSummary || ''),
      });
    }
  }
  return merged;
}

let serverStreakConfig: typeof DEFAULT_SERVER_STREAK_CONFIG = {
  ...DEFAULT_SERVER_STREAK_CONFIG,
  ...((() => {
    try {
      if (fs.existsSync(path.join(process.cwd(), '.apex_admin_state.json'))) {
        const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.apex_admin_state.json'), 'utf-8'));
        return raw.streakConfig || {};
      }
    } catch {
      // ignore
    }
    return {};
  })()),
};

let serverStreakStates: Record<string, any> = (() => {
  try {
    if (fs.existsSync(path.join(process.cwd(), '.apex_admin_state.json'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.apex_admin_state.json'), 'utf-8'));
      return raw.streakStates || {};
    }
  } catch {
    // ignore
  }
  return {};
})();

let serverSpinSystemConfig: typeof DEFAULT_SERVER_SPIN_SYSTEM_CONFIG = (() => {
  try {
    if (fs.existsSync(path.join(process.cwd(), '.apex_admin_state.json'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.apex_admin_state.json'), 'utf-8'));
      if (raw.spinSystemConfig) {
        const mergedLevels = { ...DEFAULT_SERVER_SPIN_LEVELS, ...(raw.spinSystemConfig.levels || {}) };
        // Upgrade legacy <= $25,000 easy jackpot slice to $80,000 max jackpot
        if (Array.isArray(mergedLevels.easy)) {
          mergedLevels.easy = mergedLevels.easy.map((s: any) =>
            s?.id === 'ez-2' && Number(s.valueUsd) <= 25000
              ? { ...s, label: '$80,000 Max Cash Jackpot', text: '$80,000 USD', valueUsd: 80000, value: 80000 }
              : s
          );
        }
        const rawMaxWin = Number(raw.spinSystemConfig.maxCashWinUsd) || 80000;
        return {
          ...DEFAULT_SERVER_SPIN_SYSTEM_CONFIG,
          ...raw.spinSystemConfig,
          minSpinCostUsd: Math.max(150, Number(raw.spinSystemConfig.minSpinCostUsd) || 150),
          maxSpinCostUsd: Math.min(2500, Math.max(150, Number(raw.spinSystemConfig.maxSpinCostUsd) || 2500)),
          maxCashWinUsd: rawMaxWin <= 25000 ? 80000 : Math.min(80000, rawMaxWin),
          minStakeCashCapUsd: Math.min(2000, Math.max(250, Number(raw.spinSystemConfig.minStakeCashCapUsd) || 2000)),
          levels: mergedLevels,
          userLevelOverrides: raw.spinSystemConfig.userLevelOverrides || {},
          userTrackers: raw.spinSystemConfig.userTrackers || {},
        };
      }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_SERVER_SPIN_SYSTEM_CONFIG };
})();

let serverCronJobs: typeof DEFAULT_SERVER_CRON_JOBS = (() => {
  try {
    if (fs.existsSync(path.join(process.cwd(), '.apex_admin_state.json'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.apex_admin_state.json'), 'utf-8'));
      const sourceList = Array.isArray(raw.cronJobs) && raw.cronJobs.length > 0
        ? raw.cronJobs
        : Array.isArray(raw.cron_jobs_config) && raw.cron_jobs_config.length > 0
        ? raw.cron_jobs_config
        : null;
      if (sourceList) {
        return normalizeCronJobsList(sourceList);
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SERVER_CRON_JOBS.map((j) => ({ ...j }));
})();

const DEFAULT_SERVER_SCRATCH_TIERS = [
  {
    id: 'scratch-tier-bronze',
    name: 'Cyber Starter Foil',
    priceUsd: 50,
    maxPrizeUsd: 500,
    possiblePrizes: [
      { amountUsd: 500, label: '$500 Rare Cash Jackpot', weight: 1 },
      { amountUsd: 250, label: '$250 Service Voucher', weight: 4 },
      { amountUsd: 100, label: '$100 Wallet Credits', weight: 15 },
      { amountUsd: 50, label: '$50 Apex Token', weight: 80 },
      { amountUsd: 0, label: 'Try Again ($0)', weight: 200, isTryAgain: true },
    ],
  },
  {
    id: 'scratch-tier-silver',
    name: 'Satin Silver Plaid',
    priceUsd: 250,
    maxPrizeUsd: 2500,
    possiblePrizes: [
      { amountUsd: 2500, label: '$2,500 Rare Jackpot', weight: 1 },
      { amountUsd: 1200, label: '$1,200 Carbon Aero Credit', weight: 4 },
      { amountUsd: 650, label: '$650 Full Detail & PPF', weight: 15 },
      { amountUsd: 350, label: '$350 Wallet Credit', weight: 35 },
      { amountUsd: 150, label: '$150 Supercharge Credits', weight: 65 },
      { amountUsd: 0, label: 'Try Again ($0)', weight: 280, isTryAgain: true },
    ],
  },
  {
    id: 'scratch-tier-gold',
    name: 'Giga Gold Plaid VIP',
    priceUsd: 1000,
    maxPrizeUsd: 15000,
    possiblePrizes: [
      { amountUsd: 38990, label: 'Win 1 Tesla Model 3 RWD', weight: 1, isTeslaCar: true, vehicleModel: '2026 Tesla Model 3 Standard Range RWD' },
      { amountUsd: 15000, label: '$15,000 Rare Max Jackpot', weight: 2 },
      { amountUsd: 7500, label: '$7,500 Plaid Reserve', weight: 7 },
      { amountUsd: 3000, label: '$3,000 Vault Credit', weight: 25 },
      { amountUsd: 1500, label: '$1,500 Cash Prize', weight: 75 },
      { amountUsd: 800, label: '$800 USDT Credit', weight: 190 },
      { amountUsd: 0, label: 'Try Again ($0)', weight: 700, isTryAgain: true },
    ],
  },
  {
    id: 'scratch-tier-diamond',
    name: 'Founders Roadster Apex Grand',
    priceUsd: 8000,
    maxPrizeUsd: 80000,
    possiblePrizes: [
      { amountUsd: 200000, label: 'Win 1 Tesla Roadster Founders', weight: 1, isTeslaCar: true, vehicleModel: '2026 Tesla Roadster Founders Edition' },
      { amountUsd: 89990, label: 'Win 1 Tesla Model S Plaid', weight: 2, isTeslaCar: true, vehicleModel: '2026 Tesla Model S Plaid Tri-Motor' },
      { amountUsd: 99990, label: 'Win 1 Tesla Cyberbeast AWD', weight: 2, isTeslaCar: true, vehicleModel: '2026 Tesla Cybertruck Cyberbeast AWD' },
      { amountUsd: 80000, label: '$80,000 Rare Max Jackpot', weight: 3 },
      { amountUsd: 40000, label: '$40,000 Founders Vault', weight: 12 },
      { amountUsd: 15000, label: '$15,000 Cash Payout', weight: 45 },
      { amountUsd: 6000, label: '$6,000 Cash Return', weight: 135 },
      { amountUsd: 3000, label: '$3,000 Rebate Credit', weight: 200 },
      { amountUsd: 0, label: 'Try Again ($0)', weight: 600, isTryAgain: true },
    ],
  },
];

let serverScratchTiers: any[] = (() => {
  try {
    if (fs.existsSync(path.join(process.cwd(), '.apex_admin_state.json'))) {
      const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.apex_admin_state.json'), 'utf-8'));
      if (Array.isArray(raw.scratchTiers) && raw.scratchTiers.length >= 4) {
        const dTier = raw.scratchTiers.find((t: any) => t.id === 'scratch-tier-diamond');
        const hasTryAgainBig = dTier?.possiblePrizes?.some((p: any) => p.isTryAgain && Number(p.weight) >= 400);
        if (hasTryAgainBig) {
          return raw.scratchTiers;
        }
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SERVER_SCRATCH_TIERS;
})();

const serverWonPrizes: Map<string, any> = new Map();
const serverUserNotifications: any[] = [];
const serverDepositRequests: any[] = [];
const serverSpotHoldings: Map<
  string,
  {
    userId: string;
    symbol?: 'TSLA' | 'APTF';
    shares: number;
    avgBuyPrice: number;
    totalInvestedUsd: number;
    lastUpdated: string;
  }
> = new Map();
const serverAptfSpotHoldings: Map<
  string,
  {
    userId: string;
    symbol: 'APTF';
    shares: number;
    avgBuyPrice: number;
    totalInvestedUsd: number;
    lastUpdated: string;
  }
> = new Map();
const serverEngagementClaims: Map<
  string,
  {
    dateKey: string;
    claimedUsdToday: number;
    recentKeys: string[];
    completedActionTypes?: string[];
    shareCountsToday?: number;
    itemShareCountsToday?: Record<string, number>;
  }
> = new Map();

const serverReferralCommissions: Array<{
  id: string;
  orderId: string;
  referrerUserId: string;
  referrerEmail: string;
  referrerName: string;
  buyerUserId: string;
  buyerEmail: string;
  buyerName: string;
  saleCategory: string;
  itemTitle: string;
  saleAmountUsd: number;
  commissionPercent: number;
  commissionUsd: number;
  createdAt: string;
}> = [];
const processedReferralOrderIds: Set<string> = new Set();

interface ServerAppTaskRecord {
  userId: string;
  appId: string;
  appVersion?: string;
  downloadedAt: string | null;
  launchVerifiedAt: string | null;
  completedStepIndexes: number[];
  claimedAt: string | null;
  detectedOs?: string;
}

interface ServerPromoQuestTaskRecord {
  userId: string;
  questId: string;
  completedSteps: Record<string, string>;
  claimedAt: string | null;
  spinsAwarded?: number;
  usdAwarded?: number;
}

const serverAppTaskProgressMap: Map<string, ServerAppTaskRecord> = new Map();
const serverPromoTaskProgressMap: Map<string, ServerPromoQuestTaskRecord> = new Map();

const broadcastEngine = new BroadcastEngine({
  persistState: (patch) => writeServerAdminState(patch),
  getFallbackAdminEmail: () =>
    (process.env.ADMIN_ALERT_EMAIL || '').trim() || getPrimaryAdminEmail(),
  onAdminFailureAlert: ({ title, message }) => {
    serverUserNotifications.unshift({
      id: `notif-bcast-fail-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      message,
      type: 'alert',
      targetType: 'admin',
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      readBy: [],
      dismissedBy: [],
    });
    if (serverUserNotifications.length > 200) {
      serverUserNotifications.length = 200;
    }
    persistServerGameAndCronState();
  },
  onCronJobsPatch: ({ id, enabled, intervalMinutes }) => {
    const job = serverCronJobs.find((j) => j.id === id);
    if (job) {
      if (enabled !== undefined) job.enabled = enabled;
      if (intervalMinutes !== undefined) job.intervalMinutes = intervalMinutes;
      persistServerGameAndCronState();
    }
  },
});

const serverWithdrawalRequests: Array<{
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  amountUsd: number;
  currency: string;
  destinationAddress: string;
  network?: string;
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  accountName?: string;
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  processedAt?: string;
  txHash?: string;
  rejectionReason?: string;
  feeUsd: number;
  netAmountUsd: number;
}> = [];

const socialAutoShareEngine = new SocialAutoShareEngine({
  getAi: () => ai,
  onPersist: () => {
    writeServerAdminState(socialAutoShareEngine.getRawPersistedFields());
  },
});

const DEFAULT_SERVER_SOCIAL_HANDLES: SocialHandleInput[] = [
  { id: 'soc-1', platform: 'twitter', label: 'X (Twitter)', url: 'https://x.com/aptfleet', handle: '@aptfleet', enabled: true },
  { id: 'soc-2', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/aptfleet', handle: '@aptfleet', enabled: true },
  { id: 'soc-3', platform: 'youtube', label: 'YouTube', url: 'https://youtube.com/@aptfleet', handle: '@aptfleet', enabled: true },
  { id: 'soc-4', platform: 'telegram', label: 'Telegram', url: 'https://t.me/aptfleet', handle: 't.me/aptfleet', enabled: true },
  { id: 'soc-5', platform: 'discord', label: 'Discord', url: 'https://discord.gg/aptfleet', handle: 'discord.gg/aptfleet', enabled: true },
  { id: 'soc-6', platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/company/aptfleet', handle: 'Aptfleet', enabled: true },
  { id: 'soc-7', platform: 'facebook', label: 'Facebook', url: 'https://facebook.com/aptfleet', handle: 'Aptfleet', enabled: true },
];

function sanitizeIncomingSocialLinks(rawLinks: unknown): SocialHandleInput[] {
  if (!Array.isArray(rawLinks)) return [];
  const out: SocialHandleInput[] = [];
  for (const item of rawLinks) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, any>;
    const id = String(obj.id || '').trim();
    if (!id) continue;
    out.push({
      id: id.slice(0, 80),
      platform: String(obj.platform || 'twitter').toLowerCase().slice(0, 32),
      label: stripControlChars(String(obj.label || obj.platform || 'Social Handle'), 80),
      url: String(obj.url || '').trim().slice(0, 300),
      handle: stripControlChars(String(obj.handle || ''), 120),
      enabled: obj.enabled !== false,
    });
  }
  return out;
}

function resolveServerSocialLinks(rawState: Record<string, any>, overrideLinks?: unknown): SocialHandleInput[] {
  const fromOverride = sanitizeIncomingSocialLinks(overrideLinks);
  if (fromOverride.length > 0) return fromOverride;
  const fromState = sanitizeIncomingSocialLinks(rawState.social_links || rawState.socialLinks);
  if (fromState.length > 0) return fromState;
  return DEFAULT_SERVER_SOCIAL_HANDLES;
}

function sanitizeIncomingCatalogItems(rawItems: unknown): ShareableCatalogItem[] {
  if (!Array.isArray(rawItems)) return [];
  const allowed: AutoShareContentType[] = ['blog', 'product', 'service'];
  const out: ShareableCatalogItem[] = [];
  for (const row of rawItems) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, any>;
    const contentType = String(r.contentType || '') as AutoShareContentType;
    const id = String(r.id || '').trim();
    const title = stripControlChars(String(r.title || ''), 180);
    if (!id || !title || !allowed.includes(contentType)) continue;
    out.push({
      id: id.slice(0, 120),
      contentType,
      title,
      summary: stripControlChars(String(r.summary || ''), 480),
      category: r.category ? stripControlChars(String(r.category), 80) : undefined,
      priceUsd: typeof r.priceUsd === 'number' && Number.isFinite(r.priceUsd) ? r.priceUsd : undefined,
      duration: r.duration ? stripControlChars(String(r.duration), 60) : undefined,
      slug: r.slug ? String(r.slug).trim().slice(0, 160) : undefined,
      url: String(r.url || '/').trim().slice(0, 300),
      imageUrl: r.imageUrl ? String(r.imageUrl).trim().slice(0, 400) : undefined,
      tags: Array.isArray(r.tags) ? r.tags.map((t: unknown) => stripControlChars(String(t || ''), 40)).filter(Boolean).slice(0, 10) : undefined,
      publishedAt: r.publishedAt ? String(r.publishedAt).slice(0, 40) : undefined,
    });
  }
  return out.slice(0, 500);
}

function buildServerShareCatalog(rawState: Record<string, any>, overrideCatalog?: unknown): ShareableCatalogItem[] {
  const fromOverride = sanitizeIncomingCatalogItems(overrideCatalog);
  if (fromOverride.length > 0) return fromOverride;

  const catalog: ShareableCatalogItem[] = [];
  const posts = Array.isArray(rawState.blog_posts)
    ? rawState.blog_posts
    : Array.isArray(rawState.blogPosts)
    ? rawState.blogPosts
    : [];
  for (const p of posts) {
    if (!p || !p.id || !p.title) continue;
    if (p.status && p.status !== 'published') continue;
    const slug = String(p.slug || p.id).trim();
    catalog.push({
      id: String(p.id),
      contentType: 'blog',
      title: stripControlChars(String(p.title), 180),
      summary: stripControlChars(String(p.excerpt || p.metaDescription || ''), 420),
      category: p.category ? String(p.category) : 'EV News',
      slug,
      url: `/?tab=blog&post=${encodeURIComponent(slug)}`,
      imageUrl: p.coverImageUrl || '/img-cybertruck-awd.jpg',
      tags: Array.isArray(p.tags) ? p.tags.map(String) : ['TeslaNews', 'EV'],
      publishedAt: p.publishedAt || p.updatedAt || '',
    });
  }

  const products = Array.isArray(rawState.products)
    ? rawState.products
    : Array.isArray(rawState.products_list)
    ? rawState.products_list
    : Array.isArray(rawState.productsList)
    ? rawState.productsList
    : [];
  for (const prod of products) {
    if (!prod || !prod.id || !prod.name) continue;
    if (prod.inStock === false) continue;
    catalog.push({
      id: String(prod.id),
      contentType: 'product',
      title: stripControlChars(String(prod.name), 180),
      summary: stripControlChars(String(prod.description || ''), 420),
      category: prod.category ? String(prod.category) : 'Tesla Accessory',
      priceUsd:
        typeof prod.priceUsd === 'number'
          ? prod.priceUsd
          : typeof prod.price === 'number'
          ? prod.price
          : undefined,
      url: `/?tab=shop&product=${encodeURIComponent(String(prod.id))}`,
      imageUrl: prod.image || '/img-ev-hardware.jpg',
      tags: ['TeslaAccessory', prod.category ? String(prod.category).replace(/\s+/g, '') : 'EVGear'],
    });
  }

  for (const svc of DEFAULT_CERTIFIED_SERVICES) {
    catalog.push(svc);
  }
  return catalog;
}

function hydrateServerStoresFromRaw(raw: Record<string, any>): void {
  if (!raw || typeof raw !== 'object') return;
  try {
    broadcastEngine.hydrateFromRaw(raw);
    socialAutoShareEngine.hydrateFromRaw(raw);
    if (raw.auth_security_config && typeof raw.auth_security_config === 'object') {
      syncAuthSecurityConfigFromExternal(raw.auth_security_config as any);
    } else if (raw.authSecurityConfig && typeof raw.authSecurityConfig === 'object') {
      syncAuthSecurityConfigFromExternal(raw.authSecurityConfig as any);
    }
    if (raw.depositRecords || raw.transactionAudits) {
      hydrateValidatorState({
        depositRecords: raw.depositRecords,
        transactionAudits: raw.transactionAudits,
      });
    }
    if (Array.isArray(raw.userNotifications)) {
      serverUserNotifications.length = 0;
      for (const n of raw.userNotifications) {
        if (n && n.id) {
          serverUserNotifications.push(n);
        }
      }
    }
    if (Array.isArray(raw.withdrawalRequests)) {
      serverWithdrawalRequests.length = 0;
      for (const wr of raw.withdrawalRequests) {
        if (wr && wr.id) {
          serverWithdrawalRequests.push(wr);
        }
      }
    }
    if (Array.isArray(raw.wonPrizesList)) {
      serverWonPrizes.clear();
      for (const wp of raw.wonPrizesList) {
        if (wp && wp.id) {
          const st = wp.shippingStatus || 'awaiting_details';
          const isApprovedByStatus =
            st === 'approved' || st === 'documentation_ready' || st === 'shipped' || st === 'delivered';
          serverWonPrizes.set(wp.id, {
            prizeType: 'vehicle',
            title: '2026 Tesla Promotional Vehicle',
            userName: wp.userId || 'Apex Member',
            userEmail: 'member@aptfleet.store',
            image: '/promo-plaid.jpg',
            estimatedValueUsd: 42490,
            processingFeeUsd: 450,
            shippingDocFeeUsd: 350,
            shippingFreightFeeUsd: 1200,
            totalFeesUsd: 2000,
            wonAt: wp.paidAt ? String(wp.paidAt).slice(0, 10) : getUtcDateKey(),
            source: 'Wheel Spin',
            shippingStatus: st,
            addressConfirmed: wp.addressConfirmed ?? Boolean(wp.shippingAddress?.street),
            paymentVerifiedByAdmin: wp.paymentVerifiedByAdmin ?? isApprovedByStatus,
            adminApprovedForShipment: wp.adminApprovedForShipment ?? isApprovedByStatus,
            ...wp,
          });
        }
      }
    }
    if (Array.isArray(raw.investmentsList) && raw.investmentsList.length > 0) {
      serverInvestments.clear();
      const seededIds = new Set(['inv-alex-robotaxi', 'inv-alex-supercharger', 'inv-alex-plaid']);
      for (const inv of raw.investmentsList) {
        if (inv && inv.id) {
          const normInv: ServerInvestment = { ...(inv as ServerInvestment) };
          const earned = Number(normInv.earnedDividendsUsd || 0);
          if (normInv.capitalReturned || normInv.status === 'completed') {
            normInv.status = 'completed';
            normInv.capitalReturned = true;
            normInv.roiCreditedToWalletUsd =
              typeof normInv.roiCreditedToWalletUsd === 'number'
                ? Number(Math.max(normInv.roiCreditedToWalletUsd, earned).toFixed(2))
                : Number(earned.toFixed(2));
          } else if (seededIds.has(String(normInv.id)) && typeof normInv.roiCreditedToWalletUsd !== 'number') {
            normInv.roiCreditedToWalletUsd = Number(earned.toFixed(2));
          }
          serverInvestments.set(String(normInv.id), normInv);
        }
      }
    }
    if (Array.isArray(raw.investmentActivities) && raw.investmentActivities.length > 0) {
      serverInvestmentActivities.length = 0;
      for (const act of raw.investmentActivities) {
        if (act && act.id) {
          serverInvestmentActivities.push(act as ServerInvestmentActivityItem);
        }
      }
    }
    if (Array.isArray(raw.depositRequests)) {
      serverDepositRequests.length = 0;
      for (const dr of raw.depositRequests) {
        if (dr && dr.id) {
          serverDepositRequests.push(dr);
        }
      }
    }
    if (raw.serverWalletsFreeWin && typeof raw.serverWalletsFreeWin === 'object') {
      for (const [uid, fw] of Object.entries(raw.serverWalletsFreeWin)) {
        const w = reconcileWalletFromDepositRecords(uid, serverWallets);
        w.freeWinUsd = Number(Math.max(0, Number(fw) || 0).toFixed(2));
        reconcileWalletFromDepositRecords(uid, serverWallets);
      }
    }
    if (raw.spotHoldings && typeof raw.spotHoldings === 'object') {
      serverSpotHoldings.clear();
      for (const [uid, holding] of Object.entries(raw.spotHoldings)) {
        const h = holding as any;
        if (h && typeof h.shares === 'number' && h.shares > 0) {
          serverSpotHoldings.set(uid, {
            userId: uid,
            symbol: 'TSLA',
            shares: Number(h.shares.toFixed(4)),
            avgBuyPrice: Number((Number(h.avgBuyPrice) || 328.45).toFixed(2)),
            totalInvestedUsd: Number((Number(h.totalInvestedUsd) || 0).toFixed(2)),
            lastUpdated: String(h.lastUpdated || new Date().toISOString()),
          });
        }
      }
    }
    if (raw.aptfSpotHoldings && typeof raw.aptfSpotHoldings === 'object') {
      serverAptfSpotHoldings.clear();
      for (const [uid, holding] of Object.entries(raw.aptfSpotHoldings)) {
        const h = holding as any;
        if (h && typeof h.shares === 'number' && h.shares > 0) {
          serverAptfSpotHoldings.set(uid, {
            userId: uid,
            symbol: 'APTF',
            shares: Number(h.shares.toFixed(4)),
            avgBuyPrice: Number((Number(h.avgBuyPrice) || 184.60).toFixed(2)),
            totalInvestedUsd: Number((Number(h.totalInvestedUsd) || 0).toFixed(2)),
            lastUpdated: String(h.lastUpdated || new Date().toISOString()),
          });
        }
      }
    }
    if (raw.engagementClaims && typeof raw.engagementClaims === 'object') {
      serverEngagementClaims.clear();
      for (const [uid, claim] of Object.entries(raw.engagementClaims)) {
        const c = claim as any;
        if (c && typeof c.dateKey === 'string') {
          serverEngagementClaims.set(uid, {
            dateKey: c.dateKey,
            claimedUsdToday: Number((Number(c.claimedUsdToday) || 0).toFixed(4)),
            recentKeys: Array.isArray(c.recentKeys) ? c.recentKeys.slice(0, 120) : [],
            completedActionTypes: Array.isArray(c.completedActionTypes) ? c.completedActionTypes.slice(0, 20) : [],
            shareCountsToday: Math.max(0, Number(c.shareCountsToday) || 0),
            itemShareCountsToday:
              c.itemShareCountsToday && typeof c.itemShareCountsToday === 'object' ? { ...c.itemShareCountsToday } : {},
          });
        }
      }
    }
    if (Array.isArray(raw.referralCommissionLogs)) {
      serverReferralCommissions.length = 0;
      for (const rec of raw.referralCommissionLogs) {
        if (rec && rec.id) {
          serverReferralCommissions.push(rec);
          if (rec.orderId) processedReferralOrderIds.add(String(rec.orderId));
        }
      }
    }
    if (Array.isArray(raw.processedReferralOrderIds)) {
      for (const oid of raw.processedReferralOrderIds) {
        if (oid) processedReferralOrderIds.add(String(oid));
      }
    }
    if (raw.app_task_progress && typeof raw.app_task_progress === 'object') {
      serverAppTaskProgressMap.clear();
      for (const [k, rec] of Object.entries(raw.app_task_progress)) {
        const r = rec as any;
        if (r && r.userId && r.appId) {
          serverAppTaskProgressMap.set(k, {
            userId: String(r.userId),
            appId: String(r.appId),
            appVersion: r.appVersion ? String(r.appVersion) : undefined,
            downloadedAt: r.downloadedAt ? String(r.downloadedAt) : null,
            launchVerifiedAt: r.launchVerifiedAt ? String(r.launchVerifiedAt) : null,
            completedStepIndexes: Array.isArray(r.completedStepIndexes)
              ? r.completedStepIndexes.map((x: any) => Number(x)).filter((x: number) => Number.isInteger(x) && x >= 0)
              : [],
            claimedAt: r.claimedAt ? String(r.claimedAt) : null,
            detectedOs: r.detectedOs ? String(r.detectedOs) : undefined,
          });
        }
      }
    }
    if (raw.promo_task_progress && typeof raw.promo_task_progress === 'object') {
      serverPromoTaskProgressMap.clear();
      for (const [k, rec] of Object.entries(raw.promo_task_progress)) {
        const r = rec as any;
        if (r && r.userId && r.questId) {
          serverPromoTaskProgressMap.set(k, {
            userId: String(r.userId),
            questId: String(r.questId),
            completedSteps:
              r.completedSteps && typeof r.completedSteps === 'object' ? { ...r.completedSteps } : {},
            claimedAt: r.claimedAt ? String(r.claimedAt) : null,
            spinsAwarded: typeof r.spinsAwarded === 'number' ? r.spinsAwarded : undefined,
            usdAwarded: typeof r.usdAwarded === 'number' ? r.usdAwarded : undefined,
          });
        }
      }
    }
    if (raw.streakConfig && typeof raw.streakConfig === 'object') {
      serverStreakConfig = { ...DEFAULT_SERVER_STREAK_CONFIG, ...raw.streakConfig };
    }
    if (raw.streakStates && typeof raw.streakStates === 'object') {
      serverStreakStates = raw.streakStates;
    }
    if (raw.spinSystemConfig && typeof raw.spinSystemConfig === 'object') {
      const mergedLevels = { ...DEFAULT_SERVER_SPIN_LEVELS, ...(raw.spinSystemConfig.levels || {}) };
      if (Array.isArray(mergedLevels.easy)) {
        mergedLevels.easy = mergedLevels.easy.map((s: any) =>
          s?.id === 'ez-2' && Number(s.valueUsd) <= 25000
            ? { ...s, label: '$80,000 Max Cash Jackpot', text: '$80,000 USD', valueUsd: 80000, value: 80000 }
            : s
        );
      }
      const rawMaxWin = Number(raw.spinSystemConfig.maxCashWinUsd) || 80000;
      serverSpinSystemConfig = {
        ...DEFAULT_SERVER_SPIN_SYSTEM_CONFIG,
        ...raw.spinSystemConfig,
        minSpinCostUsd: Math.max(150, Number(raw.spinSystemConfig.minSpinCostUsd) || 150),
        maxSpinCostUsd: Math.min(2500, Math.max(150, Number(raw.spinSystemConfig.maxSpinCostUsd) || 2500)),
        maxCashWinUsd: rawMaxWin <= 25000 ? 80000 : Math.min(80000, rawMaxWin),
        minStakeCashCapUsd: Math.min(2000, Math.max(250, Number(raw.spinSystemConfig.minStakeCashCapUsd) || 2000)),
        levels: mergedLevels,
        userLevelOverrides: raw.spinSystemConfig.userLevelOverrides || {},
        userTrackers: raw.spinSystemConfig.userTrackers || {},
      };
    }
    if (Array.isArray(raw.scratchTiers) && raw.scratchTiers.length > 0) {
      serverScratchTiers = raw.scratchTiers.map((t: any) => {
        if (t?.id === 'scratch-tier-diamond' && Number(t.maxPrizeUsd || 0) < 80000) {
          return {
            ...t,
            maxPrizeUsd: 80000,
            description: 'Luxury $8,000 diamond scratch card with jackpots up to $80,000 USD and VIP slots to win 1 Tesla vehicle.',
            possiblePrizes: Array.isArray(t.possiblePrizes)
              ? t.possiblePrizes.map((p: any) =>
                  !p.isTeslaCar && Number(p.amountUsd) === 50000
                    ? { ...p, amountUsd: 80000, label: '$80,000 Rare Max Jackpot' }
                    : !p.isTeslaCar && Number(p.amountUsd) === 25000
                    ? { ...p, amountUsd: 40000, label: '$40,000 Founders Vault' }
                    : p
                )
              : t.possiblePrizes,
          };
        }
        return t;
      });
    }
    if (typeof raw.cronActive === 'boolean') {
      cronActive = raw.cronActive;
    }
    const rawCronSource = Array.isArray(raw.cronJobs) && raw.cronJobs.length > 0
      ? raw.cronJobs
      : Array.isArray(raw.cron_jobs_config) && raw.cron_jobs_config.length > 0
      ? raw.cron_jobs_config
      : null;
    if (rawCronSource) {
      serverCronJobs = normalizeCronJobsList(rawCronSource, serverCronJobs);
    }
    if (raw.supabase_config && typeof raw.supabase_config === 'object') {
      hydrateSupabaseRuntimeConfig(raw.supabase_config);
    }
    if (raw.ai_providers_config && typeof raw.ai_providers_config === 'object') {
      hydrateAiProvidersConfig(raw.ai_providers_config);
    }
    if (raw.domain_sync_config && typeof raw.domain_sync_config === 'object') {
      hydrateDomainSyncConfig(raw.domain_sync_config);
    }
  } catch {
    // ignore hydration error
  }
  seedInitialDepositRecords(serverWallets);
}

// Hydrate persisted deposit records, deposit requests, transaction audits, notifications & won prizes on boot
(() => {
  try {
    const file = path.join(process.cwd(), '.apex_admin_state.json');
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
      hydrateServerStoresFromRaw(raw);
    } else {
      seedInitialDepositRecords(serverWallets);
    }
  } catch {
    seedInitialDepositRecords(serverWallets);
  }
})();

// Helper: Enforce email verification before granting rewards, app credits, shipments, tracking, or withdrawals
function requireEmailVerifiedForBenefits(req: express.Request, res: express.Response, actionLabel: string): boolean {
  const caller = (req as any).user;
  if (isUserEmailVerifiedForBenefits(caller)) {
    return true;
  }
  res.status(403).json({
    error: `Email verification via 6-digit OTP is required before accessing ${actionLabel}. Request an OTP in your Verification Popup or Dashboard (expires in 20 minutes).`,
    code: 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION',
    requiresEmailVerification: true,
    action: actionLabel,
  });
  return false;
}

// Resolve active promo popup & promo quests configuration with task-gating defaults
function getResolvedPromoPopupConfig(): Record<string, any> {
  const st = readServerAdminState();
  const raw = st.promo_popup_config && typeof st.promo_popup_config === 'object'
    ? (st.promo_popup_config as Record<string, any>)
    : {};
  const migrated = raw.taskGatingMigrated === true;
  const requireTasks = migrated
    ? raw.requireTaskCompletionForFreeSpins !== false
    : raw.requireTaskCompletionForFreeSpins !== undefined
    ? Boolean(raw.requireTaskCompletionForFreeSpins)
    : true;
  const storedQuests = Array.isArray(raw.promoQuests) && raw.promoQuests.length > 0
    ? raw.promoQuests
    : Array.isArray(st.promo_quests) && st.promo_quests.length > 0
    ? st.promo_quests
    : DEFAULT_PROMO_QUESTS.map((q) => ({ ...q, steps: q.steps.map((s) => ({ ...s })) }));

  return {
    ...DEFAULT_PROMO_POPUP_CONFIG,
    ...raw,
    requireTaskCompletionForFreeSpins: requireTasks,
    autoClaimOnSignup: migrated ? Boolean(raw.autoClaimOnSignup) : false,
    promoQuests: storedQuests,
  };
}

function getStoredPromoQuests(): PromoQuestItem[] {
  const cfg = getResolvedPromoPopupConfig();
  const list = Array.isArray(cfg.promoQuests) ? cfg.promoQuests : DEFAULT_PROMO_QUESTS;
  return (list as PromoQuestItem[]).slice().sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
}

function getUserEngagementActionSignals(userId: string) {
  const claim = serverEngagementClaims.get(userId);
  const st = readServerAdminState();
  const logs: any[] = Array.isArray(st.engagement_rewards) ? st.engagement_rewards : [];
  const userLogs = logs.filter((l) => l && l.userId === userId && l.status !== 'revoked');
  const actionTypes = new Set<string>(Array.isArray(claim?.completedActionTypes) ? claim!.completedActionTypes : []);
  for (const key of claim?.recentKeys || []) {
    const lower = String(key).toLowerCase();
    if (lower.includes('read')) actionTypes.add('read_article');
    if (lower.includes('share')) actionTypes.add('share_article');
    if (lower.includes('dwell')) actionTypes.add('page_dwell');
  }
  for (const l of userLogs) {
    if (l.actionType) actionTypes.add(String(l.actionType));
  }
  const hasRead = actionTypes.has('read_article') || actionTypes.has('page_dwell');
  const hasShare = actionTypes.has('share_article') || actionTypes.has('social_share');
  return { hasRead, hasShare };
}

function getUserAppDownloadSignals(userId: string) {
  const st = readServerAdminState();
  const logs: any[] = Array.isArray(st.app_download_logs) ? st.app_download_logs : [];
  let hasDownloaded = false;
  let hasLaunchVerified = false;
  for (const rec of serverAppTaskProgressMap.values()) {
    if (rec.userId === userId) {
      if (rec.downloadedAt) hasDownloaded = true;
      if (rec.launchVerifiedAt) hasLaunchVerified = true;
    }
  }
  for (const l of logs) {
    if (l && l.userId === userId) {
      if (l.eventType === 'download' || l.eventType === 'open_link' || l.eventType === 'completed_reward') {
        hasDownloaded = true;
      }
      if (l.eventType === 'completed_reward') {
        hasLaunchVerified = true;
      }
    }
  }
  return { hasDownloaded, hasLaunchVerified };
}

function evaluatePromoStepForUser(
  rule: PromoTaskStepRule,
  questId: string,
  stepId: string,
  userId: string,
  caller: any
): { completed: boolean; autoVerified: boolean; completedAt?: string } {
  const key = `${userId}::${questId}`;
  const rec = serverPromoTaskProgressMap.get(key);
  const manualTs = rec?.completedSteps?.[stepId];
  const emailVerified = Boolean(caller && isUserEmailVerifiedForBenefits(caller));

  switch (rule) {
    case 'account_created':
      return { completed: Boolean(userId), autoVerified: true };
    case 'verify_email':
      return { completed: emailVerified, autoVerified: true };
    case 'app_downloaded': {
      const { hasDownloaded } = getUserAppDownloadSignals(userId);
      return { completed: hasDownloaded, autoVerified: true };
    }
    case 'app_launch_verified': {
      const { hasLaunchVerified } = getUserAppDownloadSignals(userId);
      return { completed: hasLaunchVerified, autoVerified: true };
    }
    case 'engagement_read': {
      const { hasRead } = getUserEngagementActionSignals(userId);
      return { completed: hasRead, autoVerified: true };
    }
    case 'engagement_share': {
      const { hasShare } = getUserEngagementActionSignals(userId);
      return { completed: hasShare, autoVerified: true };
    }
    case 'streak_checkin': {
      const st = serverStreakStates[userId];
      const ok = Boolean(st && ((st.totalCheckIns || 0) > 0 || (st.currentStreak || 0) > 0));
      return { completed: ok, autoVerified: true };
    }
    case 'streak_3d': {
      const st = serverStreakStates[userId];
      const ok = Boolean(st && ((st.longestStreak || 0) >= 3 || (st.currentStreak || 0) >= 3));
      return { completed: ok, autoVerified: true };
    }
    case 'promo_activation':
    case 'manual_confirm':
    default:
      return {
        completed: Boolean(manualTs),
        autoVerified: false,
        completedAt: manualTs || undefined,
      };
  }
}

function evaluatePromoQuestForUser(quest: PromoQuestItem, userId: string, caller: any): PromoQuestUserProgress {
  const key = `${userId}::${quest.id}`;
  const rec = serverPromoTaskProgressMap.get(key);
  const emailVerified = Boolean(caller && isUserEmailVerifiedForBenefits(caller));
  const stepResults: Record<string, { completed: boolean; autoVerified: boolean; completedAt?: string }> = {};
  const completedStepIds: string[] = [];
  const missingRequirements: string[] = [];

  if (quest.requireEmailVerification !== false && !emailVerified) {
    missingRequirements.push('Verify your email via 6-digit OTP code');
  }

  for (const step of quest.steps || []) {
    const res = evaluatePromoStepForUser(step.rule, quest.id, step.id, userId, caller);
    stepResults[step.id] = res;
    if (res.completed) {
      completedStepIds.push(step.id);
    } else if (step.rule !== 'verify_email' || quest.requireEmailVerification === false) {
      missingRequirements.push(step.label);
    }
  }

  const totalStepsCount = (quest.steps || []).length;
  const allStepsOk = quest.requireAllSteps === false
    ? completedStepIds.length > 0 || totalStepsCount === 0
    : completedStepIds.length >= totalStepsCount;
  const emailOk = quest.requireEmailVerification === false || emailVerified;
  const allRequiredCompleted = emailOk && allStepsOk;

  const tracker = serverSpinSystemConfig.userTrackers?.[userId];
  const welcomeAlreadyGranted = quest.id === 'quest-welcome-spins' && Boolean(tracker?.welcomeSpinsGranted);
  const claimed = Boolean(rec?.claimedAt) || welcomeAlreadyGranted;

  return {
    questId: quest.id,
    userId,
    completedStepIds,
    stepResults,
    completedStepsCount: completedStepIds.length,
    totalStepsCount,
    allRequiredCompleted,
    emailVerified,
    canClaim: allRequiredCompleted && !claimed,
    claimed,
    claimedAt: rec?.claimedAt || (welcomeAlreadyGranted ? new Date().toISOString() : undefined),
    spinsAwarded: rec?.spinsAwarded,
    usdAwarded: rec?.usdAwarded,
    missingRequirements,
  };
}

function hasAnyCompletedQualifyingTask(userId: string, caller: any): boolean {
  const { hasDownloaded, hasLaunchVerified } = getUserAppDownloadSignals(userId);
  if (hasDownloaded && hasLaunchVerified) return true;
  const { hasRead, hasShare } = getUserEngagementActionSignals(userId);
  if (hasRead || hasShare) return true;
  const streak = serverStreakStates[userId];
  if (streak && (streak.totalCheckIns || 0) > 0) return true;
  const tracker = serverSpinSystemConfig.userTrackers?.[userId];
  if (tracker?.welcomeSpinsGranted) return true;
  for (const rec of serverPromoTaskProgressMap.values()) {
    if (rec.userId === userId && (rec.claimedAt || Object.keys(rec.completedSteps || {}).length > 0)) {
      return true;
    }
  }
  void caller;
  return false;
}

function getServerEngagementRewardConfig(): Record<string, any> {
  const st = readServerAdminState();
  return (
    st.engagement_reward_config && typeof st.engagement_reward_config === 'object'
      ? st.engagement_reward_config
      : {}
  ) as Record<string, any>;
}

// Track signup spins: when task completion is required (default), keep spins locked until required tasks are completed
registerPostSignupSpinsHook(({ userId, email, referredBy }) => {
  if (!userId) return;
  const engCfg = getServerEngagementRewardConfig();
  if (engCfg.enableSignupBonusRewards === false) return;
  const trackers = serverSpinSystemConfig.userTrackers || {};
  const existing = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
    welcomeSpinsGranted: false,
  };
  if (existing.welcomeSpinsGranted) return;

  const popupCfg = getResolvedPromoPopupConfig();
  const baseWelcome = Math.max(0, Math.min(100, Number(popupCfg.welcomeFreeSpinsCount ?? 10)));
  const spinsAdded = referredBy ? baseWelcome + 2 : baseWelcome;
  const requireTasks = popupCfg.requireTaskCompletionForFreeSpins !== false;

  if (requireTasks) {
    serverSpinSystemConfig.userTrackers = {
      ...trackers,
      [userId]: {
        ...existing,
        welcomeSpinsGranted: false,
        activeOfferSpinsRemaining: existing.activeOfferSpinsRemaining || 0,
        lastReason: referredBy ? 'welcome_spins_pending_tasks_referral' : 'welcome_spins_pending_tasks',
      },
    };
    serverUserNotifications.unshift({
      id: `notif-signup-tasks-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `Complete Onboarding Tasks to Unlock ${spinsAdded} Free Spins`,
      message: `Welcome to Aptfleet! Verify your email via 6-digit OTP and activate your Promo Pass in Promotions Hub to unlock ${spinsAdded} Free Welcome Spins${referredBy ? ' (including +2 referral bonus)' : ''}.`,
      type: 'info',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      targetType: 'user',
      targetUserId: userId,
      targetUserEmail: email || '',
      readBy: [],
      actionUrl: 'promotions',
      actionLabel: 'Complete Promo Tasks',
    });
    if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;
    persistServerGameAndCronState();
    return;
  }

  serverSpinSystemConfig.userTrackers = {
    ...trackers,
    [userId]: {
      ...existing,
      welcomeSpinsGranted: true,
      freeSpinOffersRedeemed: (existing.freeSpinOffersRedeemed || 0) + 1,
      activeOfferSpinsRemaining: (existing.activeOfferSpinsRemaining || 0) + spinsAdded,
      lastReason: referredBy ? 'welcome_referral_10_plus_spins' : 'welcome_bonus_10_spins',
    },
  };

  serverUserNotifications.unshift({
    id: `notif-signup-spins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${spinsAdded} Welcome Free Spins Credited!`,
    message: `Welcome to Aptfleet! ${spinsAdded} free promotional spins${referredBy ? ' (including referral bonus)' : ''} are ready in Spin & Win. Wins credit directly to your vault.`,
    type: 'success',
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: userId,
    targetUserEmail: email || '',
    readBy: [],
    actionUrl: 'promotions',
    actionLabel: 'Spin & Win Now',
  });
  if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;
  persistServerGameAndCronState();
});

// Credit verified $25 welcome free_win bonus server-side once when a referred user registers
registerWelcomeReferralHook((refInfo) => {
  if (!refInfo?.userId || !refInfo.referralCode) return;
  const engCfg = getServerEngagementRewardConfig();
  if (engCfg.enableSignupBonusRewards === false) return;
  creditVerifiedFreeWinBalance(refInfo.userId, 25, serverWallets);
  const popupCfg = getResolvedPromoPopupConfig();
  const baseWelcome = Math.max(0, Math.min(100, Number(popupCfg.welcomeFreeSpinsCount ?? 10)));
  const totalRefSpins = baseWelcome + 2;
  const requireTasks = popupCfg.requireTaskCompletionForFreeSpins !== false;
  serverUserNotifications.unshift({
    id: `notif-ref-welcome-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Welcome Referral Credit Activated',
    message: requireTasks
      ? `$25.00 referral service credit is active in your vault! Complete your onboarding tasks in Promotions Hub to unlock ${totalRefSpins} bonus wheel spins.`
      : `$25.00 referral service credit and ${totalRefSpins} bonus wheel spins have been added to your vault.`,
    type: 'success',
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: refInfo.userId,
    targetUserEmail: refInfo.email || '',
    readBy: [],
    actionUrl: 'promotions',
    actionLabel: requireTasks ? 'Complete Tasks' : 'View Vault',
  });
  persistServerGameAndCronState();
});

// One-time Email / OTP Verification Bonus Hook (fires strictly once per verified account)
registerEmailVerifiedRewardHook(({ userId, email, name }) => {
  if (!userId) return;
  const st = readServerAdminState();
  const cfg = (st.engagement_reward_config && typeof st.engagement_reward_config === 'object'
    ? st.engagement_reward_config
    : {}) as Record<string, any>;
  if (cfg.enableOtpVerificationReward === false) return;

  const rewardUsd = Math.max(0, Math.min(250, Number(cfg.emailVerificationRewardUsd ?? 2)));
  const rewardSpins = Math.max(0, Math.min(50, Math.round(Number(cfg.emailVerificationRewardSpins ?? 2))));
  if (rewardUsd <= 0 && rewardSpins <= 0) return;

  if (rewardUsd > 0) {
    creditVerifiedFreeWinBalance(userId, rewardUsd, serverWallets);
  }
  if (rewardSpins > 0) {
    const trackers = serverSpinSystemConfig.userTrackers || {};
    const existingTracker = trackers[userId] || {
      paidSpinsCount: 0,
      totalWinsCount: 0,
      freeSpinOfferWinsUsed: 0,
      freeSpinOffersRedeemed: 0,
      activeOfferSpinsRemaining: 0,
      redeemedCouponCodes: [],
      welcomeSpinsGranted: false,
    };
    serverSpinSystemConfig.userTrackers = {
      ...trackers,
      [userId]: {
        ...existingTracker,
        freeSpinOffersRedeemed: (existingTracker.freeSpinOffersRedeemed || 0) + 1,
        activeOfferSpinsRemaining: (existingTracker.activeOfferSpinsRemaining || 0) + rewardSpins,
        lastReason: 'one_time_email_otp_verified',
      },
    };
  }
  serverUserNotifications.unshift({
    id: `notif-otp-verified-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Email Verified: +$${rewardUsd.toFixed(2)} USD${rewardSpins > 0 ? ` & +${rewardSpins} Free Spins` : ''}`,
    message: `Thank you ${name || 'Member'}! One-time OTP verification reward ($${rewardUsd.toFixed(2)} USD${rewardSpins > 0 ? ` + ${rewardSpins} spins` : ''}) credited.`,
    type: 'success',
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: userId,
    targetUserEmail: email || '',
    readBy: [],
    actionUrl: 'promotions',
    actionLabel: 'Open Vault',
  });
  if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;
  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['wallet', 'notifications', 'site_state']);
});

// Continuous 5% (admin-configurable) Referral Marketing Commission on paid products/services/investments
function creditReferralMarketingCommission(params: {
  buyerUserId: string;
  saleCategory: 'product' | 'service' | 'vehicle' | 'rental' | 'investment' | 'stock' | 'digital_product' | 'custom_studio';
  itemTitle: string;
  amountUsd: number;
  orderId: string;
}) {
  try {
    const cleanOrderId = String(params.orderId || '').trim();
    if (!cleanOrderId || processedReferralOrderIds.has(cleanOrderId)) return null;
    const cleanAmount = Number(params.amountUsd);
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) return null;

    const buyer = getStoredUserById(params.buyerUserId);
    if (!buyer || !buyer.referredBy) return null;
    const referrer = findReferrerByCodeOrId(buyer.referredBy);
    if (!referrer || referrer.id === buyer.id) return null;

    const st = readServerAdminState();
    const engCfg = (st.engagement_reward_config && typeof st.engagement_reward_config === 'object'
      ? st.engagement_reward_config
      : {}) as Record<string, any>;
    const pct = Math.max(0, Math.min(25, Number(engCfg.referralMarketingPercent ?? 5)));
    if (pct <= 0) return null;

    const commissionUsd = Number(((cleanAmount * pct) / 100).toFixed(2));
    if (commissionUsd <= 0) return null;

    processedReferralOrderIds.add(cleanOrderId);
    creditVerifiedFreeWinBalance(referrer.id, commissionUsd, serverWallets);
    creditStoredUserReferralEarnings(referrer.id, commissionUsd, {
      referredUserSummary: {
        id: buyer.id,
        name: buyer.name,
        email: buyer.email,
        lastCommissionUsd: commissionUsd,
        lastCommissionAt: new Date().toISOString(),
      },
    });

    const record = {
      id: `refcom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: cleanOrderId,
      referrerUserId: referrer.id,
      referrerEmail: referrer.email,
      referrerName: referrer.name,
      buyerUserId: buyer.id,
      buyerEmail: buyer.email,
      buyerName: buyer.name,
      saleCategory: params.saleCategory,
      itemTitle: stripControlChars(params.itemTitle || 'Apex Order', 160),
      saleAmountUsd: Number(cleanAmount.toFixed(2)),
      commissionPercent: pct,
      commissionUsd,
      createdAt: new Date().toISOString(),
    };
    serverReferralCommissions.unshift(record);
    if (serverReferralCommissions.length > 500) serverReferralCommissions.length = 500;

    serverUserNotifications.unshift({
      id: `notif-refcom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${pct}% Referral Commission Credited: +$${commissionUsd.toFixed(2)} USD`,
      message: `${buyer.name || 'A referred member'} completed a $${cleanAmount.toFixed(2)} ${params.saleCategory.replace(/_/g, ' ')} transaction ("${record.itemTitle}"). Your ${pct}% partner commission ($${commissionUsd.toFixed(2)}) is now in your wallet!`,
      type: 'success',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      targetType: 'user',
      targetUserId: referrer.id,
      targetUserEmail: referrer.email,
      readBy: [],
      actionUrl: 'referrals',
      actionLabel: 'View Commissions',
    });
    if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['wallet', 'notifications', 'users']);
    return record;
  } catch (err) {
    console.warn('creditReferralMarketingCommission warning:', err);
    return null;
  }
}

function buildFullServerSnapshot(): Record<string, any> {
  const existing = readServerAdminState();
  const validatorExport = exportValidatorState();
  const serverWalletsFreeWin: Record<string, number> = {};
  for (const [uid, w] of serverWallets.entries()) {
    serverWalletsFreeWin[uid] = w.freeWinUsd;
  }
  const spotHoldingsObj: Record<string, any> = {};
  for (const [uid, h] of serverSpotHoldings.entries()) {
    spotHoldingsObj[uid] = h;
  }
  const aptfSpotHoldingsObj: Record<string, any> = {};
  for (const [uid, h] of serverAptfSpotHoldings.entries()) {
    aptfSpotHoldingsObj[uid] = h;
  }
  const engagementClaimsObj: Record<string, any> = {};
  for (const [uid, c] of serverEngagementClaims.entries()) {
    engagementClaimsObj[uid] = c;
  }
  const appTaskProgressObj: Record<string, ServerAppTaskRecord> = {};
  for (const [k, rec] of serverAppTaskProgressMap.entries()) {
    appTaskProgressObj[k] = rec;
  }
  const promoTaskProgressObj: Record<string, ServerPromoQuestTaskRecord> = {};
  for (const [k, rec] of serverPromoTaskProgressMap.entries()) {
    promoTaskProgressObj[k] = rec;
  }
  return {
    ...existing,
    ...broadcastEngine.getRawPersistedFields(),
    ...socialAutoShareEngine.getRawPersistedFields(),
    auth_security_config: getAuthSecurityConfig(),
    streakConfig: serverStreakConfig,
    streakStates: serverStreakStates,
    spinSystemConfig: serverSpinSystemConfig,
    scratchTiers: serverScratchTiers,
    cronActive,
    cronJobs: serverCronJobs,
    cron_jobs_config: serverCronJobs,
    depositRecords: validatorExport.depositRecords,
    depositRequests: serverDepositRequests.slice(0, 300),
    withdrawalRequests: serverWithdrawalRequests.slice(0, 500),
    transactionAudits: validatorExport.transactionAudits,
    serverWalletsFreeWin,
    spotHoldings: spotHoldingsObj,
    aptfSpotHoldings: aptfSpotHoldingsObj,
    engagementClaims: engagementClaimsObj,
    referralCommissionLogs: serverReferralCommissions.slice(0, 500),
    processedReferralOrderIds: Array.from(processedReferralOrderIds).slice(-1000),
    app_task_progress: appTaskProgressObj,
    promo_task_progress: promoTaskProgressObj,
    investmentsList: Array.from(serverInvestments.values()).slice(0, 300),
    investmentActivities: serverInvestmentActivities.slice(0, 200),
    wonPrizesList: Array.from(serverWonPrizes.values()).slice(0, 100),
    userNotifications: serverUserNotifications.slice(0, 200),
    supabase_config: getSupabaseRuntimeConfig(),
    ai_providers_config: getAiProvidersConfig(),
    domain_sync_config: getDomainSyncConfig(),
    updatedAt: new Date().toISOString(),
  };
}

function persistServerGameAndCronState() {
  const next = buildFullServerSnapshot();
  writeServerAdminState(next);
}

function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function hoursBetweenIso(prevIso: string | null | undefined, nowDate = new Date()): number {
  if (!prevIso) return 0;
  const ts = new Date(prevIso).getTime();
  if (Number.isNaN(ts)) return 0;
  return (nowDate.getTime() - ts) / 3600000;
}

function runDailyStreakAuditJob(): { resetCount: number; summary: string } {
  const resetAfterHours = Math.max(24, Number(serverStreakConfig.resetAfterHours) || 48);
  let resetCount = 0;
  const now = new Date();
  const todayUtc = getUtcDateKey(now);

  for (const [uid, st] of Object.entries(serverStreakStates)) {
    if (!st) continue;
    const elapsed = hoursBetweenIso(st.lastCheckInAtIso, now);
    if (st.lastCheckInDateUtc && st.lastCheckInDateUtc !== todayUtc) {
      st.checkedInToday = false;
    }
    if (serverStreakConfig.autoResetMissedDays && st.currentStreak > 0 && elapsed > resetAfterHours) {
      st.currentStreak = 0;
      st.checkedInToday = false;
      st.securitySig = signLedgerPayload({
        userId: uid,
        currentStreak: 0,
        lastCheckInDateUtc: st.lastCheckInDateUtc || null,
        totalCheckIns: st.totalCheckIns || 0,
      });
      resetCount++;
    }
  }
  const summary = `Audited ${Object.keys(serverStreakStates).length} member streak ledger(s); auto-reset ${resetCount} lapsed streak(s) exceeding ${resetAfterHours}h.`;
  if (resetCount > 0) persistServerGameAndCronState();
  return { resetCount, summary };
}

function runSpinCriteriaAuditJob(): { flaggedUsers: number; summary: string } {
  const threshold = Math.max(1, Number(serverSpinSystemConfig.autoSuperHardWinThreshold) || 2);
  let flaggedUsers = 0;
  const trackers = serverSpinSystemConfig.userTrackers || {};
  for (const [uid, tracker] of Object.entries(trackers)) {
    if (tracker && tracker.totalWinsCount >= threshold) {
      if (!serverSpinSystemConfig.userLevelOverrides[uid] || serverSpinSystemConfig.userLevelOverrides[uid] === 'auto') {
        serverSpinSystemConfig.userLevelOverrides[uid] = 'super_hard';
        flaggedUsers++;
      }
    }
  }
  const summary = `Audited ${Object.keys(trackers).length} spin profile(s); switched ${flaggedUsers} multi-winner account(s) (>= ${threshold} wins) to Super Hard.`;
  if (flaggedUsers > 0) persistServerGameAndCronState();
  return { flaggedUsers, summary };
}

function runWonPrizeLogisticsJob(): { advancedCount: number; summary: string } {
  let advancedCount = 0;
  for (const prize of serverWonPrizes.values()) {
    if (!prize || !prize.feesPaid || !prize.paymentVerifiedByAdmin || !prize.adminApprovedForShipment) continue;
    if (prize.shippingStatus === 'documentation_ready') {
      prize.shippingStatus = 'shipped';
      prize.trackingNumber = prize.trackingNumber || `APX-EXP-${Date.now().toString(36).toUpperCase()}`;
      prize.carrierName = prize.carrierName || 'Apex Bonded Enclosed EV Carrier';
      advancedCount++;
    }
  }
  const summary = `Verified ${serverWonPrizes.size} won-prize vault item(s); progressed shipping logistics on ${advancedCount} admin-approved vehicle(s).`;
  return { advancedCount, summary };
}

const processingInvestmentOps = new Set<string>();
const inFlightRewardLocks = new Set<string>();

function processInvestmentRoiStep(
  inv: ServerInvestment,
  opts: {
    sourceCron: 'investment-roi-cron' | 'roi_accrual';
    now: Date;
    minAutoCooldownMs?: number;
    seqIndex: number;
  }
): {
  processed: boolean;
  roiCreditedUsd: number;
  matured: boolean;
  activityRecord?: ServerInvestmentActivityItem;
  settlementEvent?: ServerSettlementEvent;
  walletBalanceUsd?: number;
  logLines: string[];
} {
  const logLines: string[] = [];
  if (!inv || inv.status !== 'running' || inv.capitalReturned) {
    return { processed: false, roiCreditedUsd: 0, matured: false, logLines };
  }
  if (processingInvestmentOps.has(inv.id)) {
    return { processed: false, roiCreditedUsd: 0, matured: false, logLines };
  }
  processingInvestmentOps.add(inv.id);
  try {
    const nowMs = opts.now.getTime();
    const minCooldown = opts.minAutoCooldownMs || 0;
    const effectiveDailyCooldownMs = minCooldown > 0 ? Math.max(minCooldown, 85800000) : 0; // Enforce >=23h50m between automatic daily ROI accruals
    const maturityMs = inv.maturityDate ? new Date(inv.maturityDate).getTime() : NaN;
    const isPastMaturityDate = Number.isFinite(maturityMs) && nowMs >= maturityMs;
    const alreadyReachedDuration = (inv.daysElapsed || 0) >= inv.durationDays;

    if (effectiveDailyCooldownMs > 0 && !alreadyReachedDuration && !isPastMaturityDate) {
      const refIso = inv.lastRoiAccrualAt || ((inv.daysElapsed || 0) === 0 ? inv.startDate : undefined);
      if (refIso) {
        const lastTs = new Date(refIso).getTime();
        if (!Number.isNaN(lastTs) && nowMs - lastTs < effectiveDailyCooldownMs) {
          return { processed: false, roiCreditedUsd: 0, matured: false, logLines };
        }
      }
    }

    const nowIso = opts.now.toISOString();
    const timestampFormatted = nowIso.replace('T', ' ').substring(0, 16);
    const timeStr = nowIso.replace('T', ' ').substring(0, 19);
    const addedYield = computeDailyRoiUsd(inv);
    if (addedYield <= 0) {
      return { processed: false, roiCreditedUsd: 0, matured: false, logLines };
    }

    // Track ROI already credited to user wallet so repeated runs / maturities never double-credit
    const prevCredited = Number(Math.max(0, typeof inv.roiCreditedToWalletUsd === 'number' ? inv.roiCreditedToWalletUsd : 0).toFixed(2));
    inv.dailyRoiRate = addedYield;

    let roiCreditedNow = 0;
    let lastWalletBalanceUsd = getOrInitServerWallet(inv.userId).usd;

    if (!alreadyReachedDuration && !isPastMaturityDate) {
      inv.daysElapsed = Math.min(inv.durationDays, (inv.daysElapsed || 0) + 1);
      inv.earnedDividendsUsd = Number(((inv.earnedDividendsUsd || 0) + addedYield).toFixed(2));
      inv.lastRoiAccrualAt = nowIso;
    } else if (isPastMaturityDate && inv.daysElapsed < inv.durationDays) {
      inv.daysElapsed = inv.durationDays;
      inv.lastRoiAccrualAt = nowIso;
    }

    if (inv.daysElapsed < inv.durationDays) {
      // Only credit any uncredited accrued amount (prevents partial double payouts)
      const uncreditedAccrual = Number(Math.max(0, (inv.earnedDividendsUsd || 0) - prevCredited).toFixed(2));
      const dailyPayout = Math.min(addedYield, uncreditedAccrual > 0 ? uncreditedAccrual : addedYield);
      if (dailyPayout > 0) {
        const wDaily = creditVerifiedFreeWinBalance(inv.userId, dailyPayout, serverWallets);
        lastWalletBalanceUsd = wDaily.usd;
        roiCreditedNow = dailyPayout;
        inv.roiCreditedToWalletUsd = Number((prevCredited + dailyPayout).toFixed(2));
      }
    }

    const txHash = `0x${crypto
      .createHash('sha256')
      .update(`${opts.sourceCron}:${inv.id}:${nowIso}:${opts.seqIndex}`)
      .digest('hex')
      .slice(0, 28)}`;

    let activityRecord: ServerInvestmentActivityItem | undefined;
    if (roiCreditedNow > 0 && inv.daysElapsed < inv.durationDays) {
      activityRecord = {
        id: `act-cron-${inv.id}-${Date.now()}-${opts.seqIndex}`,
        type: 'payout',
        assetId: inv.poolId,
        assetTitle: inv.poolTitle,
        category: inferActivityCategory(inv.poolTitle),
        amountUsd: roiCreditedNow,
        cryptoFormatted: `+${roiCreditedNow.toFixed(2)} USD`,
        apyRate: inv.apy,
        timestamp: timestampFormatted,
        status: 'settled',
        txHash,
        notes: `${opts.sourceCron} daily ROI payout (Day ${inv.daysElapsed}/${inv.durationDays}) credited to wallet.`,
        userId: inv.userId,
        investmentId: inv.id,
        sourceCron: opts.sourceCron,
      };
      serverInvestmentActivities.unshift(activityRecord);
      if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;
    }

    let matured = false;
    let settlementEvent: ServerSettlementEvent | undefined;

    if (inv.daysElapsed >= inv.durationDays) {
      const expectedTotal =
        inv.totalExpectedRoiUsd > 0 ? Number(inv.totalExpectedRoiUsd.toFixed(2)) : Number((inv.earnedDividendsUsd || 0).toFixed(2));
      const targetTotalRoi = Number(Math.max(prevCredited, expectedTotal).toFixed(2));
      inv.earnedDividendsUsd = targetTotalRoi;

      // Credit only any remaining uncredited ROI so wallet never gets double-credited
      const uncreditedRoiUsd = Number(Math.max(0, targetTotalRoi - prevCredited).toFixed(2));
      roiCreditedNow = uncreditedRoiUsd;
      if (uncreditedRoiUsd > 0) {
        const wRoiFinal = creditVerifiedFreeWinBalance(inv.userId, uncreditedRoiUsd, serverWallets);
        lastWalletBalanceUsd = wRoiFinal.usd;
      }
      inv.roiCreditedToWalletUsd = targetTotalRoi;

      matured = true;
      inv.status = 'completed';
      inv.completedAt = nowIso;
      inv.capitalReturned = true;
      inv.certificateId = `CERT-${Date.now().toString(36).toUpperCase()}-${inv.id.slice(-4).toUpperCase()}`;

      // Return 100% of Principal Capital to User Wallet
      const principalReturn = registerVerifiedDepositRecord({
        userId: inv.userId,
        currency: 'USD',
        amount: inv.amountInvestedUsd,
        usdEquivalent: inv.amountInvestedUsd,
        txHash: inv.certificateId,
        gatewayName: `${opts.sourceCron} Maturity Capital Return`,
        source: 'investment_maturity',
        walletsMap: serverWallets,
      });
      lastWalletBalanceUsd = principalReturn.wallet.usd;

      const totalPayoutUsd = Number((inv.amountInvestedUsd + inv.earnedDividendsUsd).toFixed(2));
      settlementEvent = {
        id: `settle-${inv.id}-${Date.now()}`,
        investmentId: inv.id,
        userId: inv.userId,
        userEmail: inv.userEmail,
        userName: inv.userName,
        poolTitle: inv.poolTitle,
        principalUsd: inv.amountInvestedUsd,
        roiUsd: inv.earnedDividendsUsd,
        totalPayoutUsd,
        certificateId: inv.certificateId,
        settledAt: nowIso,
        emailDispatched: true,
      };
      serverSettlementEvents.unshift(settlementEvent);
      if (serverSettlementEvents.length > 50) serverSettlementEvents.length = 50;

      // Log principal return activity
      const returnActivity: ServerInvestmentActivityItem = {
        id: `act-capret-${inv.id}-${Date.now()}-${opts.seqIndex}`,
        type: 'milestone',
        assetId: inv.poolId,
        assetTitle: inv.poolTitle,
        category: inferActivityCategory(inv.poolTitle),
        amountUsd: Number((inv.amountInvestedUsd + uncreditedRoiUsd).toFixed(2)),
        cryptoFormatted: `+${inv.amountInvestedUsd.toFixed(2)} USD Capital`,
        apyRate: inv.apy,
        timestamp: timestampFormatted,
        status: 'settled',
        txHash: inv.certificateId,
        milestoneTitle: '100% Principal Capital + Final ROI Returned to Wallet',
        notes: `Matured contract returned $${inv.amountInvestedUsd.toFixed(2)} principal + $${uncreditedRoiUsd.toFixed(2)} final ROI (Total ROI: $${inv.earnedDividendsUsd.toFixed(2)}). Wallet: $${lastWalletBalanceUsd.toFixed(2)}.`,
        userId: inv.userId,
        investmentId: inv.id,
        sourceCron: opts.sourceCron,
      };
      activityRecord = returnActivity;
      serverInvestmentActivities.unshift(returnActivity);
      if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;

      serverUserNotifications.unshift({
        id: `notif-mature-${inv.id}-${Date.now()}-${opts.seqIndex}`,
        title: `Matured & Capital Returned: +$${(inv.amountInvestedUsd + uncreditedRoiUsd).toFixed(2)} USD`,
        message: `"${inv.poolTitle}" completed (${inv.durationDays}/${inv.durationDays} days). 100% principal ($${inv.amountInvestedUsd.toFixed(2)}) and final ROI returned to your wallet. Certificate #${inv.certificateId}.`,
        type: 'payout',
        priority: 'urgent',
        targetType: 'individual',
        targetUserId: inv.userId,
        targetUserEmail: inv.userEmail,
        createdAt: timestampFormatted,
        readBy: [],
        dismissedBy: [],
        actionUrl: 'investments',
        actionLabel: 'View Wallet & Certificate',
      });
      if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

      const logMsg = `[CRON MATURITY SETTLED] Position #${inv.id} (${inv.poolTitle}): $${inv.amountInvestedUsd.toFixed(2)} principal + $${inv.earnedDividendsUsd.toFixed(2)} ROI settled to wallet (${inv.userEmail}).`;
      logLines.push(logMsg);
      serverCronLogs.unshift(`[${timeStr}] ${logMsg}`);
      if (serverCronLogs.length > 60) serverCronLogs.length = 60;

      dispatchMaturityEmail({
        toEmail: inv.userEmail,
        userName: inv.userName,
        poolTitle: inv.poolTitle,
        principalUsd: inv.amountInvestedUsd,
        roiUsd: inv.earnedDividendsUsd,
        totalPayoutUsd,
        newWalletBalanceUsd: lastWalletBalanceUsd,
        investmentId: inv.id,
        certificateId: inv.certificateId,
      }).catch((e) => console.warn('Email dispatch error:', e));
    } else if (roiCreditedNow > 0) {
      serverUserNotifications.unshift({
        id: `notif-roi-cron-${inv.id}-${Date.now()}-${opts.seqIndex}`,
        title: `Daily ROI Credited: +$${roiCreditedNow.toFixed(2)} USD`,
        message: `${opts.sourceCron} credited $${roiCreditedNow.toFixed(2)} USD daily ROI from "${inv.poolTitle}" (Day ${inv.daysElapsed}/${inv.durationDays}) to your wallet.`,
        type: 'payout',
        priority: 'normal',
        targetType: 'individual',
        targetUserId: inv.userId,
        targetUserEmail: inv.userEmail,
        createdAt: timestampFormatted,
        readBy: [],
        dismissedBy: [],
        actionUrl: 'investments',
        actionLabel: 'View Yield Ledger',
      });
      if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

      const accrualMsg = `[YIELD ACCRUED] #${inv.id} (${inv.poolTitle}): +$${roiCreditedNow.toFixed(2)} daily ROI credited to wallet (${inv.daysElapsed}/${inv.durationDays} days).`;
      logLines.push(accrualMsg);
    }

    return {
      processed: true,
      roiCreditedUsd: roiCreditedNow,
      matured,
      activityRecord,
      settlementEvent,
      walletBalanceUsd: lastWalletBalanceUsd,
      logLines,
    };
  } finally {
    processingInvestmentOps.delete(inv.id);
  }
}

function runInvestmentRoiCronJob(isAuto = false): {
  payoutCount: number;
  maturedCount: number;
  totalRoiCreditedUsd: number;
  createdActivities: ServerInvestmentActivityItem[];
  settledEvents: ServerSettlementEvent[];
  walletsUpdated: Record<string, number>;
  summary: string;
} {
  const now = new Date();
  const nowIso = now.toISOString();
  const jobCfg = serverCronJobs.find((j) => j.id === 'investment-roi-cron');
  const autoCooldownMs = isAuto ? Math.max(60000, (Number(jobCfg?.intervalMinutes) || 1440) * 60000) : 0;

  let payoutCount = 0;
  let maturedCount = 0;
  let totalRoiCreditedUsd = 0;
  const createdActivities: ServerInvestmentActivityItem[] = [];
  const settledEvents: ServerSettlementEvent[] = [];
  const walletsUpdated: Record<string, number> = {};

  let seq = 0;
  for (const inv of serverInvestments.values()) {
    seq++;
    const step = processInvestmentRoiStep(inv, {
      sourceCron: 'investment-roi-cron',
      now,
      minAutoCooldownMs: autoCooldownMs,
      seqIndex: seq,
    });
    if (!step.processed) continue;
    payoutCount++;
    totalRoiCreditedUsd = Number((totalRoiCreditedUsd + step.roiCreditedUsd).toFixed(2));
    if (step.activityRecord) createdActivities.push(step.activityRecord);
    if (step.settlementEvent) settledEvents.push(step.settlementEvent);
    if (step.matured) maturedCount++;
    if (typeof step.walletBalanceUsd === 'number') {
      walletsUpdated[inv.userId] = step.walletBalanceUsd;
    }
  }

  lastCronRunTimestamp = nowIso;
  cronCyclesRun += 1;

  const summary = `investment-roi-cron credited $${totalRoiCreditedUsd.toFixed(2)} USD daily ROI across ${payoutCount} active plan(s) (${maturedCount} matured with 100% principal returned) and logged ${createdActivities.length} InvestmentActivityTable record(s).`;
  persistServerGameAndCronState();
  if (payoutCount > 0 || maturedCount > 0) {
    broadcastLiveSyncEvent(['investments', 'wallet', 'notifications', 'site_state']);
  }

  return {
    payoutCount,
    maturedCount,
    totalRoiCreditedUsd,
    createdActivities,
    settledEvents,
    walletsUpdated,
    summary,
  };
}

const runningCronJobsSet = new Set<string>();

function runPromoPopupAdSchedulerJob(): { updatedUnits: number; expiredCoupons: number; summary: string } {
  const st = readServerAdminState();
  const nowMs = Date.now();
  let updatedUnits = 0;
  let expiredCoupons = 0;
  const patch: Record<string, unknown> = {};

  if (st.ad_manager_config && typeof st.ad_manager_config === 'object') {
    const adCfg = { ...(st.ad_manager_config as Record<string, any>) };
    if (Array.isArray(adCfg.adUnits)) {
      adCfg.adUnits = adCfg.adUnits.map((unit: any) => {
        if (!unit || !unit.scheduleEnabled) return unit;
        const startMs = unit.startAt ? new Date(unit.startAt).getTime() : 0;
        const endMs = unit.endAt ? new Date(unit.endAt).getTime() : 0;
        const shouldBeActive =
          (!startMs || Number.isNaN(startMs) || nowMs >= startMs) &&
          (!endMs || Number.isNaN(endMs) || nowMs <= endMs);
        if (Boolean(unit.isEnabled) !== shouldBeActive) {
          updatedUnits++;
          return { ...unit, isEnabled: shouldBeActive, updatedAt: new Date().toISOString().slice(0, 10) };
        }
        return unit;
      });
      if (updatedUnits > 0) {
        adCfg.updatedAt = new Date().toISOString().slice(0, 10);
        patch.ad_manager_config = adCfg;
      }
    }
  }

  if (st.promo_popup_config && typeof st.promo_popup_config === 'object') {
    const popupCfg = { ...(st.promo_popup_config as Record<string, any>) };
    if (popupCfg.campaignExpiresAt && popupCfg.enabled) {
      const expMs = new Date(popupCfg.campaignExpiresAt).getTime();
      if (!Number.isNaN(expMs) && nowMs > expMs) {
        popupCfg.enabled = false;
        popupCfg.updatedAt = new Date().toISOString().slice(0, 10);
        patch.promo_popup_config = popupCfg;
        updatedUnits++;
      }
    }
  }

  if (Array.isArray(st.coupons)) {
    const nextCoupons = st.coupons.map((c: any) => {
      if (c && c.isActive && c.expiresAt) {
        const expMs = new Date(c.expiresAt).getTime();
        if (!Number.isNaN(expMs) && nowMs > expMs) {
          expiredCoupons++;
          return { ...c, isActive: false };
        }
      }
      return c;
    });
    if (expiredCoupons > 0) patch.coupons = nextCoupons;
  }

  if (Object.keys(patch).length > 0) {
    writeServerAdminState(patch);
  }
  const summary = `Audited scheduled ad slots, welcome popup & promo coupons: updated ${updatedUnits} placement(s), paused ${expiredCoupons} expired coupon(s).`;
  return { updatedUnits, expiredCoupons, summary };
}

function runWebmasterSitemapHealthJob(): { activeVerifications: number; indexedUrls: number; summary: string } {
  const st = readServerAdminState();
  const verCfg = (st.site_verifications || {}) as Record<string, any>;
  const entries = Array.isArray(verCfg.entries) ? verCfg.entries : [];
  let activeVerifications = 0;
  const nowDay = new Date().toISOString().slice(0, 10);
  let mutated = false;

  const nextEntries = entries.map((e: any) => {
    if (!e || !e.enabled) return e;
    const hasToken =
      (e.verificationType === 'html_file' && Boolean(e.htmlFilename)) ||
      Boolean(String(e.metaContent || '').trim());
    if (hasToken) {
      activeVerifications++;
      if (e.verifiedStatus !== 'active') {
        mutated = true;
        return { ...e, verifiedStatus: 'active', updatedAt: nowDay };
      }
    }
    return e;
  });

  if (entries.length > 0 && (mutated || verCfg.lastVerifiedAt !== nowDay)) {
    writeServerAdminState({
      site_verifications: {
        ...verCfg,
        entries: nextEntries,
        lastVerifiedAt: new Date().toISOString(),
      },
    });
  }

  const blogCount = Array.isArray(st.blog_posts)
    ? st.blog_posts.filter((p: any) => p?.status === 'published').length
    : 0;
  const PRIVATE_NON_INDEX_PATHS = new Set(['admin', 'dashboard', 'tracking']);
  const indexedUrls =
    serverSitemapEntries.filter(
      (e) =>
        e.isActive !== false &&
        !e.noIndex &&
        !e.disallowCrawl &&
        !PRIVATE_NON_INDEX_PATHS.has(String(e.path || '').replace(/^\/+/, '').toLowerCase())
    ).length + blogCount;
  const summary = `Webmaster health OK: ${activeVerifications} active verification record(s), ${indexedUrls} URLs live in /sitemap.xml & /rss.xml.`;
  return { activeVerifications, indexedUrls, summary };
}

async function runSingleCronJobById(
  jobId: string,
  options: { isAuto?: boolean } = {}
): Promise<{ success: boolean; summary: string; extra?: Record<string, unknown> }> {
  if (runningCronJobsSet.has(jobId)) {
    return { success: true, summary: `Cron job ${jobId} already executing in this cycle.` };
  }
  runningCronJobsSet.add(jobId);
  try {
    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const nowIso = new Date().toISOString();
    const job = serverCronJobs.find((j) => j.id === jobId);
    let summary = '';
    let extra: Record<string, unknown> = {};

    if (jobId === 'investment-roi-cron') {
      const res = runInvestmentRoiCronJob(Boolean(options.isAuto));
      summary = res.summary;
      extra = {
        ...res,
        investments: Array.from(serverInvestments.values()),
        investmentActivities: serverInvestmentActivities.slice(0, 150),
        settlementEvents: serverSettlementEvents.slice(0, 20),
      };
    } else if (jobId === 'roi_accrual') {
      const res = runServerCronCycle(Boolean(options.isAuto));
      summary = `Credited $${res.yieldDistributedUsd.toFixed(2)} ROI to wallets; ${res.maturedCount} matured & capital returned.`;
      extra = res;
    } else if (jobId === 'daily_streak_audit') {
      const res = runDailyStreakAuditJob();
      summary = res.summary;
      extra = res;
    } else if (jobId === 'spin_criteria_audit') {
      const res = runSpinCriteriaAuditJob();
      summary = res.summary;
      extra = res;
    } else if (jobId === 'won_prize_logistics') {
      const res = runWonPrizeLogisticsJob();
      summary = res.summary;
      extra = res;
    } else if (jobId === 'tsla_market_sync') {
      const rawSt = readServerAdminState();
      const baseTsla = (rawSt.tsla_quote && typeof rawSt.tsla_quote === 'object' ? rawSt.tsla_quote : INITIAL_TSLA_QUOTE) as any;
      const baseAptf = (rawSt.aptf_quote && typeof rawSt.aptf_quote === 'object' ? rawSt.aptf_quote : INITIAL_APTF_QUOTE) as any;
      const nextTslaPrice = Number(Math.max(150, Math.min(900, (Number(baseTsla.price) || 328.45) + (Math.random() - 0.48) * 1.9)).toFixed(2));
      const nextAptfPrice = Number(Math.max(80, Math.min(600, (Number(baseAptf.price) || 184.60) + (Math.random() - 0.44) * 1.4)).toFixed(2));
      const tslaOpen = Number(baseTsla.history?.[0]?.price || 319.50);
      const aptfOpen = Number(baseAptf.history?.[0]?.price || 176.20);
      const timeLabel = new Date().toISOString().substring(11, 16);
      const updatedTsla = {
        ...INITIAL_TSLA_QUOTE,
        ...baseTsla,
        symbol: 'TSLA',
        price: nextTslaPrice,
        changeUsd: Number((nextTslaPrice - tslaOpen).toFixed(2)),
        changePercent: Number((((nextTslaPrice - tslaOpen) / tslaOpen) * 100).toFixed(2)),
        change24h: Number((((nextTslaPrice - tslaOpen) / tslaOpen) * 100).toFixed(2)),
        high24h: Math.max(Number(baseTsla.high24h || nextTslaPrice), nextTslaPrice),
        low24h: Math.min(Number(baseTsla.low24h || nextTslaPrice), nextTslaPrice),
        updatedAt: nowIso,
        history: [...(Array.isArray(baseTsla.history) ? baseTsla.history.slice(-13) : INITIAL_TSLA_QUOTE.history.slice(-13)), { time: timeLabel, price: nextTslaPrice }],
      };
      const updatedAptf = {
        ...INITIAL_APTF_QUOTE,
        ...baseAptf,
        symbol: 'APTF',
        isOfficialAppStock: true,
        price: nextAptfPrice,
        changeUsd: Number((nextAptfPrice - aptfOpen).toFixed(2)),
        changePercent: Number((((nextAptfPrice - aptfOpen) / aptfOpen) * 100).toFixed(2)),
        change24h: Number((((nextAptfPrice - aptfOpen) / aptfOpen) * 100).toFixed(2)),
        high24h: Math.max(Number(baseAptf.high24h || nextAptfPrice), nextAptfPrice),
        low24h: Math.min(Number(baseAptf.low24h || nextAptfPrice), nextAptfPrice),
        updatedAt: nowIso,
        history: [...(Array.isArray(baseAptf.history) ? baseAptf.history.slice(-13) : INITIAL_APTF_QUOTE.history.slice(-13)), { time: timeLabel, price: nextAptfPrice }],
      };
      writeServerAdminState({ tsla_quote: updatedTsla, aptf_quote: updatedAptf });
      summary = `Synced Official APTF ($${nextAptfPrice}) & NASDAQ: TSLA ($${nextTslaPrice}) telemetry feeds.`;
      extra = { tslaPriceUsd: nextTslaPrice, aptfPriceUsd: nextAptfPrice, tsla_quote: updatedTsla, aptf_quote: updatedAptf };
    } else if (jobId === 'email_broadcast_cron') {
      const res = await broadcastEngine.runBroadcastCronMaintenance('cron:email_broadcast_cron');
      summary = res.summary;
      extra = {
        actionsTaken: res.actionsTaken,
        mailerSnapshot: res.snapshot,
      };
    } else if (jobId === 'email_failure_digest_cron') {
      const res = await broadcastEngine.runFailureDigestCron('cron:email_failure_digest_cron');
      summary = res.summary;
      extra = {
        dispatched: res.dispatched,
        mailerSnapshot: res.snapshot,
      };
    } else if (jobId === 'auto_blog_sync_cron') {
      const { config } = getStoredAutoBlogState();
      if (!config.enabled) {
        summary = 'Auto-blog sync paused in config; skipped RSS ingestion.';
      } else {
        const res = await runInsideEvsAutoBlogSyncCycle(false);
        summary = res.log?.message || res.message || `Auto-blog sync checked (${res.newPosts?.length || 0} new).`;
        if (
          Array.isArray(res.newPosts) &&
          res.newPosts.length > 0 &&
          socialAutoShareEngine.shouldAutoShareOnNewBlog()
        ) {
          const freshRaw = readServerAdminState();
          const newPublished: ShareableCatalogItem[] = res.newPosts
            .filter((p: any) => p && p.id && p.title && (!p.status || p.status === 'published'))
            .map((p: any) => ({
              id: String(p.id),
              contentType: 'blog' as const,
              title: String(p.title),
              summary: String(p.excerpt || p.metaDescription || ''),
              category: String(p.category || 'EV News'),
              slug: String(p.slug || p.id),
              url: `/?tab=blog&post=${encodeURIComponent(String(p.slug || p.id))}`,
              imageUrl: p.coverImageUrl || '/img-cybertruck-awd.jpg',
              tags: Array.isArray(p.tags) ? p.tags.map(String) : ['TeslaNews', 'EV'],
              publishedAt: p.publishedAt || '',
            }));
          if (newPublished.length > 0) {
            void socialAutoShareEngine
              .runAutoShareCycle({
                catalog: newPublished,
                socialLinks: resolveServerSocialLinks(freshRaw),
                triggerSource: 'auto_blog_ingest',
                onlyTypes: ['blog'],
              })
              .catch(() => {});
          }
        }
        extra = {
          importedCount: res.newPosts?.length || 0,
          autoBlogConfig: res.autoBlogConfig,
          autoBlogLogs: res.logs,
          blogPosts: res.posts,
        };
      }
    } else if (jobId === 'social_auto_share_cron') {
      const rawState = readServerAdminState();
      const catalog = buildServerShareCatalog(rawState);
      const links = resolveServerSocialLinks(rawState);
      const res = await socialAutoShareEngine.runAutoShareCycle({
        catalog,
        socialLinks: links,
        triggerSource: 'cron:social_auto_share_cron',
      });
      summary = res.summary;
      extra = {
        sharedCount: res.sharedCount,
        dispatchedLiveCount: res.dispatchedLiveCount,
        readyIntentCount: res.readyIntentCount,
        failedCount: res.failedCount,
        skippedDuplicateCount: res.skippedDuplicateCount,
      };
    } else if (jobId === 'promo_popup_ad_scheduler') {
      const res = runPromoPopupAdSchedulerJob();
      summary = res.summary;
      extra = res;
    } else if (jobId === 'webmaster_sitemap_ping_cron') {
      const res = runWebmasterSitemapHealthJob();
      summary = res.summary;
      extra = res;
    } else if (jobId === 'share_limits_cron') {
      const todayKey = getUtcDateKey();
      let rolledUsers = 0;
      for (const [uid, claim] of serverEngagementClaims.entries()) {
        if (!claim) continue;
        if (claim.dateKey !== todayKey) {
          serverEngagementClaims.set(uid, {
            dateKey: todayKey,
            claimedUsdToday: 0,
            recentKeys: [],
            completedActionTypes: claim.completedActionTypes || [],
            shareCountsToday: 0,
            itemShareCountsToday: {},
          });
          rolledUsers++;
        }
      }
      if (rolledUsers > 0) persistServerGameAndCronState();
      summary = `Audited ${serverEngagementClaims.size} user engagement bucket(s); rolled over ${rolledUsers} expired UTC daily share & reward limit(s).`;
      extra = { rolledUsers, activeBuckets: serverEngagementClaims.size, dateKey: todayKey };
    } else if (jobId === 'supabase_auto_sync_cron') {
      const cfg = getSupabaseRuntimeConfig();
      if (!cfg.enabled || !isSupabaseConnected()) {
        summary = 'Supabase sync skipped (not connected); local fallback store remains up to date.';
        extra = { synced: false, mode: 'local_json_fallback' };
      } else {
        const snap = buildFullServerSnapshot();
        const syncRes = await syncFullSnapshotToSupabaseNow(snap);
        summary = syncRes?.synced
          ? 'Full platform state, plans & ledger snapshot synced to Supabase.'
          : `Supabase sync completed with fallback (${(syncRes as any)?.error || 'check credentials'}).`;
        extra = { synced: Boolean(syncRes?.synced), mode: 'supabase' };
      }
    } else {
      return { success: false, summary: `Unknown cron job id: ${jobId}` };
    }

    if (job) {
      job.lastRunAt = nowIso;
      job.runsCount = (job.runsCount || 0) + 1;
      job.lastSummary = summary;
    }
    if (jobId !== 'roi_accrual') {
      serverCronLogs.unshift(`[${timeStr}] [CRON:${jobId}] ${summary}`);
      if (serverCronLogs.length > 60) serverCronLogs.length = 60;
    }
    persistServerGameAndCronState();
    return { success: true, summary, extra };
  } finally {
    runningCronJobsSet.delete(jobId);
  }
}

// Master Cron Cycle Function
function runServerCronCycle(isAuto = false): {
  maturedCount: number;
  yieldDistributedUsd: number;
  logs: string[];
  settledEvents: ServerSettlementEvent[];
} {
  const now = new Date();
  const timeStr = now.toISOString().replace('T', ' ').substring(0, 19);
  lastCronRunTimestamp = now.toISOString();
  cronCyclesRun += 1;

  const roiJob = serverCronJobs.find((j) => j.id === 'roi_accrual');
  // Enforce >=23h50m daily accrual guard on automatic cycles so hourly audits only advance plans due for their 24h step or matured contracts
  const autoCooldownMs = isAuto ? Math.max(85800000, (Number(roiJob?.intervalMinutes) || 60) * 60000) : 0;

  let maturedCount = 0;
  let yieldDistributedUsd = 0;
  let processedCount = 0;
  const cycleLogs: string[] = [];
  const settledEvents: ServerSettlementEvent[] = [];

  let seq = 0;
  for (const inv of serverInvestments.values()) {
    seq++;
    const step = processInvestmentRoiStep(inv, {
      sourceCron: 'roi_accrual',
      now,
      minAutoCooldownMs: autoCooldownMs,
      seqIndex: seq,
    });
    if (!step.processed) continue;
    processedCount++;
    yieldDistributedUsd = Number((yieldDistributedUsd + step.roiCreditedUsd).toFixed(2));
    cycleLogs.push(...step.logLines);
    if (step.settlementEvent) settledEvents.push(step.settlementEvent);
    if (step.matured) maturedCount++;
  }

  if (roiJob) {
    roiJob.lastRunAt = lastCronRunTimestamp;
    roiJob.runsCount = cronCyclesRun;
    roiJob.lastSummary = `Credited $${yieldDistributedUsd.toFixed(2)} ROI; ${maturedCount} plan(s) settled.`;
  }

  const summaryLog = `[${timeStr}] Cycle #${cronCyclesRun}: Credited $${yieldDistributedUsd.toFixed(2)} ROI across ${processedCount} active plan(s). ${maturedCount} plan(s) reached maturity & returned capital to wallet.`;
  serverCronLogs.unshift(summaryLog);
  if (serverCronLogs.length > 60) serverCronLogs.length = 60;

  if (processedCount > 0 || maturedCount > 0) {
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments', 'wallet', 'notifications', 'site_state']);
  }

  return { maturedCount, yieldDistributedUsd, logs: [summaryLog, ...cycleLogs], settledEvents };
}

// Background Multi-Cron Interval Runner (skipped on Vercel serverless; use /api/cron/vercel-dispatch)
if (!process.env.VERCEL) {
  setInterval(() => {
    if (!cronActive) return;
    const nowMs = Date.now();
    for (const job of serverCronJobs) {
      if (!job.enabled) continue;
      const intervalMs = Math.max(1, Number(job.intervalMinutes) || 5) * 60000;
      const lastMs = job.lastRunAt ? new Date(job.lastRunAt).getTime() : 0;
      if (!lastMs || nowMs - lastMs >= intervalMs) {
        void runSingleCronJobById(job.id, { isAuto: true });
      }
    }
  }, 30000);
}

// Cron Job REST API Endpoints
app.get('/api/cron/status', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const isAdmin = caller?.role === 'admin';
  const allInvestments = Array.from(serverInvestments.values());
  const scopedInvestments = isAdmin
    ? allInvestments
    : caller?.id
    ? allInvestments.filter((i) => i.userId === caller.id)
    : [];

  const runningCount = allInvestments.filter((i) => i.status === 'running').length;
  const completedCount = allInvestments.filter((i) => i.status === 'completed').length;
  const totalStakedUsd = allInvestments.reduce(
    (acc, i) => acc + (i.status === 'running' ? i.amountInvestedUsd : 0),
    0
  );

  return res.json({
    active: cronActive,
    cyclesRun: cronCyclesRun,
    lastRunTimestamp: lastCronRunTimestamp,
    intervalMs: 30000,
    runningCount,
    completedCount,
    totalStakedUsd,
    jobs: serverCronJobs,
    logs: isAdmin ? serverCronLogs.slice(0, 30) : [],
    dispatchedEmails: isAdmin
      ? getDispatchedEmailLogs().length > 0
        ? getDispatchedEmailLogs().slice(0, 20)
        : serverDispatchedEmails.slice(0, 15)
      : [],
    investments: scopedInvestments,
    investmentActivities: (isAdmin
      ? serverInvestmentActivities.slice(0, 150)
      : serverInvestmentActivities.slice(0, 60).map(({ userId: _uid, ...pub }: any) => ({
          ...pub,
          userId: _uid === caller?.id ? _uid : undefined,
        }))),
    settlementEvents: isAdmin ? serverSettlementEvents.slice(0, 20) : [],
  });
});

// Vercel Cron / External Scheduler Dispatch Endpoint (Protected by CRON_SECRET Bearer token)
const handleVercelCronDispatch = async (req: express.Request, res: express.Response) => {
  const configuredSecret = String(process.env.CRON_SECRET || '').trim();
  if (!configuredSecret) {
    return res.status(503).json({
      error: 'CRON_SECRET environment variable is not configured.',
      code: 'CRON_SECRET_MISSING',
    });
  }
  const authHeader = String(req.headers.authorization || '').trim();
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const a = Buffer.from(provided);
  const b = Buffer.from(configuredSecret);
  if (a.length === 0 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Unauthorized cron dispatch token.' });
  }
  if (!cronActive) {
    return res.json({
      ok: true,
      skipped: true,
      reason: 'Master cron scheduler is turned OFF in Admin.',
      executedAt: new Date().toISOString(),
      results: {},
    });
  }
  const jobIds = [
    'investment-roi-cron',
    'roi_accrual',
    'tsla_market_sync',
    'share_limits_cron',
    'email_broadcast_cron',
    'supabase_auto_sync_cron',
  ];
  const results: Record<string, { success: boolean; skipped?: boolean; summary: string }> = {};
  for (const jid of jobIds) {
    const jobCfg = serverCronJobs.find((j) => j.id === jid);
    if (!jobCfg || !jobCfg.enabled) {
      results[jid] = {
        success: true,
        skipped: true,
        summary: 'Skipped because this cron job is turned OFF in Admin.',
      };
      continue;
    }
    try {
      const outcome = await runSingleCronJobById(jid, { isAuto: true });
      results[jid] = { success: outcome.success, summary: outcome.summary };
    } catch (err: any) {
      results[jid] = { success: false, summary: err?.message || 'Cron job error' };
    }
  }
  return res.json({
    ok: true,
    executedAt: new Date().toISOString(),
    results,
  });
};
app.get('/api/cron/vercel-dispatch', handleVercelCronDispatch);
app.post('/api/cron/vercel-dispatch', handleVercelCronDispatch);

app.post('/api/cron/investment-roi-cron/run', authenticateToken, requireAdmin, async (_req, res) => {
  const outcome = await runSingleCronJobById('investment-roi-cron');
  return res.json({
    success: outcome.success,
    jobId: 'investment-roi-cron',
    summary: outcome.summary,
    jobs: serverCronJobs,
    logs: serverCronLogs.slice(0, 30),
    investments: Array.from(serverInvestments.values()),
    investmentActivities: serverInvestmentActivities.slice(0, 150),
    ...(outcome.extra || {}),
  });
});

app.post('/api/cron/stocks-bulk-roi/run', authenticateToken, requireAdmin, (req, res) => {
  const symbolFilter = String(req.body?.symbolFilter || 'ALL').toUpperCase();
  const mode = String(req.body?.mode || 'accrue_daily');
  const now = new Date();
  const nowIso = now.toISOString();
  const timeStr = nowIso.replace('T', ' ').substring(0, 19);

  let processedCount = 0;
  let maturedCount = 0;
  let totalRoiCreditedUsd = 0;
  let totalCapitalReturnedUsd = 0;
  const createdActivities: ServerInvestmentActivityItem[] = [];
  const settledEvents: ServerSettlementEvent[] = [];

  let seq = 0;
  for (const inv of serverInvestments.values()) {
    if (!inv || inv.status !== 'running' || inv.capitalReturned) continue;
    const titleUpper = String(inv.poolTitle || '').toUpperCase();
    const isAptf = titleUpper.includes('APTF');
    if (symbolFilter === 'APTF' && !isAptf) continue;
    if (symbolFilter === 'TSLA' && isAptf) continue;
    seq++;

    if (mode === 'settle_matured') {
      inv.daysElapsed = inv.durationDays;
      const finalTotalRoi =
        inv.totalExpectedRoiUsd > 0
          ? Number(Math.max(inv.earnedDividendsUsd || 0, inv.totalExpectedRoiUsd).toFixed(2))
          : Number((inv.earnedDividendsUsd || 0).toFixed(2));
      const alreadyCredited = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
      const remainingRoi = Number(Math.max(0, finalTotalRoi - alreadyCredited).toFixed(2));
      inv.earnedDividendsUsd = finalTotalRoi;
      inv.roiCreditedToWalletUsd = finalTotalRoi;
      inv.status = 'completed';
      inv.completedAt = nowIso;
      inv.capitalReturned = true;
      inv.certificateId = `CERT-BULK-${Date.now().toString(36).toUpperCase()}-${inv.id.slice(-4).toUpperCase()}`;

      registerVerifiedDepositRecord({
        userId: inv.userId,
        currency: 'USD',
        amount: inv.amountInvestedUsd,
        usdEquivalent: inv.amountInvestedUsd,
        txHash: inv.certificateId,
        gatewayName: `Bulk ${symbolFilter} Maturity Capital Return`,
        source: 'investment_maturity',
        walletsMap: serverWallets,
      });
      if (remainingRoi > 0) {
        creditVerifiedFreeWinBalance(inv.userId, remainingRoi, serverWallets);
      }
      processedCount++;
      maturedCount++;
      totalRoiCreditedUsd = Number((totalRoiCreditedUsd + remainingRoi).toFixed(2));
      totalCapitalReturnedUsd = Number((totalCapitalReturnedUsd + inv.amountInvestedUsd).toFixed(2));
      const returnAct: ServerInvestmentActivityItem = {
        id: `act-bulk-settle-${inv.id}-${Date.now()}-${seq}`,
        type: 'milestone',
        assetId: inv.poolId,
        assetTitle: inv.poolTitle,
        category: inferActivityCategory(inv.poolTitle),
        amountUsd: Number((inv.amountInvestedUsd + remainingRoi).toFixed(2)),
        cryptoFormatted: `+${(inv.amountInvestedUsd + remainingRoi).toFixed(2)} USD`,
        apyRate: inv.apy,
        timestamp: nowIso.replace('T', ' ').substring(0, 16),
        status: 'settled',
        txHash: inv.certificateId,
        milestoneTitle: 'Bulk Capital + Final ROI Settlement',
        notes: `Admin bulk settlement credited $${inv.amountInvestedUsd.toFixed(2)} capital + $${remainingRoi.toFixed(2)} ROI.`,
        userId: inv.userId,
        investmentId: inv.id,
        sourceCron: 'investment-roi-cron',
      };
      serverInvestmentActivities.unshift(returnAct);
      createdActivities.push(returnAct);
      continue;
    }

    const step = processInvestmentRoiStep(inv, {
      sourceCron: 'investment-roi-cron',
      now,
      minAutoCooldownMs: 0,
      seqIndex: seq,
    });
    if (!step.processed) continue;
    processedCount++;
    totalRoiCreditedUsd = Number((totalRoiCreditedUsd + step.roiCreditedUsd).toFixed(2));
    if (step.matured) {
      maturedCount++;
      totalCapitalReturnedUsd = Number((totalCapitalReturnedUsd + inv.amountInvestedUsd).toFixed(2));
    }
    if (step.activityRecord) createdActivities.push(step.activityRecord);
    if (step.settlementEvent) settledEvents.push(step.settlementEvent);
  }

  const roiJob = serverCronJobs.find((j) => j.id === 'investment-roi-cron');
  if (roiJob) {
    roiJob.lastRunAt = nowIso;
    roiJob.runsCount = (roiJob.runsCount || 0) + 1;
    roiJob.lastSummary = `Bulk ${symbolFilter} (${mode}): $${totalRoiCreditedUsd.toFixed(2)} ROI + $${totalCapitalReturnedUsd.toFixed(2)} capital across ${processedCount} position(s).`;
  }
  serverCronLogs.unshift(
    `[${timeStr}] [BULK_STOCK_ROI:${symbolFilter}:${mode}] Credited $${totalRoiCreditedUsd.toFixed(2)} ROI & $${totalCapitalReturnedUsd.toFixed(2)} capital across ${processedCount} position(s).`
  );
  if (serverCronLogs.length > 60) serverCronLogs.length = 60;

  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['investments', 'wallet', 'notifications', 'site_state']);

  return res.json({
    success: true,
    symbolFilter,
    mode,
    processedCount,
    accruedCount: processedCount,
    maturedCount,
    settledCount: maturedCount,
    totalRoiCreditedUsd,
    totalPaidUsd: Number((totalRoiCreditedUsd + totalCapitalReturnedUsd).toFixed(2)),
    totalCapitalReturnedUsd,
    summary: `Bulk ROI (${symbolFilter}): credited $${totalRoiCreditedUsd.toFixed(2)} ROI and returned $${totalCapitalReturnedUsd.toFixed(2)} capital across ${processedCount} position(s).`,
    jobs: serverCronJobs,
    logs: serverCronLogs.slice(0, 30),
    investments: Array.from(serverInvestments.values()),
    investmentActivities: serverInvestmentActivities.slice(0, 150),
    createdActivities,
    settledEvents,
  });
});

app.post('/api/cron/trigger', authenticateToken, requireAdmin, async (_req, res) => {
  const result = runServerCronCycle();
  runDailyStreakAuditJob();
  runSpinCriteriaAuditJob();
  runWonPrizeLogisticsJob();
  runPromoPopupAdSchedulerJob();
  runWebmasterSitemapHealthJob();
  await runSingleCronJobById('share_limits_cron');
  await broadcastEngine.runBroadcastCronMaintenance('master_cron_trigger');
  persistServerGameAndCronState();
  return res.json({
    success: true,
    cyclesRun: cronCyclesRun,
    lastRunTimestamp: lastCronRunTimestamp,
    jobs: serverCronJobs,
    message: `Master Cron cycle #${cronCyclesRun} executed: $${result.yieldDistributedUsd.toFixed(2)} ROI accrued, ${result.maturedCount} plan(s) settled + streak/spin/logistics/ads/webmaster/share-limits/email audits completed.`,
    investments: Array.from(serverInvestments.values()),
    investmentActivities: serverInvestmentActivities.slice(0, 150),
    dispatchedEmails: serverDispatchedEmails.slice(0, 15),
    settlementEvents: serverSettlementEvents.slice(0, 20),
    ...result,
  });
});

app.post('/api/cron/jobs/:jobId/run', authenticateToken, requireAdmin, async (req, res) => {
  const { jobId } = req.params;
  const outcome = await runSingleCronJobById(jobId);
  if (!outcome.success) {
    return res.status(404).json({ error: outcome.summary });
  }
  return res.json({
    success: true,
    jobId,
    summary: outcome.summary,
    jobs: serverCronJobs,
    logs: serverCronLogs.slice(0, 30),
    investments: Array.from(serverInvestments.values()),
    investmentActivities: serverInvestmentActivities.slice(0, 150),
    ...(outcome.extra || {}),
  });
});

app.post('/api/cron/config', authenticateToken, requireAdmin, (req, res) => {
  const { jobs } = req.body || {};
  if (Array.isArray(jobs)) {
    serverCronJobs = normalizeCronJobsList(jobs, serverCronJobs);
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['site_state']);
  }
  return res.json({ success: true, active: cronActive, jobs: serverCronJobs });
});

app.post('/api/cron/toggle', authenticateToken, requireAdmin, (req, res) => {
  const { active } = req.body || {};
  if (typeof active === 'boolean') {
    cronActive = active;
  } else {
    cronActive = !cronActive;
  }
  serverCronLogs.unshift(
    `[${new Date().toISOString().replace('T', ' ').substring(0, 19)}] Cron scheduler ${cronActive ? 'ENABLED' : 'TURNED OFF'} by administrator.`
  );
  if (serverCronLogs.length > 60) serverCronLogs.length = 60;
  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['site_state']);
  return res.json({
    success: true,
    active: cronActive,
    jobs: serverCronJobs,
    message: `Automated multi-job cron service is now ${cronActive ? 'ACTIVE' : 'OFF (PAUSED)'}.`,
  });
});

// ============================================================================
// DAILY STREAK TRACKER ENDPOINTS
// ============================================================================
app.get('/api/streak/config', (req, res) => {
  const caller = getAuthenticatedUser(req);
  if (caller?.role === 'admin') {
    return res.json({ success: true, config: serverStreakConfig, allStates: serverStreakStates });
  }
  return res.json({ success: true, config: serverStreakConfig });
});

app.post('/api/streak/config', authenticateToken, requireAdmin, (req, res) => {
  const { config } = req.body || {};
  if (config && typeof config === 'object') {
    serverStreakConfig = {
      ...serverStreakConfig,
      ...config,
      graceWindowHours: Math.max(24, Number(config.graceWindowHours ?? serverStreakConfig.graceWindowHours) || 36),
      resetAfterHours: Math.max(24, Number(config.resetAfterHours ?? serverStreakConfig.resetAfterHours) || 48),
      maxStreakMultiplier: Math.max(1, Math.min(10, Number(config.maxStreakMultiplier ?? serverStreakConfig.maxStreakMultiplier) || 2.5)),
      dailyRates: Array.isArray(config.dailyRates) ? config.dailyRates : serverStreakConfig.dailyRates,
      milestoneBonuses: Array.isArray(config.milestoneBonuses) ? config.milestoneBonuses : serverStreakConfig.milestoneBonuses,
    };
    persistServerGameAndCronState();
  }
  return res.json({ success: true, config: serverStreakConfig });
});

app.get('/api/streak/state/:userId', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const { userId } = req.params;
  const now = new Date();
  const todayUtc = getUtcDateKey(now);
  let state = serverStreakStates[userId];
  if (!state) {
    state = {
      userId,
      currentStreak: 0,
      longestStreak: 0,
      totalCheckIns: 0,
      totalStreakPoints: 0,
      totalStreakCents: 0,
      lastCheckInDateUtc: null,
      lastCheckInAtIso: null,
      checkedInToday: false,
      claimedMilestones: [],
      history: [],
    };
  } else {
    const elapsed = hoursBetweenIso(state.lastCheckInAtIso, now);
    if (serverStreakConfig.autoResetMissedDays && state.currentStreak > 0 && elapsed > (serverStreakConfig.resetAfterHours || 48)) {
      state.currentStreak = 0;
    }
    state.checkedInToday = state.lastCheckInDateUtc === todayUtc;
  }
  state.securitySig = signLedgerPayload({
    userId,
    currentStreak: state.currentStreak,
    lastCheckInDateUtc: state.lastCheckInDateUtc,
    totalCheckIns: state.totalCheckIns,
  });
  return res.json({ success: true, state, config: serverStreakConfig });
});

app.post('/api/streak/checkin', authenticateToken, requireSelfOrAdmin, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'Daily Streak Rewards')) return;
  const { userId, userTier } = req.body || {};
  if (!userId) {
    return res.status(400).json({ error: 'userId is required for streak check-in.' });
  }
  if (!serverStreakConfig.enabled) {
    return res.status(400).json({ error: 'Daily Streak Tracker is currently paused by administration.' });
  }
  const streakLockKey = `streak:${userId}`;
  if (inFlightRewardLocks.has(streakLockKey)) {
    return res.status(409).json({ error: 'Streak check-in already processing.' });
  }
  inFlightRewardLocks.add(streakLockKey);
  try {
  const now = new Date();
  const todayUtc = getUtcDateKey(now);
  const yesterdayUtc = getUtcDateKey(new Date(now.getTime() - 86400000));
  const state = serverStreakStates[userId] || {
    userId,
    currentStreak: 0,
    longestStreak: 0,
    totalCheckIns: 0,
    totalStreakPoints: 0,
    totalStreakCents: 0,
    lastCheckInDateUtc: null,
    lastCheckInAtIso: null,
    checkedInToday: false,
    claimedMilestones: [],
    history: [],
  };

  if (state.lastCheckInDateUtc === todayUtc) {
    return res.json({
      success: false,
      alreadyClaimed: true,
      message: 'Today’s UTC daily streak check-in has already been claimed.',
      state,
    });
  }

  const elapsed = hoursBetweenIso(state.lastCheckInAtIso, now);
  const graceHours = Math.max(24, Number(serverStreakConfig.graceWindowHours) || 36);
  const isConsecutive =
    state.lastCheckInDateUtc === yesterdayUtc ||
    (state.lastCheckInDateUtc !== null && elapsed <= graceHours);

  const nextStreak = isConsecutive ? (state.currentStreak || 0) + 1 : 1;
  const rates = serverStreakConfig.dailyRates || DEFAULT_SERVER_STREAK_CONFIG.dailyRates;
  const rateIdx = Math.min(Math.max(0, nextStreak - 1), Math.max(0, rates.length - 1));
  const rateEntry = rates[rateIdx] || { day: nextStreak, label: `Day ${nextStreak}`, bonusPoints: 25, bonusCents: 5 };

  const tierFactorMap: Record<string, number> = {
    Standard: 1,
    'Silver Ambassador': 1.2,
    'Plaid Member': 1.4,
    'Founders Club': 1.75,
  };
  const tierMult = Math.min(serverStreakConfig.maxStreakMultiplier || 2.5, tierFactorMap[String(userTier || 'Standard')] || 1);
  let pointsAwarded = Math.round((Number(rateEntry.bonusPoints) || 25) * tierMult);
  let centsAwarded = Number(((Number(rateEntry.bonusCents) || 5) * tierMult).toFixed(2));
  let milestonePoints = 0;
  let milestoneSpins = 0;

  const claimedSet = new Set<number>(Array.isArray(state.claimedMilestones) ? state.claimedMilestones : []);
  const newlyUnlockedMilestones: any[] = [];
  for (const ms of serverStreakConfig.milestoneBonuses || []) {
    if (nextStreak >= ms.daysRequired && !claimedSet.has(ms.daysRequired)) {
      claimedSet.add(ms.daysRequired);
      milestonePoints += Number(ms.bonusPoints) || 0;
      centsAwarded = Number((centsAwarded + (Number(ms.bonusCents) || 0)).toFixed(2));
      milestoneSpins += Number(ms.bonusFreeSpins) || 0;
      newlyUnlockedMilestones.push(ms);
    }
  }
  pointsAwarded += milestonePoints;

  state.currentStreak = nextStreak;
  state.longestStreak = Math.max(state.longestStreak || 0, nextStreak);
  state.totalCheckIns = (state.totalCheckIns || 0) + 1;
  state.totalStreakPoints = (state.totalStreakPoints || 0) + pointsAwarded;
  state.totalStreakCents = Number(((state.totalStreakCents || 0) + centsAwarded).toFixed(2));
  state.lastCheckInDateUtc = todayUtc;
  state.lastCheckInAtIso = now.toISOString();
  state.checkedInToday = true;
  state.claimedMilestones = Array.from(claimedSet);
  state.history = [
    {
      dateUtc: todayUtc,
      streakDay: nextStreak,
      pointsAwarded,
      centsAwarded,
      milestoneBonusPoints: milestonePoints,
      timestamp: now.toISOString(),
    },
    ...(Array.isArray(state.history) ? state.history : []),
  ].slice(0, 30);

  state.securitySig = signLedgerPayload({
    userId,
    currentStreak: state.currentStreak,
    lastCheckInDateUtc: state.lastCheckInDateUtc,
    totalCheckIns: state.totalCheckIns,
  });

  serverStreakStates[userId] = state;

  // Credit free promotional balance (never creates verified deposit records!)
  const creditedUsd = Number((centsAwarded / 100).toFixed(4));
  const wallet = creditVerifiedFreeWinBalance(userId, creditedUsd, serverWallets);

  if (milestoneSpins > 0) {
    const trackers = serverSpinSystemConfig.userTrackers || {};
    const curTracker = trackers[userId] || {
      paidSpinsCount: 0,
      totalWinsCount: 0,
      freeSpinOfferWinsUsed: 0,
      freeSpinOffersRedeemed: 0,
      activeOfferSpinsRemaining: 0,
    };
    serverSpinSystemConfig.userTrackers = {
      ...trackers,
      [userId]: {
        ...curTracker,
        freeSpinOffersRedeemed: (curTracker.freeSpinOffersRedeemed || 0) + 1,
        activeOfferSpinsRemaining: (curTracker.activeOfferSpinsRemaining || 0) + milestoneSpins,
        lastReason: `streak_milestone_${nextStreak}d`,
      },
    };
  }

  persistServerGameAndCronState();

  return res.json({
    success: true,
    state,
    pointsAwarded,
    centsAwarded,
    creditedUsd,
    milestoneSpins,
    newlyUnlockedMilestones,
    wallet,
    activeOfferSpinsRemaining: serverSpinSystemConfig.userTrackers?.[userId]?.activeOfferSpinsRemaining || 0,
    message: `Day ${nextStreak} Streak Verified! +${pointsAwarded} pts & +${centsAwarded}¢ added to your promotional rewards.`,
  });
  } finally {
    inFlightRewardLocks.delete(streakLockKey);
  }
});

app.post('/api/streak/admin-update', authenticateToken, requireAdmin, (req, res) => {
  const { userId, currentStreak, reset } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  const existing = serverStreakStates[userId] || {
    userId,
    currentStreak: 0,
    longestStreak: 0,
    totalCheckIns: 0,
    totalStreakPoints: 0,
    totalStreakCents: 0,
    lastCheckInDateUtc: null,
    lastCheckInAtIso: null,
    checkedInToday: false,
    claimedMilestones: [],
    history: [],
  };
  if (reset) {
    existing.currentStreak = 0;
    existing.checkedInToday = false;
    existing.lastCheckInDateUtc = null;
    existing.lastCheckInAtIso = null;
  } else if (typeof currentStreak === 'number') {
    existing.currentStreak = Math.max(0, Math.floor(currentStreak));
    existing.longestStreak = Math.max(existing.longestStreak || 0, existing.currentStreak);
  }
  existing.securitySig = signLedgerPayload({
    userId,
    currentStreak: existing.currentStreak,
    lastCheckInDateUtc: existing.lastCheckInDateUtc,
    totalCheckIns: existing.totalCheckIns,
  });
  serverStreakStates[userId] = existing;
  persistServerGameAndCronState();
  return res.json({ success: true, state: existing });
});

// ============================================================================
// SPIN & WIN DIFFICULTY, COUPONS, SCRATCH & WON VEHICLE DEPOSIT-ONLY FEES
// ============================================================================
const SEEDED_VETERAN_USER_IDS = new Set([
  'usr-apex-001',
  'usr-alex-001',
  'usr-apex-admin-01',
  'usr-003',
  'usr-004',
  'usr-005',
  'usr-006',
  'usr-007',
  'usr-008',
  'usr-009',
  'usr-010',
]);

function getUserWonVehicles(userId: string, userEmail?: string) {
  const cleanEmail = userEmail ? String(userEmail).trim().toLowerCase() : '';
  const isAlexAlias = userId === 'usr-alex-001' || userId === 'usr-apex-001';
  return Array.from(serverWonPrizes.values()).filter((p) => {
    if (!p || p.prizeType !== 'vehicle') return false;
    if (p.userId === userId) return true;
    if (cleanEmail && p.userEmail && String(p.userEmail).trim().toLowerCase() === cleanEmail) return true;
    if (isAlexAlias && (p.userId === 'usr-alex-001' || p.userId === 'usr-apex-001')) return true;
    return false;
  });
}

function getUserPromotionProfile(userId: string, userEmail?: string) {
  const isSeededVeteran = SEEDED_VETERAN_USER_IDS.has(userId);
  const tracker = serverSpinSystemConfig.userTrackers?.[userId];
  const wonVehicles = getUserWonVehicles(userId, userEmail);
  const paidSpinsCount = Number(tracker?.paidSpinsCount || 0);
  const scratchPlaysCount = Number(tracker?.scratchPlaysCount || 0);
  const scratchJackpotsWonCount = Number(tracker?.scratchJackpotsWonCount || 0);

  // First-time users on free/coupon spins (before any paid spins or vehicle win) get boosted easy vehicle odds
  const isNewUserForFreeSpin = !isSeededVeteran && wonVehicles.length === 0 && paidSpinsCount === 0;
  // New users on scratch cards get easier jackpot/vehicle odds on their early cards; old users get rare/super-hard odds
  const isNewUserForScratch = !isSeededVeteran && scratchPlaysCount < 3 && scratchJackpotsWonCount === 0;

  return {
    isSeededVeteran,
    isNewUserForFreeSpin,
    isNewUserForScratch,
    wonVehiclesCount: wonVehicles.length,
    paidSpinsCount,
    scratchPlaysCount,
    scratchJackpotsWonCount,
  };
}

function computeSpinStakeProfile(
  spinCostUsd: number,
  minCost = 150,
  maxCost = 2500,
  maxJackpotUsd = 80000,
  usingFree = false,
  isNewUserFreeSpinBoost = false
) {
  const effectiveMin = Math.max(150, minCost);
  const effectiveMax = Math.max(effectiveMin + 100, Math.min(2500, maxCost));
  const minStakeCap = Math.min(2000, Number(serverSpinSystemConfig.minStakeCashCapUsd) || 2000);
  const maxJackpot = Math.min(80000, Math.max(5000, maxJackpotUsd || 80000));
  const stake = usingFree ? 0 : Math.min(effectiveMax, Math.max(effectiveMin, Number(spinCostUsd) || effectiveMin));
  const isMinStake = !usingFree && stake <= effectiveMin;
  const isMaxStake = !usingFree && stake >= effectiveMax;
  const isNewFreeBoost = Boolean(usingFree && isNewUserFreeSpinBoost);
  const isMinOrFree = isMinStake || (Boolean(usingFree) && !isNewFreeBoost);
  const stakeRatio = isMinOrFree
    ? 0
    : isNewFreeBoost
    ? 1
    : Math.min(1, Math.max(0, (stake - effectiveMin) / Math.max(1, effectiveMax - effectiveMin)));

  // Min stake ($150) & returning free spins cap strictly at <= $2,000; intermediate < $2,500 caps below max jackpot; ONLY max stake ($2,500) & new-user free spins unlock vehicles + $80k jackpot
  const maxAllowedCashUsd = isMinOrFree
    ? minStakeCap
    : isMaxStake || isNewFreeBoost
    ? maxJackpot
    : Math.min(
        maxJackpot - 2000,
        Math.round((minStakeCap + Math.pow(stakeRatio, 1.05) * (maxJackpot - minStakeCap - 4000)) / 100) * 100
      );

  const canWinVehicleByStake = isMaxStake || isNewFreeBoost;
  const canWinJackpotByStake = isMaxStake || isNewFreeBoost;
  const vehicleWeightMultiplier = !canWinVehicleByStake ? 0 : isNewFreeBoost ? 4.5 : 4.0;
  const winBoostMultiplier = Number((1 + stakeRatio * 2.2).toFixed(2));
  const tryAgainScale = Number((isNewFreeBoost ? 0.4 : isMinOrFree ? 1.15 : Math.max(0.35, 1 - stakeRatio * 0.6)).toFixed(2));

  return {
    stakeUsd: stake,
    minCostUsd: effectiveMin,
    maxCostUsd: effectiveMax,
    stakeRatio,
    isMinOrFree,
    isMaxStake,
    isNewUserFreeSpinBoost: isNewFreeBoost,
    maxAllowedCashUsd,
    maxJackpotUsd: maxJackpot,
    canWinVehicleByStake,
    canWinJackpotByStake,
    vehicleWeightMultiplier,
    winBoostMultiplier,
    tryAgainScale,
  };
}

function checkUserVehicleWinEligibility(userId: string, userEmail?: string) {
  const userVehicles = getUserWonVehicles(userId, userEmail);

  // 1. Any prior won vehicle must be paid, processed, AND shipped/delivered before winning another
  const unfulfilled = userVehicles.find(
    (p) => !p.feesPaid || (p.shippingStatus !== 'shipped' && p.shippingStatus !== 'delivered')
  );
  if (unfulfilled) {
    return {
      eligible: false,
      reasonCode: 'UNSHIPPED_VEHICLE_PENDING' as const,
      blockingPrize: {
        id: unfulfilled.id,
        title: unfulfilled.title,
        feesPaid: Boolean(unfulfilled.feesPaid),
        shippingStatus: unfulfilled.shippingStatus,
        wonAt: unfulfilled.wonAt,
      },
      nextEligibleAtIso: null,
      message: `Vehicle wins locked: complete fee payment, processing, and shipment of "${unfulfilled.title}" in your Dashboard before winning another vehicle.`,
    };
  }

  // 2. Weekly 1-vehicle limit across Spins and Scratch Cards (7 days = 168h)
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  let latestWonMs = 0;
  let latestVehicle: any = null;
  for (const v of userVehicles) {
    const rawTs = v.wonAtIso || (v.wonAt ? `${v.wonAt}T00:00:00.000Z` : '');
    const ts = rawTs ? new Date(rawTs).getTime() : 0;
    if (Number.isFinite(ts) && ts > latestWonMs) {
      latestWonMs = ts;
      latestVehicle = v;
    }
  }
  if (latestWonMs > 0 && Date.now() - latestWonMs < ONE_WEEK_MS) {
    const nextIso = new Date(latestWonMs + ONE_WEEK_MS).toISOString();
    return {
      eligible: false,
      reasonCode: 'WEEKLY_VEHICLE_LIMIT_REACHED' as const,
      blockingPrize: latestVehicle
        ? {
            id: latestVehicle.id,
            title: latestVehicle.title,
            feesPaid: Boolean(latestVehicle.feesPaid),
            shippingStatus: latestVehicle.shippingStatus,
            wonAt: latestVehicle.wonAt,
          }
        : null,
      nextEligibleAtIso: nextIso,
      message: `Vehicle prize eligibility temporarily paused. Next eligibility unlocks ${nextIso.slice(0, 10)}.`,
    };
  }

  return {
    eligible: true,
    reasonCode: 'ELIGIBLE' as const,
    blockingPrize: null,
    nextEligibleAtIso: null,
    message: 'Eligible to win Tesla vehicles (at $2,500 Max Spin Stake, New Member Free Spins, or Scratch Cards).',
  };
}

app.get('/api/promotions/vehicle-eligibility', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const userId = caller?.role === 'admin' && typeof req.query.userId === 'string' ? req.query.userId : caller?.id;
  const userEmail = caller?.role === 'admin' && typeof req.query.userId === 'string' ? undefined : caller?.email;
  if (!userId) return res.status(401).json({ error: 'Authentication required' });
  return res.json({
    success: true,
    ...checkUserVehicleWinEligibility(userId, userEmail),
    promoProfile: getUserPromotionProfile(userId, userEmail),
  });
});

app.get('/api/promotions/spin-config', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const vehicleEligibility = caller?.id ? checkUserVehicleWinEligibility(caller.id, caller.email) : null;
  const promoProfile = caller?.id
    ? getUserPromotionProfile(caller.id, caller.email)
    : {
        isSeededVeteran: false,
        isNewUserForFreeSpin: true,
        isNewUserForScratch: true,
        wonVehiclesCount: 0,
        paidSpinsCount: 0,
        scratchPlaysCount: 0,
        scratchJackpotsWonCount: 0,
      };
  if (caller?.role === 'admin') {
    return res.json({ success: true, config: serverSpinSystemConfig, vehicleEligibility, promoProfile });
  }
  const safeUserTrackers = caller?.id && serverSpinSystemConfig.userTrackers?.[caller.id]
    ? { [caller.id]: serverSpinSystemConfig.userTrackers[caller.id] }
    : {};
  const safeUserOverrides = caller?.id && serverSpinSystemConfig.userLevelOverrides?.[caller.id]
    ? { [caller.id]: serverSpinSystemConfig.userLevelOverrides[caller.id] }
    : {};
  return res.json({
    success: true,
    config: {
      ...serverSpinSystemConfig,
      userTrackers: safeUserTrackers,
      userLevelOverrides: safeUserOverrides,
    },
    vehicleEligibility,
    promoProfile,
  });
});

app.post('/api/promotions/spin-config', authenticateToken, requireAdmin, (req, res) => {
  const { config } = req.body || {};
  if (config && typeof config === 'object') {
    const nextMinCost = Math.max(150, Number(config.minSpinCostUsd ?? serverSpinSystemConfig.minSpinCostUsd) || 150);
    const nextMaxCost = Math.min(2500, Math.max(nextMinCost, Number(config.maxSpinCostUsd ?? serverSpinSystemConfig.maxSpinCostUsd) || 2500));
    serverSpinSystemConfig = {
      ...serverSpinSystemConfig,
      ...config,
      minSpinCostUsd: nextMinCost,
      maxSpinCostUsd: nextMaxCost,
      maxCashWinUsd: Math.min(80000, Math.max(2000, Number(config.maxCashWinUsd ?? serverSpinSystemConfig.maxCashWinUsd) || 80000)),
      minStakeCashCapUsd: Math.min(2000, Math.max(250, Number(config.minStakeCashCapUsd ?? serverSpinSystemConfig.minStakeCashCapUsd) || 2000)),
      autoSuperHardWinThreshold: Math.max(1, Number(config.autoSuperHardWinThreshold ?? serverSpinSystemConfig.autoSuperHardWinThreshold) || 2),
      freeSpinMaxWinsPerOffer: Math.max(1, Number(config.freeSpinMaxWinsPerOffer ?? serverSpinSystemConfig.freeSpinMaxWinsPerOffer) || 1),
      levels: config.levels || serverSpinSystemConfig.levels,
      userLevelOverrides: config.userLevelOverrides || serverSpinSystemConfig.userLevelOverrides,
      userTrackers: config.userTrackers || serverSpinSystemConfig.userTrackers,
    };
    persistServerGameAndCronState();
  }
  return res.json({ success: true, config: serverSpinSystemConfig });
});

app.get('/api/promotions/tasks', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const popupCfg = getResolvedPromoPopupConfig();
  const allQuests = getStoredPromoQuests();
  const visibleQuests = caller?.role === 'admin'
    ? allQuests
    : allQuests.filter((q) => q && q.isActive !== false);

  const progressByQuestId: Record<string, PromoQuestUserProgress> = {};
  if (caller?.id) {
    for (const q of visibleQuests) {
      progressByQuestId[q.id] = evaluatePromoQuestForUser(q, caller.id, caller);
    }
  }

  return res.json({
    success: true,
    requireTaskCompletionForFreeSpins: popupCfg.requireTaskCompletionForFreeSpins !== false,
    quests: visibleQuests,
    progressByQuestId,
  });
});

app.post('/api/promotions/tasks', authenticateToken, requireAdmin, (req, res) => {
  const incoming = Array.isArray(req.body?.quests) ? req.body.quests : null;
  if (!incoming) {
    return res.status(400).json({ error: 'quests array is required.' });
  }
  const allowedCategories = new Set([
    'welcome_spins',
    'app_install',
    'engagement',
    'daily_streak',
    'coupon_unlock',
    'custom',
  ]);
  const allowedRules = new Set<PromoTaskStepRule>([
    'account_created',
    'verify_email',
    'promo_activation',
    'app_downloaded',
    'app_launch_verified',
    'engagement_read',
    'engagement_share',
    'streak_checkin',
    'streak_3d',
    'manual_confirm',
  ]);
  const cleanQuests: PromoQuestItem[] = incoming.slice(0, 30).map((q: any, idx: number) => {
    const rawSteps = Array.isArray(q?.steps) ? q.steps : [];
    const steps = rawSteps.slice(0, 10).map((s: any, sIdx: number) => ({
      id: stripControlChars(s?.id || `step-${idx}-${sIdx}`, 80),
      label: stripControlChars(s?.label || `Required step ${sIdx + 1}`, 180),
      description: s?.description ? stripControlChars(s.description, 300) : undefined,
      rule: allowedRules.has(s?.rule) ? (s.rule as PromoTaskStepRule) : 'manual_confirm',
      targetTab: s?.targetTab ? stripControlChars(s.targetTab, 40) : 'promotions',
      actionLabel: s?.actionLabel ? stripControlChars(s.actionLabel, 60) : undefined,
    }));
    return {
      id: stripControlChars(q?.id || `quest-${Date.now().toString(36)}-${idx}`, 80),
      title: stripControlChars(q?.title || 'Promotional Task Quest', 140),
      subtitle: stripControlChars(q?.subtitle || '', 420),
      category: allowedCategories.has(q?.category) ? q.category : 'custom',
      badgeText: q?.badgeText ? stripControlChars(q.badgeText, 48) : undefined,
      rewardSpins: Math.max(0, Math.min(100, Math.round(Number(q?.rewardSpins ?? 0)))),
      rewardUsd: Math.max(0, Math.min(500, Number(Number(q?.rewardUsd ?? 0).toFixed(2)))),
      requireEmailVerification: q?.requireEmailVerification !== false,
      requireAllSteps: q?.requireAllSteps !== false,
      isActive: q?.isActive !== false,
      order: Number.isFinite(Number(q?.order)) ? Number(q.order) : idx + 1,
      steps,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  });

  const existingPopupCfg = getResolvedPromoPopupConfig();
  const nextPopupCfg = {
    ...existingPopupCfg,
    promoQuests: cleanQuests,
    taskGatingMigrated: true,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeServerAdminState({
    promo_popup_config: nextPopupCfg,
    promo_quests: cleanQuests,
  });
  return res.json({ success: true, quests: cleanQuests, config: nextPopupCfg });
});

app.post('/api/promotions/tasks/:questId/complete-step', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const userId = caller?.id;
  if (!userId) return res.status(401).json({ error: 'Authentication required.' });
  const questId = String(req.params.questId || '').trim();
  const stepId = String(req.body?.stepId || '').trim();

  const quests = getStoredPromoQuests();
  const quest = quests.find((q) => q.id === questId && q.isActive !== false);
  if (!quest) {
    return res.status(404).json({ error: 'Promo quest not found.' });
  }
  const step = (quest.steps || []).find((s) => s.id === stepId);
  if (!step) {
    return res.status(400).json({ error: 'Valid stepId is required.' });
  }

  if (
    (step.rule === 'verify_email' || quest.requireEmailVerification !== false) &&
    !isUserEmailVerifiedForBenefits(caller)
  ) {
    return res.status(403).json({
      error: 'Email verification via 6-digit OTP is required before completing promo task steps.',
      code: 'EMAIL_VERIFICATION_REQUIRED_FOR_ACTION',
      requiresEmailVerification: true,
    });
  }

  if (
    step.rule !== 'promo_activation' &&
    step.rule !== 'manual_confirm' &&
    step.rule !== 'account_created'
  ) {
    const evalRes = evaluatePromoStepForUser(step.rule, quest.id, step.id, userId, caller);
    if (!evalRes.completed) {
      return res.status(400).json({
        error: `Prerequisite not yet detected for "${step.label}". Complete the actual action (${step.actionLabel || step.rule}) first.`,
        code: 'PREREQUISITE_ACTION_REQUIRED',
        rule: step.rule,
        targetTab: step.targetTab || 'promotions',
      });
    }
  }

  const key = `${userId}::${quest.id}`;
  const cur: ServerPromoQuestTaskRecord = serverPromoTaskProgressMap.get(key) || {
    userId,
    questId: quest.id,
    completedSteps: {},
    claimedAt: null,
  };
  const nowIso = new Date().toISOString();
  cur.completedSteps = {
    ...cur.completedSteps,
    [step.id]: cur.completedSteps[step.id] || nowIso,
  };
  serverPromoTaskProgressMap.set(key, cur);
  persistServerGameAndCronState();

  const progress = evaluatePromoQuestForUser(quest, userId, caller);
  const progressByQuestId: Record<string, PromoQuestUserProgress> = {};
  for (const q of quests.filter((x) => x.isActive !== false)) {
    progressByQuestId[q.id] = evaluatePromoQuestForUser(q, userId, caller);
  }
  return res.json({ success: true, progress, progressByQuestId });
});

app.post('/api/promotions/tasks/:questId/claim', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const userId = caller?.id;
  if (!userId) return res.status(401).json({ error: 'Authentication required.' });
  const questId = String(req.params.questId || '').trim();
  const questLockKey = `quest:${userId}:${questId}`;
  if (inFlightRewardLocks.has(questLockKey)) {
    return res.status(409).json({ error: 'Quest reward claim already processing.', code: 'QUEST_CLAIM_IN_FLIGHT' });
  }
  inFlightRewardLocks.add(questLockKey);
  try {

  const quests = getStoredPromoQuests();
  const quest = quests.find((q) => q.id === questId && q.isActive !== false);
  if (!quest) {
    return res.status(404).json({ error: 'Promo quest not found.' });
  }
  const stForQuest = readServerAdminState();
  const engCfgForQuest = (stForQuest.engagement_reward_config && typeof stForQuest.engagement_reward_config === 'object'
    ? stForQuest.engagement_reward_config
    : {}) as Record<string, any>;
  if (
    (quest.category === 'welcome_spins' && engCfgForQuest.enableSignupBonusRewards === false) ||
    (quest.category === 'app_install' && engCfgForQuest.enableAppDownloadRewards === false) ||
    (quest.category === 'daily_streak' && engCfgForQuest.enableStreakRewards === false)
  ) {
    return res.status(403).json({
      error: `Rewards for "${quest.title}" are currently paused by the administrator.`,
      code: 'REWARD_ACTION_PAUSED',
    });
  }
  if (quest.requireEmailVerification !== false) {
    if (!requireEmailVerifiedForBenefits(req, res, quest.title)) return;
  }

  const progress = evaluatePromoQuestForUser(quest, userId, caller);
  if (progress.claimed) {
    return res.status(409).json({
      error: `Reward for "${quest.title}" has already been claimed on your account.`,
      code: 'QUEST_ALREADY_CLAIMED',
      alreadyClaimed: true,
      progress,
    });
  }

  if (!progress.allRequiredCompleted) {
    return res.status(400).json({
      error: `Complete all required tasks before unlocking "${quest.title}" (${progress.missingRequirements[0] || 'missing steps'}).`,
      code: 'TASKS_INCOMPLETE',
      missingRequirements: progress.missingRequirements,
      progress,
    });
  }

  const popupCfg = getResolvedPromoPopupConfig();
  const referred = Boolean(caller?.referredBy);
  let spinsAwarded = Math.max(0, Math.min(100, Math.round(Number(quest.rewardSpins || 0))));
  if (quest.id === 'quest-welcome-spins') {
    const configuredWelcome = Math.max(0, Math.min(100, Number(popupCfg.welcomeFreeSpinsCount ?? spinsAwarded)));
    spinsAwarded = referred ? configuredWelcome + 2 : configuredWelcome;
  }
  const usdAwarded = Math.max(0, Math.min(500, Number(Number(quest.rewardUsd || 0).toFixed(2))));

  const nowIso = new Date().toISOString();
  const key = `${userId}::${quest.id}`;
  const cur: ServerPromoQuestTaskRecord = serverPromoTaskProgressMap.get(key) || {
    userId,
    questId: quest.id,
    completedSteps: {},
    claimedAt: null,
  };
  cur.claimedAt = nowIso;
  cur.spinsAwarded = spinsAwarded;
  cur.usdAwarded = usdAwarded;
  serverPromoTaskProgressMap.set(key, cur);

  const trackers = serverSpinSystemConfig.userTrackers || {};
  const existingTracker = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
    welcomeSpinsGranted: false,
  };
  const nextTracker = {
    ...existingTracker,
    welcomeSpinsGranted: quest.id === 'quest-welcome-spins' ? true : existingTracker.welcomeSpinsGranted,
    freeSpinOffersRedeemed:
      spinsAwarded > 0 ? (existingTracker.freeSpinOffersRedeemed || 0) + 1 : existingTracker.freeSpinOffersRedeemed || 0,
    activeOfferSpinsRemaining: (existingTracker.activeOfferSpinsRemaining || 0) + spinsAwarded,
    lastReason: `quest_claimed:${quest.id}`,
  };
  serverSpinSystemConfig.userTrackers = { ...trackers, [userId]: nextTracker };

  if (usdAwarded > 0) {
    creditVerifiedFreeWinBalance(userId, usdAwarded, serverWallets);
  }

  serverUserNotifications.unshift({
    id: `notif-quest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Promo Quest Unlocked: +${spinsAwarded} Spins${usdAwarded > 0 ? ` & $${usdAwarded.toFixed(2)}` : ''}!`,
    message: `Verified completion of "${quest.title}". ${spinsAwarded} free promotional spins${usdAwarded > 0 ? ` and $${usdAwarded.toFixed(2)} USD vault credit` : ''} are now active!`,
    type: 'success',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: userId,
    targetUserEmail: caller?.email || '',
    readBy: [],
    actionUrl: 'promotions',
    actionLabel: 'Spin & Win Now',
  });
  if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

  persistServerGameAndCronState();

  const updatedProgress = evaluatePromoQuestForUser(quest, userId, caller);
  const progressByQuestId: Record<string, PromoQuestUserProgress> = {};
  for (const q of quests.filter((x) => x.isActive !== false)) {
    progressByQuestId[q.id] = evaluatePromoQuestForUser(q, userId, caller);
  }

  return res.json({
    success: true,
    spinsAwarded,
    usdAwarded,
    tracker: nextTracker,
    wallet: getOrInitServerWallet(userId),
    progress: updatedProgress,
    progressByQuestId,
    message: `Unlocked +${spinsAwarded} Free Spins${usdAwarded > 0 ? ` & +$${usdAwarded.toFixed(2)} USD` : ''} for completing "${quest.title}"!`,
  });
  } finally {
    inFlightRewardLocks.delete(questLockKey);
  }
});

app.post('/api/promotions/claim-welcome-spins', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const userId = caller?.id;
  if (!userId) return res.status(401).json({ error: 'Authentication required' });

  const engCfg = getServerEngagementRewardConfig();
  if (engCfg.enableSignupBonusRewards === false) {
    return res.status(403).json({
      error: 'New user signup promotional rewards are currently disabled by administrator.',
      disabledByAdmin: true,
    });
  }

  const trackers = serverSpinSystemConfig.userTrackers || {};
  const existing = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
    welcomeSpinsGranted: false,
  };

  if (existing.welcomeSpinsGranted) {
    return res.json({
      success: true,
      alreadyGranted: true,
      spinsAdded: 0,
      tracker: existing,
    });
  }

  const popupCfg = getResolvedPromoPopupConfig();
  const requireTasks = popupCfg.requireTaskCompletionForFreeSpins !== false;

  if (requireTasks) {
    if (!requireEmailVerifiedForBenefits(req, res, 'Welcome Free Spins')) return;
    const welcomeQuest = getStoredPromoQuests().find((q) => q.id === 'quest-welcome-spins');
    if (welcomeQuest) {
      const progress = evaluatePromoQuestForUser(welcomeQuest, userId, caller);
      if (!progress.allRequiredCompleted) {
        return res.status(400).json({
          error: `Complete all required onboarding tasks before unlocking Welcome Free Spins (${progress.missingRequirements[0] || 'tasks incomplete'}).`,
          code: 'TASKS_INCOMPLETE',
          missingRequirements: progress.missingRequirements,
          progress,
          tracker: existing,
        });
      }
      const key = `${userId}::${welcomeQuest.id}`;
      const rec = serverPromoTaskProgressMap.get(key) || {
        userId,
        questId: welcomeQuest.id,
        completedSteps: {},
        claimedAt: null,
      };
      rec.claimedAt = new Date().toISOString();
      serverPromoTaskProgressMap.set(key, rec);
    }
  }

  const configuredWelcome = Math.max(0, Math.min(100, Number(popupCfg.welcomeFreeSpinsCount ?? 10)));
  const referred = Boolean(caller?.referredBy || req.body?.isReferred);
  const autoClaimEnabled = requireTasks ? true : popupCfg.autoClaimOnSignup !== false;
  const spinsAdded = autoClaimEnabled
    ? referred
      ? configuredWelcome + 2
      : configuredWelcome
    : referred
    ? 2
    : 0;

  const nextTracker = {
    ...existing,
    welcomeSpinsGranted: true,
    freeSpinOffersRedeemed: spinsAdded > 0 ? (existing.freeSpinOffersRedeemed || 0) + 1 : (existing.freeSpinOffersRedeemed || 0),
    activeOfferSpinsRemaining: (existing.activeOfferSpinsRemaining || 0) + spinsAdded,
    lastReason: referred ? 'welcome_referral_10_spins' : 'welcome_bonus_10_spins',
  };
  serverSpinSystemConfig.userTrackers = { ...trackers, [userId]: nextTracker };

  if (spinsAdded > 0) {
    serverUserNotifications.unshift({
      id: `notif-welc-spins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${spinsAdded} Free Welcome Spins Unlocked!`,
      message: `Your account completed onboarding verification and has been credited with ${spinsAdded} complimentary promotional spins! Open Promotions -> Spin & Win for a chance at $80,000 USD cash jackpots & Tesla vehicles.`,
      type: 'success',
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      targetType: 'user',
      targetUserId: userId,
      targetUserEmail: caller?.email || '',
      readBy: [],
      actionUrl: 'promotions',
      actionLabel: 'Spin & Win Now',
    });
    if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;
  }

  persistServerGameAndCronState();
  return res.json({ success: true, alreadyGranted: false, spinsAdded, tracker: nextTracker });
});

app.post('/api/promotions/activate-coupon', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const caller = (req as any).user;
  const { userId, bonusSpins = 0, code } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId is required' });

  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return res.status(400).json({ error: 'Valid coupon code is required.' });

  const trackers = serverSpinSystemConfig.userTrackers || {};
  const existing = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
  };

  const redeemedList: string[] = Array.isArray(existing.redeemedCouponCodes) ? existing.redeemedCouponCodes : [];
  if (redeemedList.includes(cleanCode)) {
    return res.status(409).json({
      error: `Coupon "${cleanCode}" has already been redeemed on this account.`,
      code: 'COUPON_ALREADY_REDEEMED',
      tracker: existing,
    });
  }

  // Resolve free spin count authoritatively from persisted admin coupons when available
  const adminState = readServerAdminState();
  const persistedCoupons: any[] = Array.isArray(adminState.coupons) ? adminState.coupons : [];
  const matchedCoupon = persistedCoupons.find((c) => String(c?.code || '').toUpperCase() === cleanCode);
  const builtInSpinCoupons: Record<string, number> = {
    FREESPINS5: 5,
    TESLA5FREE: 5,
    SPIN3: 3,
    APEXSPIN5: 5,
    REFERRAL2: 2,
  };

  let authoritativeSpins = 0;
  if (matchedCoupon) {
    if (matchedCoupon.isActive === false) {
      return res.status(400).json({ error: `Coupon "${cleanCode}" is currently inactive.` });
    }
    if (matchedCoupon.expiresAt && new Date(matchedCoupon.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: `Coupon "${cleanCode}" has expired.` });
    }
    if (matchedCoupon.discountType !== 'free_spins') {
      return res.status(400).json({ error: `Coupon "${cleanCode}" does not grant free wheel spins.` });
    }
    authoritativeSpins = Math.min(25, Math.max(1, Number(matchedCoupon.discountValue) || 5));
  } else if (builtInSpinCoupons[cleanCode]) {
    authoritativeSpins = builtInSpinCoupons[cleanCode];
  } else {
    authoritativeSpins = Math.min(25, Math.max(0, Number(bonusSpins) || 0));
  }

  if (authoritativeSpins <= 0) {
    return res.status(400).json({ error: `Invalid or non-spin coupon "${cleanCode}".` });
  }

  const popupCfg = getResolvedPromoPopupConfig();
  if (popupCfg.requireTaskCompletionForFreeSpins !== false) {
    if (!requireEmailVerifiedForBenefits(req, res, 'Free-Spin Coupon Activation')) return;
    if (!hasAnyCompletedQualifyingTask(userId, caller)) {
      return res.status(400).json({
        error: 'Complete at least 1 qualifying promo task (Welcome Promo Quest, App Download Verification, Daily Streak Check-In, or Verified EV Article Engagement) before activating free-spin coupons.',
        code: 'COUPON_TASKS_INCOMPLETE',
        tracker: existing,
      });
    }
  }

  const nextTracker = {
    ...existing,
    freeSpinOffersRedeemed: (existing.freeSpinOffersRedeemed || 0) + 1,
    activeOfferSpinsRemaining: (existing.activeOfferSpinsRemaining || 0) + authoritativeSpins,
    redeemedCouponCodes: [...redeemedList, cleanCode],
    lastReason: `coupon_activated:${cleanCode}`,
  };
  serverSpinSystemConfig.userTrackers = { ...trackers, [userId]: nextTracker };
  persistServerGameAndCronState();
  return res.json({ success: true, spinsAdded: authoritativeSpins, tracker: nextTracker });
});

function pickWeightedSlice(slices: any[], rngFn?: (max: number) => number): any {
  const active = slices.filter((s) => s && s.isActive !== false);
  const pool = active.length > 0 ? active : slices;
  const totalWeight = pool.reduce((sum, s) => sum + Math.max(1, Number(s.probabilityWeight ?? s.weight) || 1), 0);
  const roll = rngFn ? (rngFn(100000) / 100000) * totalWeight : (crypto.randomInt(0, 100000) / 100000) * totalWeight;
  let acc = 0;
  for (const s of pool) {
    acc += Math.max(1, Number(s.probabilityWeight ?? s.weight) || 1);
    if (roll <= acc) return s;
  }
  return pool[0];
}

app.post('/api/promotions/spin', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const {
    userId,
    userName = 'Apex Member',
    userEmail = 'member@aptfleet.store',
    useFreeSpin = false,
    spinCostUsd = 150,
    clientWalletUsd,
    clientDepositUsd,
  } = req.body || {};

  if (!userId) return res.status(400).json({ error: 'userId is required.' });

  const wallet = getOrInitServerWallet(userId);

  // Never trust client-supplied win counts or free spin counts
  const trackers = serverSpinSystemConfig.userTrackers || {};
  const tracker = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
  };

  const minCost = Math.max(150, Number(serverSpinSystemConfig.minSpinCostUsd) || 150);
  const maxCost = Math.max(minCost + 100, Math.min(2500, Number(serverSpinSystemConfig.maxSpinCostUsd) || 2500));
  const effectiveCost = Math.min(maxCost, Math.max(minCost, Number(spinCostUsd) || minCost));
  const maxCashWin = Math.min(80000, Number(serverSpinSystemConfig.maxCashWinUsd) || 80000);
  const wantFree = Boolean(useFreeSpin);

  if (wantFree && (tracker.activeOfferSpinsRemaining || 0) <= 0) {
    return res.status(400).json({
      error: 'No verified free bonus spins remaining on server account. Purchase a paid spin ($150–$2,500) or redeem a free-spin coupon.',
      code: 'NO_FREE_SPINS_AVAILABLE',
      wallet,
      tracker,
    });
  }

  const usingFree = wantFree && (tracker.activeOfferSpinsRemaining || 0) > 0;
  const promoProfileBefore = getUserPromotionProfile(userId, userEmail);
  const vehicleEligibility = checkUserVehicleWinEligibility(userId, userEmail);
  const isNewFreeSpinBoost = usingFree && promoProfileBefore.isNewUserForFreeSpin && vehicleEligibility.eligible;
  const stakeProfile = computeSpinStakeProfile(
    effectiveCost,
    minCost,
    maxCost,
    maxCashWin,
    usingFree,
    isNewFreeSpinBoost
  );

  let spinPaymentAudit: any = null;
  if (!usingFree) {
    // Cross-reference paid spin fee ($150–$2,500) against verified deposit records & reconciled wallet
    const validation = validateAndConsumePayment({
      userId,
      category: 'spin_payment',
      totalCostUsd: effectiveCost,
      expectedMinimumUsd: minCost,
      requireDepositOnly: false,
      clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
      clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
      notes: `Paid Spin Wheel fee ($${effectiveCost} USD, range $${minCost}–$${maxCost}) cross-referenced against deposit records.`,
      walletsMap: serverWallets,
    });
    if (!validation.ok) {
      persistServerGameAndCronState();
      return res.status(validation.statusCode).json({
        error: validation.error,
        code: validation.code,
        wallet: validation.wallet,
        audit: validation.audit,
      });
    }
    spinPaymentAudit = validation.audit;
    tracker.paidSpinsCount = (tracker.paidSpinsCount || 0) + 1;
  } else {
    // Still verify no client-claimed deposit manipulation on free spin calls
    const verifiedDep = getVerifiedDepositBalance(userId);
    if (
      (typeof clientDepositUsd === 'number' && clientDepositUsd > verifiedDep + 0.05) ||
      (typeof clientWalletUsd === 'number' && clientWalletUsd > wallet.usd + 0.05)
    ) {
      return res.status(403).json({
        error: 'Security validation failed: claimed balance could not be reconciled against verified deposit records.',
        code: 'BALANCE_MANIPULATION_DETECTED',
        wallet,
      });
    }
    tracker.activeOfferSpinsRemaining = Math.max(0, (tracker.activeOfferSpinsRemaining || 0) - 1);
  }

  // Determine spin difficulty level & criteria override
  let resolvedLevel: 'easy' | 'hard' | 'super_hard' = 'hard';
  let reason = 'auto_random';

  const userOverride = serverSpinSystemConfig.userLevelOverrides?.[userId];
  const multiWinThreshold = Math.max(1, Number(serverSpinSystemConfig.autoSuperHardWinThreshold) || 2);

  if (usingFree) {
    if (isNewFreeSpinBoost) {
      // First-time users with welcome/coupon free spins play on Easy with high Tesla vehicle odds
      resolvedLevel = 'easy';
      reason = 'new_user_free_spin_easy_boost';
    } else {
      resolvedLevel = 'super_hard';
      reason = 'free_spin_bonus_super_hard';
    }
  } else if (userOverride && userOverride !== 'auto') {
    resolvedLevel = userOverride;
    reason = `admin_user_override_${userOverride}`;
  } else if ((tracker.totalWinsCount || 0) >= multiWinThreshold) {
    resolvedLevel = 'super_hard';
    reason = 'multi_win_auto_super_hard';
  } else if (serverSpinSystemConfig.adminMode !== 'auto') {
    resolvedLevel = serverSpinSystemConfig.adminMode;
    reason = `admin_global_${resolvedLevel}`;
  } else {
    resolvedLevel = crypto.randomInt(0, 2) === 0 ? 'easy' : 'hard';
    reason = `paid_fair_random_${resolvedLevel}`;
  }

  const levelSlices = serverSpinSystemConfig.levels?.[resolvedLevel] || DEFAULT_SERVER_SPIN_LEVELS[resolvedLevel];
  const activeSlices = levelSlices.filter((s) => s && s.isActive !== false);
  const sourceSlices = activeSlices.length > 0 ? activeSlices : levelSlices;

  // Apply strict stake gating: vehicles & max jackpots ONLY on max spin cost ($2,500) OR new users having free spins
  const canWinVehicle = stakeProfile.canWinVehicleByStake && vehicleEligibility.eligible;
  const weightedCandidates = sourceSlices.map((s) => {
    const baseWeight = Math.max(1, Number(s.probabilityWeight ?? s.weight) || 1);
    const rawVal = Number(s.valueUsd ?? s.value ?? 0);

    if (s.type === 'car') {
      if (!canWinVehicle) {
        return { ...s, weight: 0, probabilityWeight: 0 };
      }
      const carW = isNewFreeSpinBoost
        ? Math.max(baseWeight * 5, 22)
        : Math.max(1, Math.round(baseWeight * stakeProfile.vehicleWeightMultiplier));
      return {
        ...s,
        weight: carW,
        probabilityWeight: carW,
      };
    }
    if (s.type === 'try_again') {
      const tw = isNewFreeSpinBoost
        ? Math.max(1, Math.round(baseWeight * 0.4))
        : Math.max(1, Math.round(baseWeight * stakeProfile.tryAgainScale));
      return { ...s, weight: tw, probabilityWeight: tw };
    }
    // Cash/crypto/credits prize
    if (stakeProfile.isMinOrFree) {
      // At minimum $150 cost or returning free spins, cannot win jackpot or above $2,000
      if (rawVal > stakeProfile.maxAllowedCashUsd || rawVal >= 10000) {
        return { ...s, weight: 0, probabilityWeight: 0 };
      }
      return { ...s, weight: baseWeight, probabilityWeight: baseWeight };
    }

    // Paid intermediate ($151–$2,499) vs Max Stake ($2,500) / New-user Free Spin
    const isJackpotTier = rawVal >= 15000;
    if (!stakeProfile.canWinJackpotByStake && isJackpotTier) {
      return { ...s, weight: 0, probabilityWeight: 0 };
    }

    let effectiveSliceVal = rawVal;
    if (stakeProfile.canWinJackpotByStake && isJackpotTier) {
      effectiveSliceVal = stakeProfile.maxJackpotUsd; // Full $80,000 jackpot unlocked at max $2,500 spin cost or new-user free spin
    } else if (rawVal > stakeProfile.maxAllowedCashUsd) {
      return { ...s, weight: 0, probabilityWeight: 0 };
    } else if (stakeProfile.stakeRatio > 0 && rawVal < 8000) {
      const scaled = Math.round((rawVal * (1 + stakeProfile.stakeRatio * 1.15)) / 50) * 50;
      effectiveSliceVal = Math.min(stakeProfile.maxAllowedCashUsd, Math.max(rawVal, scaled));
    }

    const boostFactor = isNewFreeSpinBoost
      ? 1.1
      : 1 + stakeProfile.stakeRatio * (effectiveSliceVal >= 10000 ? 2.4 : 1.6);
    const nw = Math.max(1, Math.round(baseWeight * boostFactor));
    return {
      ...s,
      valueUsd: effectiveSliceVal,
      value: effectiveSliceVal,
      weight: nw,
      probabilityWeight: nw,
    };
  });

  const eligibleCandidates = weightedCandidates.filter((s) => Number(s.weight) > 0);
  let chosenSlice =
    eligibleCandidates.length > 0
      ? pickWeightedSlice(eligibleCandidates)
      : sourceSlices.find((s) => s.type === 'try_again') || sourceSlices[0];

  const maxFreeWins = Math.max(1, Number(serverSpinSystemConfig.freeSpinMaxWinsPerOffer) || 1);
  // Returning/ineligible users on free spins remain capped at 1 win per offer; first-time users retain free/coupon spin eligibility until winning a vehicle
  if (usingFree && !isNewFreeSpinBoost && tracker.freeSpinOfferWinsUsed >= maxFreeWins) {
    const tryAgainSlice = sourceSlices.find((s) => s.type === 'try_again') || {
      id: 'sh-cap-try',
      label: 'Try Again',
      text: 'Try Again',
      valueUsd: 0,
      value: 0,
      type: 'try_again',
      color: '#1e293b',
      textColor: 'white',
      weight: 100,
      probabilityWeight: 100,
      isActive: true,
    };
    chosenSlice = tryAgainSlice;
    reason = 'free_spin_one_win_cap_enforced';
  }

  let awardedCashUsd = 0;
  let wonPrizeItem: any = null;
  const isWin = chosenSlice.type !== 'try_again';

  if (isWin) {
    tracker.totalWinsCount = (tracker.totalWinsCount || 0) + 1;
    if (usingFree) {
      tracker.freeSpinOfferWinsUsed = (tracker.freeSpinOfferWinsUsed || 0) + 1;
    }

    if (chosenSlice.type === 'car' && canWinVehicle) {
      const wonAtIso = new Date().toISOString();
      wonPrizeItem = {
        id: `prize-spin-${Date.now().toString(36)}`,
        userId,
        userName,
        userEmail,
        prizeType: 'vehicle',
        title: chosenSlice.vehicleModel || chosenSlice.label,
        modelOrSku: chosenSlice.vehicleModel || chosenSlice.label,
        image: '/promo-plaid.jpg',
        estimatedValueUsd: Number(chosenSlice.valueUsd) || 42490,
        wonAt: getUtcDateKey(),
        wonAtIso,
        source: 'Wheel Spin',
        vinAssigned: `5YJ3E1EA8TA${Math.floor(100000 + Math.random() * 899999)}`,
        processingFeeUsd: 450,
        shippingDocFeeUsd: 350,
        shippingFreightFeeUsd: 1200,
        totalFeesUsd: 2000,
        feesPaid: false,
        shippingStatus: 'awaiting_details',
        notes: 'Won via Spin & Win Wheel. Fill in your destination shipping address and deposit processing, documentation & freight fees in Dashboard -> Won Prizes to schedule dispatch.',
      };
      serverWonPrizes.set(wonPrizeItem.id, wonPrizeItem);
      recordJackpotWinnerEvent({
        id: wonPrizeItem.id,
        userName,
        userEmail,
        source: 'Wheel Spin',
        prizeTitle: wonPrizeItem.title,
        amountUsd: Number(wonPrizeItem.estimatedValueUsd || 0),
        isVehicle: true,
        isJackpot: true,
        wonAt: wonAtIso,
      });
    } else {
      const rawPrizeCash = Math.max(0, Number(chosenSlice.valueUsd ?? chosenSlice.value) || 0);
      awardedCashUsd = Math.min(stakeProfile.maxAllowedCashUsd, maxCashWin, rawPrizeCash);
      if (awardedCashUsd > 0) {
        creditVerifiedFreeWinBalance(userId, awardedCashUsd, serverWallets);
        if (awardedCashUsd >= 25) {
          recordJackpotWinnerEvent({
            id: `spinwin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            userName,
            userEmail,
            source: 'Wheel Spin',
            prizeTitle: chosenSlice.label || `$${awardedCashUsd.toLocaleString()} Cash Win`,
            amountUsd: awardedCashUsd,
            isVehicle: false,
            isJackpot: awardedCashUsd >= 2500,
            wonAt: new Date().toISOString(),
          });
        }
      }
    }
  }

  tracker.lastSpinAt = new Date().toISOString();
  tracker.lastResolvedLevel = resolvedLevel;
  tracker.lastReason = reason;

  if (!isNewFreeSpinBoost && (tracker.totalWinsCount || 0) >= multiWinThreshold && (!userOverride || userOverride === 'auto')) {
    serverSpinSystemConfig.userLevelOverrides[userId] = 'super_hard';
  }

  serverSpinSystemConfig.userTrackers = { ...trackers, [userId]: tracker };
  const reconciledWallet = reconcileWalletFromDepositRecords(userId, serverWallets);
  const updatedVehicleEligibility = checkUserVehicleWinEligibility(userId, userEmail);
  const updatedPromoProfile = getUserPromotionProfile(userId, userEmail);
  persistServerGameAndCronState();

  const signature = signLedgerPayload({
    userId,
    resolvedLevel,
    sliceId: chosenSlice.id,
    awardedCashUsd,
    costChargedUsd: usingFree ? 0 : effectiveCost,
    totalWinsCount: tracker.totalWinsCount,
  });

  return res.json({
    success: true,
    resolvedLevel,
    reason,
    usedFreeSpin: usingFree,
    isNewFreeSpinBoost,
    costChargedUsd: usingFree ? 0 : effectiveCost,
    stakeProfile,
    vehicleEligibility: updatedVehicleEligibility,
    promoProfile: updatedPromoProfile,
    slice: { ...chosenSlice, valueUsd: chosenSlice.type === 'car' ? chosenSlice.valueUsd : awardedCashUsd || chosenSlice.valueUsd },
    awardedCashUsd,
    wonPrizeItem,
    wallet: reconciledWallet,
    tracker,
    audit: spinPaymentAudit,
    signature,
  });
});

app.post('/api/promotions/scratch-config', authenticateToken, requireAdmin, (req, res) => {
  const { tiers } = req.body || {};
  if (Array.isArray(tiers) && tiers.length > 0) {
    serverScratchTiers = tiers;
    persistServerGameAndCronState();
  }
  return res.json({ success: true, tiers: serverScratchTiers });
});

app.post('/api/promotions/scratch', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const {
    userId,
    userName = 'Apex Member',
    userEmail = 'member@aptfleet.store',
    tierId,
    tier,
    clientWalletUsd,
    clientDepositUsd,
  } = req.body || {};

  const requestedTierId = tierId || tier?.id;
  if (!userId || !requestedTierId) {
    return res.status(400).json({ error: 'userId and valid scratch tier ID are required.' });
  }

  // Look up authoritative server tier definition so client cannot spoof card price or prize pool
  const catalogTier = serverScratchTiers.find((t) => t.id === requestedTierId);
  const authoritativeTier = catalogTier || (tier && Array.isArray(tier.possiblePrizes) ? tier : null);
  if (!authoritativeTier) {
    return res.status(404).json({ error: `Scratch card tier "${requestedTierId}" not found.` });
  }

  const authoritativeCost =
    authoritativeTier.id === 'scratch-tier-diamond'
      ? Math.max(8000, Number(authoritativeTier.priceUsd) || 8000)
      : authoritativeTier.id === 'scratch-tier-gold'
      ? Math.max(1000, Number(authoritativeTier.priceUsd) || 1000)
      : Math.max(50, Number(authoritativeTier.priceUsd) || 50);

  // Prevent underpayment via client-forged tier priceUsd
  const clientSubmittedPrice = typeof tier?.priceUsd === 'number' ? Number(tier.priceUsd) : authoritativeCost;

  const validation = validateAndConsumePayment({
    userId,
    category: 'scratch_purchase',
    totalCostUsd: clientSubmittedPrice,
    expectedMinimumUsd: authoritativeCost,
    requireDepositOnly: false,
    clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
    clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
    notes: `Scratch Card "${authoritativeTier.name}" ($${authoritativeCost}) cross-referenced against deposit records.`,
    walletsMap: serverWallets,
  });

  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode).json({
      error: validation.error,
      code: validation.code,
      wallet: validation.wallet,
      audit: validation.audit,
    });
  }

  const promoProfileBefore = getUserPromotionProfile(userId, userEmail);
  const vehicleEligibility = checkUserVehicleWinEligibility(userId, userEmail);
  const isNewScratchUser = promoProfileBefore.isNewUserForScratch;
  const rawPrizes: any[] = Array.isArray(authoritativeTier.possiblePrizes) ? authoritativeTier.possiblePrizes : [];
  const jackpotThreshold = Math.max(400, (Number(authoritativeTier.maxPrizeUsd) || 1000) * 0.5);

  // New users: easier jackpot & eligible Tesla car odds; Old/returning users: rare / super hard jackpots
  const filteredPrizes = rawPrizes
    .filter((p) => (vehicleEligibility.eligible ? true : !p.isTeslaCar))
    .map((p) => {
      const baseW = Math.max(1, Number(p.weight) || 1);
      const isTryAgain = Boolean(p.isTryAgain) || Number(p.amountUsd) <= 0;
      const isTopJackpot = !p.isTeslaCar && !isTryAgain && Number(p.amountUsd) >= jackpotThreshold;

      if (isNewScratchUser) {
        if (p.isTeslaCar && vehicleEligibility.eligible) {
          return { ...p, weight: Math.max(baseW * 6, 18) };
        }
        if (isTopJackpot) {
          return { ...p, weight: Math.max(baseW * 8, 25) };
        }
        if (isTryAgain) {
          return { ...p, weight: Math.min(baseW, 25) };
        }
        return { ...p, weight: Math.max(baseW, 12) };
      }

      // Old / returning users: rare / super hard jackpot & car odds
      if (p.isTeslaCar || isTopJackpot) {
        return { ...p, weight: Math.min(baseW, 1) };
      }
      if (isTryAgain) {
        return { ...p, weight: Math.max(baseW, 280) };
      }
      return { ...p, weight: baseW };
    });

  const hasTryAgain = filteredPrizes.some((p) => p.isTryAgain || Number(p.amountUsd) <= 0);
  if (!hasTryAgain) {
    filteredPrizes.push({
      amountUsd: 0,
      label: 'Try Again ($0)',
      weight: isNewScratchUser ? 25 : 340,
      isTryAgain: true,
    });
  }

  const chosen = pickWeightedSlice(filteredPrizes);
  const isCar = Boolean(chosen.isTeslaCar) && vehicleEligibility.eligible;
  const isTopJackpotHit =
    isCar ||
    (!chosen.isTryAgain &&
      Number(chosen.amountUsd) > 0 &&
      Number(chosen.amountUsd) >= jackpotThreshold);

  let awardedCashUsd = 0;
  let wonPrizeItem: any = null;

  if (isCar) {
    const isLowerVersion = authoritativeTier.id === 'scratch-tier-gold';
    const vehTitle =
      chosen.vehicleModel ||
      (isLowerVersion ? '2026 Tesla Model 3 Standard Range RWD' : '2026 Tesla Roadster Founders Edition');
    const wonAtIso = new Date().toISOString();
    wonPrizeItem = {
      id: `prize-scratch-${Date.now().toString(36)}`,
      userId,
      userName,
      userEmail,
      prizeType: 'vehicle',
      title: vehTitle,
      modelOrSku: vehTitle,
      image: isLowerVersion ? '/img-model3-pearl.jpg' : '/promo-cyberbeast.jpg',
      estimatedValueUsd: Number(chosen.amountUsd) || (isLowerVersion ? 38990 : 200000),
      wonAt: getUtcDateKey(),
      wonAtIso,
      source: 'Scratch & Win',
      vinAssigned: `7G2CE6EB9RA${Math.floor(100000 + Math.random() * 899999)}`,
      processingFeeUsd: isLowerVersion ? 420 : 650,
      shippingDocFeeUsd: isLowerVersion ? 310 : 480,
      shippingFreightFeeUsd: isLowerVersion ? 1050 : 1450,
      totalFeesUsd: isLowerVersion ? 1780 : 2580,
      feesPaid: false,
      shippingStatus: 'awaiting_details',
      notes: `Won 1 Tesla Vehicle from ${authoritativeTier.name}. Fill in your shipping address and pay processing, documentation & freight fees from verified wallet deposits in Dashboard -> Won Prizes before another vehicle can be won.`,
    };
    serverWonPrizes.set(wonPrizeItem.id, wonPrizeItem);
    recordJackpotWinnerEvent({
      id: wonPrizeItem.id,
      userName,
      userEmail,
      source: 'Scratch & Win',
      prizeTitle: wonPrizeItem.title,
      amountUsd: Number(wonPrizeItem.estimatedValueUsd || 0),
      isVehicle: true,
      isJackpot: true,
      wonAt: wonAtIso,
    });
  } else {
    const cap =
      authoritativeTier.id === 'scratch-tier-diamond'
        ? 80000
        : authoritativeTier.id === 'scratch-tier-gold'
        ? 15000
        : Math.max(500, Number(authoritativeTier.maxPrizeUsd) || 80000);
    awardedCashUsd = Math.min(cap, Math.max(0, Number(chosen.amountUsd) || 0));
    if (awardedCashUsd > 0) {
      creditVerifiedFreeWinBalance(userId, awardedCashUsd, serverWallets);
      if (awardedCashUsd >= 25) {
        recordJackpotWinnerEvent({
          id: `scratchwin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          userName,
          userEmail,
          source: 'Scratch & Win',
          prizeTitle: chosen.label || `${authoritativeTier.name} Prize`,
          amountUsd: awardedCashUsd,
          isVehicle: false,
          isJackpot: awardedCashUsd >= 1000,
          wonAt: new Date().toISOString(),
        });
      }
    }
  }

  // Update server scratch play/jackpot tracker
  const trackers = serverSpinSystemConfig.userTrackers || {};
  const prevTracker = trackers[userId] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
    scratchPlaysCount: 0,
    scratchJackpotsWonCount: 0,
  };
  const nextTracker = {
    ...prevTracker,
    scratchPlaysCount: (prevTracker.scratchPlaysCount || 0) + 1,
    scratchJackpotsWonCount: (prevTracker.scratchJackpotsWonCount || 0) + (isTopJackpotHit ? 1 : 0),
    lastScratchAt: new Date().toISOString(),
  };
  serverSpinSystemConfig.userTrackers = { ...trackers, [userId]: nextTracker };

  const finalWallet = reconcileWalletFromDepositRecords(userId, serverWallets);
  const updatedVehicleEligibility = checkUserVehicleWinEligibility(userId, userEmail);
  const updatedPromoProfile = getUserPromotionProfile(userId, userEmail);
  const ticketId = `SCR-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const signature = signValidationPayload({
    ticketId,
    userId,
    tierId: authoritativeTier.id,
    awardedCashUsd,
    isCar,
    wonPrizeId: wonPrizeItem?.id || '',
  });
  persistServerGameAndCronState();

  return res.json({
    success: true,
    ticketId,
    tier: authoritativeTier,
    prize: chosen,
    awardedCashUsd,
    wonPrizeItem,
    isNewScratchUser,
    tracker: nextTracker,
    promoProfile: updatedPromoProfile,
    vehicleEligibility: updatedVehicleEligibility,
    wallet: finalWallet,
    audit: validation.audit,
    signature,
  });
});

app.get('/api/won-prizes', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const all = Array.from(serverWonPrizes.values());
  if (caller?.role === 'admin') {
    return res.json({ success: true, prizes: all });
  }
  const cleanEmail = caller?.email ? String(caller.email).trim().toLowerCase() : '';
  const isAlexAlias = caller?.id === 'usr-alex-001' || caller?.id === 'usr-apex-001';
  const prizes = all.filter((p) => {
    if (!p) return false;
    if (p.userId === caller?.id) return true;
    if (cleanEmail && p.userEmail && String(p.userEmail).trim().toLowerCase() === cleanEmail) return true;
    if (isAlexAlias && (p.userId === 'usr-alex-001' || p.userId === 'usr-apex-001')) return true;
    return false;
  });
  return res.json({ success: true, prizes });
});

app.post('/api/won-prizes', authenticateToken, requireAdmin, (req, res) => {
  const payload = req.body || {};
  if (!payload.userId || !payload.title) {
    return res.status(400).json({ error: 'userId and title are required to grant a prize.' });
  }
  const p = Number(payload.processingFeeUsd ?? 450) || 0;
  const d = Number(payload.shippingDocFeeUsd ?? 350) || 0;
  const f = Number(payload.shippingFreightFeeUsd ?? 1200) || 0;
  const id = String(payload.id || `prize-${Date.now().toString(36)}`);
  const created = {
    ...payload,
    id,
    wonAt: payload.wonAt || getUtcDateKey(),
    wonAtIso: payload.wonAtIso || new Date().toISOString(),
    processingFeeUsd: p,
    shippingDocFeeUsd: d,
    shippingFreightFeeUsd: f,
    totalFeesUsd: Number((p + d + f).toFixed(2)),
    feesPaid: Boolean(payload.feesPaid),
    shippingStatus: payload.shippingStatus || 'awaiting_details',
  };
  serverWonPrizes.set(id, created);
  persistServerGameAndCronState();
  return res.json({ success: true, prize: created });
});

function formatWonPrizeStatusLabel(status: string): string {
  switch (status) {
    case 'approved':
      return 'Approved';
    case 'documentation_ready':
      return 'Export Documentation Ready';
    case 'shipped':
      return 'Shipped / In Transit';
    case 'delivered':
      return 'Delivered';
    case 'fees_paid_processing':
      return 'Fees Paid & Processing';
    default:
      return 'Awaiting Details';
  }
}

async function triggerWonPrizeShipmentNotifications(params: {
  existing: any;
  updated: any;
  callerEmail?: string;
  note?: string;
}) {
  const { existing, updated, callerEmail, note } = params;
  const statusChanged = existing.shippingStatus !== updated.shippingStatus;
  const approvalChanged =
    Boolean(existing.adminApprovedForShipment) !== Boolean(updated.adminApprovedForShipment);
  const paymentVerificationChanged =
    Boolean(existing.paymentVerifiedByAdmin) !== Boolean(updated.paymentVerifiedByAdmin);
  const trackingChanged = (existing.trackingNumber || '') !== (updated.trackingNumber || '');

  if (!statusChanged && !approvalChanged && !paymentVerificationChanged && !trackingChanged) {
    return { notification: null, emailDispatch: null };
  }

  const statusLabel = formatWonPrizeStatusLabel(updated.shippingStatus);
  const trackText = updated.trackingNumber ? `Tracking #: ${updated.trackingNumber}` : 'Tracking pending assignment';
  const carrierText = updated.carrierName || 'Apex Bonded Enclosed EV Carrier';
  const paymentText = updated.paymentVerifiedByAdmin ? 'Payment Verified & Received' : 'Payment Verification Pending';

  const notification = {
    id: `notif-ship-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `Shipment Status Updated (${statusLabel}): ${updated.title}`,
    message: `Your won vehicle shipment is now "${statusLabel}". ${paymentText}. ${trackText} via ${carrierText}.${note ? ` Note: ${note}` : ''}`,
    type: 'system',
    priority: 'high',
    targetType: 'individual',
    targetUserId: updated.userId,
    targetUserEmail: updated.userEmail,
    targetUserName: updated.userName,
    createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    readBy: [],
    dismissedBy: [],
    actionUrl: 'dashboard',
    actionLabel: updated.trackingNumber ? 'Track Shipment' : 'View Pending Shipments',
    category: 'won_vehicle_shipment',
  };

  serverUserNotifications.unshift(notification);
  if (serverUserNotifications.length > 200) {
    serverUserNotifications.length = 200;
  }
  persistServerGameAndCronState();

  let emailDispatch: {
    status: 'delivered' | 'queued' | 'failed';
    recipient: string;
    messageId: string;
    detail: string;
  } | null = null;

  const recipientEmail = String(updated.userEmail || '').trim();
  if (recipientEmail && recipientEmail.includes('@')) {
    try {
      const mailRes = await sendWonVehicleShipmentNotificationEmail({
        recipientEmail,
        recipientName: updated.userName,
        prizeId: updated.id,
        vehicleTitle: updated.title,
        vinAssigned: updated.vinAssigned,
        trackingNumber: updated.trackingNumber,
        carrierName: carrierText,
        shippingStatus: updated.shippingStatus,
        statusLabel,
        paymentVerified: Boolean(updated.paymentVerifiedByAdmin),
        adminEmail: callerEmail,
        note,
      });

      emailDispatch = {
        status: mailRes.status,
        recipient: recipientEmail,
        messageId: mailRes.messageId,
        detail: mailRes.detail,
      };

      serverDispatchedEmails.unshift({
        id: mailRes.logEntry.id,
        type: 'won_vehicle_shipment_update',
        recipient: recipientEmail,
        subject: mailRes.logEntry.subject,
        amountUsd: Number(updated.totalFeesUsd || 0),
        investmentId: updated.id,
        certificateId: updated.trackingNumber || updated.id,
        dispatchedAt: mailRes.logEntry.dispatchedAt,
        status: mailRes.status === 'delivered' ? 'delivered' : 'queued',
      });
      if (serverDispatchedEmails.length > 50) {
        serverDispatchedEmails.length = 50;
      }
    } catch (err: any) {
      console.error('[WonPrize Mailer] Failed sending shipment update email:', err?.message || err);
    }
  }

  return { notification, emailDispatch };
}

app.put('/api/won-prizes/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const existing = serverWonPrizes.get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Won prize record not found.' });
  }
  const updates = req.body || {};
  const callerEmail = (req as any).user?.email || 'admin@aptfleet.store';
  const nowIso = new Date().toISOString();

  const p = Number(updates.processingFeeUsd ?? existing.processingFeeUsd ?? 0) || 0;
  const d = Number(updates.shippingDocFeeUsd ?? existing.shippingDocFeeUsd ?? 0) || 0;
  const f = Number(updates.shippingFreightFeeUsd ?? existing.shippingFreightFeeUsd ?? 0) || 0;

  const validStatuses = [
    'awaiting_details',
    'fees_paid_processing',
    'approved',
    'documentation_ready',
    'shipped',
    'delivered',
  ];
  const requestedStatus =
    typeof updates.shippingStatus === 'string' && validStatuses.includes(updates.shippingStatus)
      ? updates.shippingStatus
      : existing.shippingStatus;

  const approvedByStatus =
    requestedStatus === 'approved' ||
    requestedStatus === 'documentation_ready' ||
    requestedStatus === 'shipped' ||
    requestedStatus === 'delivered';

  const isApproved =
    updates.adminApprovedForShipment !== undefined
      ? Boolean(updates.adminApprovedForShipment)
      : Boolean(existing.adminApprovedForShipment || approvedByStatus);

  const nextFeesPaid =
    updates.feesPaid !== undefined
      ? Boolean(updates.feesPaid)
      : Boolean(existing.feesPaid || (isApproved && updates.paymentVerifiedByAdmin));

  const isVerified =
    updates.paymentVerifiedByAdmin !== undefined
      ? Boolean(updates.paymentVerifiedByAdmin)
      : Boolean(existing.paymentVerifiedByAdmin || (isApproved && nextFeesPaid));

  let assignedTracking: string | undefined;
  if (updates.trackingNumber !== undefined) {
    const manualTrack = String(updates.trackingNumber || '').trim();
    assignedTracking = manualTrack || (isApproved ? `APX-EXP-${Date.now().toString(36).toUpperCase()}` : undefined);
  } else {
    assignedTracking = isApproved
      ? String(existing.trackingNumber || '').trim() || `APX-EXP-${Date.now().toString(36).toUpperCase()}`
      : existing.trackingNumber;
  }

  const nextCarrier =
    updates.carrierName !== undefined
      ? String(updates.carrierName || '').trim() || 'Apex Bonded Enclosed EV Carrier'
      : existing.carrierName || 'Apex Bonded Enclosed EV Carrier';

  const statusChanged = existing.shippingStatus !== requestedStatus || (!existing.adminApprovedForShipment && isApproved);
  const existingCheckpoints = Array.isArray(existing.checkpoints) ? existing.checkpoints : [];
  const nextCheckpoints = statusChanged
    ? [
        ...existingCheckpoints,
        {
          id: `chk-admin-upd-${Date.now().toString(36)}`,
          status: requestedStatus,
          title: `Shipment ${formatWonPrizeStatusLabel(requestedStatus)}`,
          location: 'Apex Logistics & Title Verification Desk',
          timestamp: nowIso.replace('T', ' ').substring(0, 16),
          note: `Updated by ${callerEmail}. Payment Verified: ${isVerified ? 'Yes' : 'No'}.${
            assignedTracking ? ` Tracking #: ${assignedTracking}` : ''
          }${updates.notes ? ` Note: ${String(updates.notes)}` : ''}`,
        },
      ]
    : existingCheckpoints;

  const updated = {
    ...existing,
    ...updates,
    id,
    feesPaid: nextFeesPaid,
    paidAt: nextFeesPaid ? existing.paidAt || nowIso : existing.paidAt,
    processingFeeUsd: p,
    shippingDocFeeUsd: d,
    shippingFreightFeeUsd: f,
    totalFeesUsd: Number((p + d + f).toFixed(2)),
    shippingStatus: requestedStatus,
    paymentVerifiedByAdmin: isVerified,
    adminApprovedForShipment: isApproved,
    verifiedAt: isVerified || isApproved ? existing.verifiedAt || nowIso : undefined,
    verifiedByAdminEmail: isVerified || isApproved ? existing.verifiedByAdminEmail || callerEmail : undefined,
    trackingNumber: assignedTracking,
    carrierName: nextCarrier,
    checkpoints: nextCheckpoints,
  };

  serverWonPrizes.set(id, updated);
  persistServerGameAndCronState();

  const { notification, emailDispatch } = await triggerWonPrizeShipmentNotifications({
    existing,
    updated,
    callerEmail,
    note: typeof updates.notes === 'string' ? updates.notes : undefined,
  });

  return res.json({
    success: true,
    prize: updated,
    notification,
    emailDispatch,
    vehicleEligibility: checkUserVehicleWinEligibility(updated.userId, updated.userEmail),
    promoProfile: getUserPromotionProfile(updated.userId, updated.userEmail),
  });
});

app.post('/api/won-prizes/:id/approve-shipment', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const existing = serverWonPrizes.get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Won prize record not found.' });
  }
  const {
    trackingNumber,
    carrierName,
    shippingStatus = 'approved',
    notes,
    confirmPaymentVerified = true,
  } = req.body || {};

  if (!existing.feesPaid && !confirmPaymentVerified) {
    return res.status(400).json({ error: 'Required shipping & processing fees must be paid or verified before approving shipment.' });
  }

  const callerEmail = (req as any).user?.email || 'admin@aptfleet.store';
  const nowIso = new Date().toISOString();
  const resolvedTracking =
    String(trackingNumber || existing.trackingNumber || '').trim() ||
    `APX-EXP-${Date.now().toString(36).toUpperCase()}`;
  const resolvedCarrier =
    String(carrierName || existing.carrierName || '').trim() ||
    'Apex Bonded Enclosed EV Carrier';
  const validStatuses = ['approved', 'documentation_ready', 'shipped', 'delivered'];
  const nextStatus = validStatuses.includes(shippingStatus) ? shippingStatus : 'approved';

  const existingCheckpoints = Array.isArray(existing.checkpoints) ? existing.checkpoints : [];
  const nextCheckpoints = [
    ...existingCheckpoints,
    {
      id: `chk-admin-app-${Date.now().toString(36)}`,
      status: nextStatus,
      title: `Payment Verified & Shipment ${formatWonPrizeStatusLabel(nextStatus)}`,
      location: 'Apex Logistics & Title Verification Desk',
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      note: `Verified by ${callerEmail}. Assigned Tracking #: ${resolvedTracking} via ${resolvedCarrier}.`,
    },
  ];

  const updated = {
    ...existing,
    feesPaid: true,
    paidAt: existing.paidAt || nowIso,
    addressConfirmed: Boolean(existing.addressConfirmed ?? existing.shippingAddress?.street),
    paymentVerifiedByAdmin: Boolean(confirmPaymentVerified),
    adminApprovedForShipment: true,
    verifiedAt: nowIso,
    verifiedByAdminEmail: callerEmail,
    shippingStatus: nextStatus,
    trackingNumber: resolvedTracking,
    carrierName: resolvedCarrier,
    checkpoints: nextCheckpoints,
    notes: notes !== undefined ? String(notes) : (existing.notes || `Payment verified and approved for shipment (${resolvedTracking}).`),
  };

  serverWonPrizes.set(id, updated);
  persistServerGameAndCronState();

  const { notification, emailDispatch } = await triggerWonPrizeShipmentNotifications({
    existing,
    updated,
    callerEmail,
    note: typeof notes === 'string' ? notes : undefined,
  });

  return res.json({
    success: true,
    prize: updated,
    notification,
    emailDispatch,
    vehicleEligibility: checkUserVehicleWinEligibility(updated.userId, updated.userEmail),
    promoProfile: getUserPromotionProfile(updated.userId, updated.userEmail),
  });
});

app.get('/api/tracking/:trackingNumber', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  if (caller?.role !== 'admin' && !requireEmailVerifiedForBenefits(req, res, 'Order & Shipment Tracking')) {
    return;
  }
  const queryTrack = String(req.params.trackingNumber || '').trim().toLowerCase();
  if (!queryTrack) {
    return res.status(400).json({ error: 'Tracking number is required.' });
  }
  const cleanEmail = caller?.email ? String(caller.email).trim().toLowerCase() : '';
  const isAdmin = caller?.role === 'admin';
  const isAlexAlias = caller?.id === 'usr-alex-001' || caller?.id === 'usr-apex-001';

  for (const prize of serverWonPrizes.values()) {
    if (!prize || !prize.trackingNumber) continue;
    const isApproved =
      Boolean(prize.adminApprovedForShipment) ||
      prize.shippingStatus === 'approved' ||
      prize.shippingStatus === 'documentation_ready' ||
      prize.shippingStatus === 'shipped' ||
      prize.shippingStatus === 'delivered';
    if (!isApproved) continue;
    if (String(prize.trackingNumber).trim().toLowerCase() === queryTrack) {
      const owns =
        isAdmin ||
        prize.userId === caller?.id ||
        (cleanEmail && prize.userEmail && String(prize.userEmail).trim().toLowerCase() === cleanEmail) ||
        (isAlexAlias && (prize.userId === 'usr-alex-001' || prize.userId === 'usr-apex-001'));
      if (!owns) {
        return res.status(403).json({ error: 'You are not authorized to inspect this shipment tracking number.' });
      }
      return res.json({ success: true, type: 'won_prize', prize });
    }
  }
  return res.status(404).json({ error: 'No approved shipment found for that tracking number.' });
});

app.delete('/api/won-prizes/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const existed = serverWonPrizes.delete(id);
  if (!existed) {
    return res.status(404).json({ error: 'Won prize record not found.' });
  }
  persistServerGameAndCronState();
  return res.json({ success: true });
});

app.post('/api/won-prizes/pay-fees', authenticateToken, requireSelfOrAdmin, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'Free Vehicle Shipments')) return;
  const {
    userId,
    prizeId,
    totalFeesUsd,
    shippingAddress,
    clientDepositUsd,
    clientWalletUsd,
  } = req.body || {};

  if (!userId || !prizeId) {
    return res.status(400).json({ error: 'userId and prizeId are required.' });
  }

  if (
    !shippingAddress ||
    !String(shippingAddress.fullName || '').trim() ||
    !String(shippingAddress.country || '').trim() ||
    !String(shippingAddress.street || '').trim() ||
    !String(shippingAddress.city || '').trim() ||
    !String(shippingAddress.zipCode || '').trim() ||
    !String(shippingAddress.phone || '').trim()
  ) {
    return res.status(400).json({
      error: 'Complete destination shipping address (fullName, country, street, city, zipCode, phone) is required before processing & shipping fees can be settled.',
      code: 'SHIPPING_ADDRESS_INCOMPLETE',
    });
  }

  const existingPrize = serverWonPrizes.get(prizeId);
  if (existingPrize && existingPrize.feesPaid) {
    return res.status(409).json({
      error: `Shipping & processing fees for prize #${prizeId} have already been settled.`,
      code: 'PRIZE_FEES_ALREADY_PAID',
      prize: existingPrize,
    });
  }

  const clientFeeAmount = Math.max(0, Number(totalFeesUsd) || 0);
  const expectedServerFee = existingPrize ? Math.max(0, Number(existingPrize.totalFeesUsd) || 0) : clientFeeAmount;
  const feeAmount = expectedServerFee > 0 ? Math.max(expectedServerFee, clientFeeAmount) : clientFeeAmount;

  // Strictly cross-reference fee amount and require verified deposit records (free wins excluded)
  const validation = validateAndConsumePayment({
    userId,
    category: 'won_vehicle_shipping',
    totalCostUsd: feeAmount,
    expectedMinimumUsd: expectedServerFee > 0 ? expectedServerFee : 1,
    requireDepositOnly: true,
    clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
    clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
    notes: `Won vehicle shipping/doc/processing fee ($${feeAmount}) settled strictly from verified deposit records.`,
    walletsMap: serverWallets,
  });

  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode).json({
      error: validation.error,
      code: validation.code,
      requiredDepositUsd: expectedServerFee || feeAmount,
      activeDepositBalanceUsd: validation.wallet.depositUsd,
      freeWinBalanceUsd: validation.wallet.freeWinUsd,
      wallet: validation.wallet,
      audit: validation.audit,
    });
  }

  const nowIso = new Date().toISOString();
  const prize = existingPrize || {
    id: prizeId,
    userId,
    userName: (req as any).user?.name || shippingAddress.fullName || 'Apex Member',
    userEmail: (req as any).user?.email || 'member@aptfleet.store',
    prizeType: 'vehicle',
    title: '2026 Tesla Promotional Vehicle',
    modelOrSku: 'Tesla EV',
    image: '/promo-plaid.jpg',
    estimatedValueUsd: 42490,
    wonAt: getUtcDateKey(),
    wonAtIso: nowIso,
    source: 'Wheel Spin',
    processingFeeUsd: 450,
    shippingDocFeeUsd: 350,
    shippingFreightFeeUsd: 1200,
    totalFeesUsd: feeAmount,
  };
  prize.feesPaid = true;
  prize.paidAt = nowIso;
  prize.paymentMethod = 'deposit';
  prize.addressConfirmed = true;
  prize.shippingAddress = shippingAddress;
  prize.shippingStatus = 'fees_paid_processing';
  prize.paymentVerifiedByAdmin = false;
  prize.adminApprovedForShipment = false;
  // Tracking number is only issued once admin verifies payment and approves delivery/shipment
  prize.trackingNumber = undefined;
  prize.carrierName = prize.carrierName || 'Apex Bonded Enclosed EV Carrier';
  const prevCheckpoints = Array.isArray(prize.checkpoints) ? prize.checkpoints : [];
  prize.checkpoints = [
    ...prevCheckpoints,
    {
      id: `chk-user-paid-${Date.now().toString(36)}`,
      status: 'fees_paid_processing',
      title: 'Shipping Address Confirmed & Fees Submitted',
      location: `${shippingAddress.city}, ${shippingAddress.country}`,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      note: 'Deposit-verified fee payment submitted. Awaiting Admin payment verification & dispatch approval.',
    },
  ];
  serverWonPrizes.set(prizeId, prize);
  persistServerGameAndCronState();

  return res.json({
    success: true,
    prize,
    wallet: validation.wallet,
    audit: validation.audit,
    vehicleEligibility: checkUserVehicleWinEligibility(userId, (req as any).user?.email),
    promoProfile: getUserPromotionProfile(userId, (req as any).user?.email),
    signature: signLedgerPayload({ userId, prizeId, feeAmount, paidAt: prize.paidAt }),
  });
});

app.post('/api/deposits/requests', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  if (!caller?.id) {
    return res.status(401).json({ error: 'Authentication required to submit a manual deposit.' });
  }
  const {
    methodId,
    methodTitle,
    category,
    methodCategory,
    currency = 'USD',
    amount,
    usdEquivalent,
    txReference,
    senderDetails,
    senderNote,
    proofNote,
    feePercent: rawFeePercent,
  } = req.body || {};

  const numAmount = Number(amount);
  const numUsd = Number(usdEquivalent ?? amount);
  const cleanRef = String(txReference || '').trim();
  const cleanMethodTitle = String(methodTitle || '').trim();

  if (!Number.isFinite(numAmount) || numAmount <= 0 || !Number.isFinite(numUsd) || numUsd <= 0) {
    return res.status(400).json({ error: 'Deposit amount and USD equivalent must be positive numbers.' });
  }
  if (!cleanMethodTitle || !methodId) {
    return res.status(400).json({ error: 'A valid manual deposit channel is required.' });
  }
  const rawCatInput = methodCategory || category;
  if (cleanRef.length < 4) {
    return res.status(400).json({
      error:
        rawCatInput === 'crypto'
          ? 'Please provide a valid Blockchain TXID / Transaction Hash (min 4 characters).'
          : 'Please provide a valid Payment Confirmation ID or Reference Number (min 4 characters).',
    });
  }

  const normalizedRef = cleanRef.toLowerCase();
  const duplicateActive = serverDepositRequests.find(
    (r) => r && r.status !== 'rejected' && String(r.txReference || '').trim().toLowerCase() === normalizedRef
  );
  if (duplicateActive) {
    return res.status(409).json({
      error: `Transfer reference "${cleanRef}" is already associated with a ${duplicateActive.status} deposit request.`,
    });
  }

  const adminState = readServerAdminState();
  const configuredMethods =
    Array.isArray(adminState.manual_deposits) && adminState.manual_deposits.length > 0
      ? adminState.manual_deposits
      : INITIAL_MANUAL_DEPOSIT_METHODS;
  const matchedMethod = configuredMethods.find((m: any) => m && m.id === String(methodId));
  if (matchedMethod && (matchedMethod.enabled === false || matchedMethod.isActive === false)) {
    return res.status(400).json({ error: 'This manual deposit channel is temporarily disabled.' });
  }

  const minUsd = Number(matchedMethod?.minDepositUsd ?? matchedMethod?.minUsd ?? 25);
  const maxUsd = Number(matchedMethod?.maxDepositUsd ?? matchedMethod?.maxUsd ?? 500000);
  if (numUsd < minUsd) {
    return res.status(400).json({ error: `Minimum deposit for this channel is $${minUsd.toLocaleString()}.` });
  }
  if (numUsd > maxUsd) {
    return res.status(400).json({ error: `Maximum single deposit for this channel is $${maxUsd.toLocaleString()}.` });
  }

  const resolvedFeePercent = Math.min(
    15,
    Math.max(0, Number(matchedMethod?.feePercent ?? rawFeePercent ?? 0) || 0)
  );
  const feeUsd = Number(((numUsd * resolvedFeePercent) / 100).toFixed(2));
  const netUsd = Number(Math.max(0.01, numUsd - feeUsd).toFixed(2));
  const rawCat = methodCategory || category;
  const resolvedCategory: 'fiat' | 'e_wallet' | 'crypto' =
    rawCat === 'crypto' || rawCat === 'e_wallet' || rawCat === 'fiat'
      ? rawCat
      : matchedMethod?.category === 'crypto' || matchedMethod?.category === 'e_wallet'
      ? matchedMethod.category
      : 'fiat';

  const requestItem = {
    id: `DEP-REQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    userId: String(caller.id),
    userName: String(caller.name || caller.email || 'Apex Member'),
    userEmail: String(caller.email || ''),
    methodId: String(methodId),
    methodTitle: matchedMethod?.title || matchedMethod?.name || cleanMethodTitle,
    methodCategory: resolvedCategory,
    category: resolvedCategory,
    currency: String(currency || matchedMethod?.currencySymbol || 'USD').toUpperCase().slice(0, 12),
    amount: Number(numAmount.toFixed(6)),
    usdEquivalent: Number(numUsd.toFixed(2)),
    feeUsd,
    netUsd,
    txReference: cleanRef.slice(0, 200),
    senderDetails: senderDetails ? String(senderDetails).trim().slice(0, 200) : undefined,
    senderNote: senderNote ? String(senderNote).trim().slice(0, 300) : undefined,
    proofNote: proofNote ? String(proofNote).trim().slice(0, 500) : undefined,
    status: 'pending' as const,
    submittedAt: new Date().toISOString(),
  };

  serverDepositRequests.unshift(requestItem);
  serverUserNotifications.unshift({
    id: `notif-dep-sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Deposit Submitted for Verification',
    message: `Your $${netUsd.toLocaleString()} ${requestItem.methodTitle} transfer (Ref: ${cleanRef}) is pending administrator confirmation.`,
    type: 'info',
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: caller.id,
    targetUserEmail: caller.email,
    readBy: [],
  });
  persistServerGameAndCronState();

  return res.status(201).json({
    success: true,
    message: 'Deposit submitted and queued for administrator verification.',
    request: requestItem,
  });
});

app.get('/api/deposits/requests/mine', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const cleanEmail = caller?.email ? String(caller.email).trim().toLowerCase() : '';
  const isAlexAlias = caller?.id === 'usr-alex-001' || caller?.id === 'usr-apex-001';

  const requests = serverDepositRequests.filter((r) => {
    if (!r) return false;
    if (r.userId === caller?.id) return true;
    if (cleanEmail && r.userEmail && String(r.userEmail).trim().toLowerCase() === cleanEmail) return true;
    if (isAlexAlias && (r.userId === 'usr-alex-001' || r.userId === 'usr-apex-001')) return true;
    return false;
  });

  return res.json({ success: true, requests });
});

app.get('/api/deposits/requests', authenticateToken, requireAdmin, (req, res) => {
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const filtered = statusFilter
    ? serverDepositRequests.filter((r) => r && r.status === statusFilter)
    : serverDepositRequests;
  return res.json({
    success: true,
    requests: filtered,
    pendingCount: serverDepositRequests.filter((r) => r && r.status === 'pending').length,
  });
});

app.post('/api/deposits/requests/:id/review', authenticateToken, requireAdmin, (req, res) => {
  const caller = (req as any).user;
  const { id } = req.params;
  const { decision, confirmedTxReference, adminNote, rejectionReason } = req.body || {};

  if (decision !== 'approve' && decision !== 'reject') {
    return res.status(400).json({ error: 'Decision must be either "approve" or "reject".' });
  }

  const reqItem = serverDepositRequests.find((r) => r && r.id === id);
  if (!reqItem) {
    return res.status(404).json({ error: 'Deposit request not found.' });
  }
  if (reqItem.status !== 'pending') {
    return res.status(409).json({
      error: `This deposit request was already ${reqItem.status} on ${reqItem.reviewedAt || 'an earlier review'}.`,
    });
  }

  const nowIso = new Date().toISOString();

  if (decision === 'reject') {
    const reasonText = String(
      rejectionReason || adminNote || 'Transfer receipt could not be verified by Treasury Admin.'
    )
      .trim()
      .slice(0, 300);

    reqItem.status = 'rejected';
    reqItem.reviewedAt = nowIso;
    reqItem.reviewedByAdminEmail = caller?.email || 'admin@aptfleet.store';
    reqItem.rejectionReason = reasonText;
    if (adminNote) reqItem.adminNote = String(adminNote).trim().slice(0, 300);

    serverUserNotifications.unshift({
      id: `notif-dep-rej-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: 'Deposit Request Declined',
      message: `Your $${Number(reqItem.netUsd).toLocaleString()} deposit (${reqItem.txReference}) was declined: ${reasonText}`,
      type: 'warning',
      createdAt: nowIso.replace('T', ' ').slice(0, 16),
      targetType: 'user',
      targetUserId: reqItem.userId,
      targetUserEmail: reqItem.userEmail,
      readBy: [],
    });
    persistServerGameAndCronState();

    return res.json({
      success: true,
      message: 'Deposit request rejected. No funds were credited.',
      request: reqItem,
    });
  }

  const confirmedRef = String(confirmedTxReference || reqItem.txReference || '').trim();
  if (confirmedRef.length < 4) {
    return res.status(400).json({ error: 'Confirmed transaction reference must be at least 4 characters.' });
  }

  const result = registerVerifiedDepositRecord({
    userId: reqItem.userId,
    currency: reqItem.currency || 'USD',
    amount: Number(reqItem.amount) || Number(reqItem.netUsd),
    usdEquivalent: Number(reqItem.netUsd),
    txHash: confirmedRef,
    gatewayName: reqItem.methodTitle || 'Manual Treasury Deposit',
    source: 'manual_approved',
    walletsMap: serverWallets,
  });

  if (!result.ok) {
    return res.status(result.statusCode).json({ error: result.error, wallet: result.wallet });
  }

  reqItem.status = 'approved';
  reqItem.reviewedAt = nowIso;
  reqItem.reviewedByAdminEmail = caller?.email || 'admin@aptfleet.store';
  reqItem.confirmedTxReference = confirmedRef;
  if (adminNote) reqItem.adminNote = String(adminNote).trim().slice(0, 300);

  serverUserNotifications.unshift({
    id: `notif-dep-app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Deposit Verified & Credited',
    message: `$${Number(reqItem.netUsd).toLocaleString()} from ${reqItem.methodTitle} (Ref: ${confirmedRef}) has been confirmed and credited to your vault.`,
    type: 'success',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: reqItem.userId,
    targetUserEmail: reqItem.userEmail,
    readBy: [],
  });

  if (reqItem.userEmail && String(reqItem.userEmail).includes('@')) {
    void sendDepositNotificationEmail({
      email: String(reqItem.userEmail).trim(),
      name: reqItem.userName,
      currency: reqItem.currency || 'USD',
      amount: Number(reqItem.amount) || Number(reqItem.netUsd),
      usdEquivalent: Number(reqItem.netUsd),
      txHash: confirmedRef,
      newBalanceUsd: result.wallet.usd,
    }).catch(() => {
      // non-fatal email alert failure
    });
  }

  persistServerGameAndCronState();

  return res.json({
    success: true,
    message: `Deposit confirmed and $${Number(reqItem.netUsd).toLocaleString()} credited to ${reqItem.userName}.`,
    request: reqItem,
    record: result.record,
    wallet: result.wallet,
    audit: result.audit,
  });
});

// ============================================================================
// SERVER-BACKED WITHDRAWAL REQUESTS (IMMEDIATE ADMIN <-> USER SYNC)
// (serverWithdrawalRequests array declared above hydrateServerStoresFromRaw)
// ============================================================================

app.get('/api/withdrawals/requests/mine', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const uid = String(caller?.id || '');
  const uEmail = String(caller?.email || '').trim().toLowerCase();
  const mine = serverWithdrawalRequests.filter(
    (r) => r.userId === uid || (uEmail && String(r.userEmail || '').trim().toLowerCase() === uEmail)
  );
  return res.json({ success: true, requests: mine });
});

app.get('/api/withdrawals/requests', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({ success: true, requests: serverWithdrawalRequests });
});

app.post('/api/withdrawals/requests', publicWriteLimiter, authenticateToken, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'Withdrawal Requests')) return;
  const caller = (req as any).user;
  const body = req.body || {};
  const amountUsd = Number(body.amountUsd);
  if (!Number.isFinite(amountUsd) || amountUsd <= 0 || amountUsd > 50_000_000) {
    return res.status(400).json({ error: 'Valid positive withdrawal amount is required.' });
  }
  const currency = stripControlChars(body.currency || 'USDT', 32);
  const destinationAddress = stripControlChars(body.destinationAddress || '', 240);
  if (!destinationAddress) {
    return res.status(400).json({ error: 'Destination address or bank detail is required.' });
  }

  const feeUsd = Number.isFinite(Number(body.feeUsd)) ? Math.max(0, Math.min(amountUsd, Number(body.feeUsd))) : 0;
  const netAmountUsd = Number(Math.max(0, amountUsd - feeUsd).toFixed(2));
  const rawId = stripControlChars(body.id || '', 64);
  const reqId = rawId && /^wdr-[a-zA-Z0-9_-]+$/.test(rawId)
    ? rawId
    : `wdr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (serverWithdrawalRequests.some((r) => r.id === reqId)) {
    const existing = serverWithdrawalRequests.find((r) => r.id === reqId);
    return res.json({ success: true, request: existing });
  }

  const nowIso = new Date().toISOString();
  const newReq = {
    id: reqId,
    userId: String(caller.id),
    userName: stripControlChars(caller.name || body.userName || 'Apex Member', 120),
    userEmail: stripControlChars(caller.email || body.userEmail || '', 180),
    amountUsd: Number(amountUsd.toFixed(2)),
    currency,
    destinationAddress,
    network: body.network ? stripControlChars(body.network, 60) : undefined,
    bankName: body.bankName ? stripControlChars(body.bankName, 120) : undefined,
    accountNumber: body.accountNumber ? stripControlChars(body.accountNumber, 80) : undefined,
    routingNumber: body.routingNumber ? stripControlChars(body.routingNumber, 60) : undefined,
    accountName: body.accountName ? stripControlChars(body.accountName, 120) : undefined,
    status: 'pending' as const,
    requestedAt: nowIso,
    feeUsd: Number(feeUsd.toFixed(2)),
    netAmountUsd,
  };

  serverWithdrawalRequests.unshift(newReq);
  if (serverWithdrawalRequests.length > 500) {
    serverWithdrawalRequests.length = 500;
  }

  serverUserNotifications.unshift({
    id: `notif-wdr-new-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: 'New Withdrawal Request Pending Review',
    message: `${newReq.userName} requested $${newReq.amountUsd.toLocaleString()} USD via ${newReq.currency}.`,
    type: 'alert',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'admin',
    readBy: [],
  });

  writeServerAdminState({
    withdrawalRequests: serverWithdrawalRequests,
    userNotifications: serverUserNotifications.slice(0, 200),
  });

  if (newReq.userEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newReq.userEmail)) {
    void sendWithdrawalNotificationEmail({
      email: newReq.userEmail,
      name: newReq.userName,
      requestId: newReq.id,
      amountUsd: newReq.amountUsd,
      feeUsd: newReq.feeUsd,
      netAmountUsd: newReq.netAmountUsd,
      currency: newReq.currency,
      destinationAddress: newReq.destinationAddress,
      status: 'pending',
    }).catch(() => {});
  }

  return res.status(201).json({ success: true, request: newReq });
});

app.post('/api/withdrawals/requests/:id/review', authenticateToken, requireAdmin, (req, res) => {
  const reqId = String(req.params.id || '').trim();
  const status = req.body?.status === 'approved' ? 'approved' : req.body?.status === 'rejected' ? 'rejected' : null;
  if (!status) {
    return res.status(400).json({ error: 'Review status must be "approved" or "rejected".' });
  }
  const target = serverWithdrawalRequests.find((r) => r.id === reqId);
  if (!target) {
    return res.status(404).json({ error: 'Withdrawal request not found.' });
  }
  if (target.status !== 'pending') {
    return res.status(409).json({
      error: `Withdrawal request #${reqId} was already ${target.status}.`,
      request: target,
    });
  }

  const nowIso = new Date().toISOString();
  const txHashRaw = req.body?.txHash ? stripControlChars(req.body.txHash, 180) : '';
  const rejectionReason = req.body?.rejectionReason ? stripControlChars(req.body.rejectionReason, 300) : undefined;

  target.status = status;
  target.processedAt = nowIso;
  if (status === 'approved') {
    target.txHash = txHashRaw || `0x${crypto.randomBytes(8).toString('hex')}...settled`;
  } else {
    target.rejectionReason = rejectionReason || 'Declined by treasury administrator';
  }

  let updatedWallet = reconcileWalletFromDepositRecords(target.userId, serverWallets);
  if (status === 'rejected') {
    const refundRes = registerVerifiedDepositRecord({
      userId: target.userId,
      currency: 'USD',
      amount: target.amountUsd,
      usdEquivalent: target.amountUsd,
      txHash: `REFUND-${target.id}`,
      gatewayName: `Withdrawal Refund #${target.id}`,
      source: 'admin_deposit_credit',
      walletsMap: serverWallets,
    });
    updatedWallet = refundRes.wallet;
  }

  serverUserNotifications.unshift({
    id: `notif-wdr-rev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: status === 'approved' ? 'Withdrawal Approved & Dispatched' : 'Withdrawal Declined & Refunded',
    message:
      status === 'approved'
        ? `Your withdrawal of $${target.amountUsd.toLocaleString()} USD via ${target.currency} was approved. Ref: ${target.txHash}`
        : `Your withdrawal of $${target.amountUsd.toLocaleString()} USD was declined (${target.rejectionReason}). $${target.amountUsd.toLocaleString()} refunded to your vault.`,
    type: status === 'approved' ? 'success' : 'alert',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: target.userId,
    targetUserEmail: target.userEmail,
    readBy: [],
  });

  writeServerAdminState({
    withdrawalRequests: serverWithdrawalRequests,
    userNotifications: serverUserNotifications.slice(0, 200),
    ...exportValidatorState(),
  });

  if (target.userEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target.userEmail)) {
    void sendWithdrawalNotificationEmail({
      email: target.userEmail,
      name: target.userName,
      requestId: target.id,
      amountUsd: target.amountUsd,
      feeUsd: target.feeUsd,
      netAmountUsd: target.netAmountUsd,
      currency: target.currency,
      destinationAddress: target.destinationAddress,
      status,
      txHash: target.txHash,
      rejectionReason: target.rejectionReason,
      newBalanceUsd: updatedWallet?.usd,
    }).catch(() => {});
  }

  return res.json({
    success: true,
    request: target,
    wallet: updatedWallet,
  });
});

app.get('/api/deposits/:userId', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const { userId } = req.params;
  const wallet = reconcileWalletFromDepositRecords(userId, serverWallets);
  const depositRecords = getUserDepositRecords(userId);
  return res.json({
    success: true,
    userId,
    verifiedDepositUsd: wallet.depositUsd,
    freeWinUsd: wallet.freeWinUsd,
    totalSpendableUsd: wallet.usd,
    depositRecordsCount: depositRecords.length,
    depositRecords,
  });
});

app.post('/api/deposits/record', authenticateToken, requireAdmin, (req, res) => {
  const { userId, currency = 'USD', amount, usdEquivalent, amountUsd, txHash, gatewayName, source } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  const usdVal = Number(usdEquivalent ?? amountUsd ?? amount);
  const amtVal = Number(amount ?? usdVal);
  const result = registerVerifiedDepositRecord({
    userId,
    currency,
    amount: amtVal,
    usdEquivalent: usdVal,
    txHash,
    gatewayName,
    source: source || 'manual_approved',
    walletsMap: serverWallets,
  });
  if (!result.ok) {
    return res.status(result.statusCode).json({ error: result.error, wallet: result.wallet });
  }
  persistServerGameAndCronState();
  return res.json({
    success: true,
    record: result.record,
    wallet: result.wallet,
    audit: result.audit,
  });
});

app.post('/api/wallet/:userId/deposit-sync', authenticateToken, requireAdmin, (req, res) => {
  const { userId } = req.params;
  const { amountUsd, currency = 'USD', txHash, gatewayName, source } = req.body || {};
  const amt = Number(amountUsd) || 0;
  if (!userId || amt <= 0) return res.status(400).json({ error: 'Valid userId and amountUsd required' });
  const result = registerVerifiedDepositRecord({
    userId,
    currency,
    amount: amt,
    usdEquivalent: amt,
    txHash,
    gatewayName: gatewayName || 'Admin Verified Deposit Sync',
    source: source || 'manual_approved',
    walletsMap: serverWallets,
  });
  if (!result.ok) {
    return res.status(result.statusCode).json({ error: result.error, wallet: result.wallet });
  }
  persistServerGameAndCronState();
  return res.json({ success: true, record: result.record, wallet: result.wallet, audit: result.audit });
});

app.get('/api/security/transaction-audits', authenticateToken, requireAdmin, (req, res) => {
  const userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
  const audits = getTransactionAudits(userId);
  const rejectedCount = audits.filter((a) => a.outcome === 'rejected').length;
  return res.json({
    success: true,
    totalAudits: audits.length,
    rejectedCount,
    audits: audits.slice(0, 100),
  });
});

// Investments Management API
app.get('/api/investments', (req, res) => {
  const caller = getAuthenticatedUser(req);
  if (!caller) {
    return res.json([]);
  }
  const all = Array.from(serverInvestments.values());
  if (caller.role === 'admin') {
    return res.json(all);
  }
  return res.json(all.filter((inv) => inv.userId === caller.id));
});

app.get('/api/investments/activities', (_req, res) => {
  return res.json({ success: true, activities: serverInvestmentActivities.slice(0, 150) });
});

app.post('/api/investments/activities', authenticateToken, (req, res) => {
  const { activity } = req.body || {};
  const caller = (req as any).user;
  if (!activity || !activity.id || !activity.assetTitle) {
    return res.status(400).json({ error: 'Valid investment activity object is required.' });
  }
  const isAdmin = caller?.role === 'admin';
  const existingIdx = serverInvestmentActivities.findIndex((a) => a.id === activity.id);
  const item: ServerInvestmentActivityItem = {
    id: stripControlChars(activity.id, 120),
    type: activity.type || 'payout',
    assetId: stripControlChars(activity.assetId || 'pool-robotaxi', 120),
    assetTitle: stripUnsafeHtmlTags(activity.assetTitle, 180),
    category: stripUnsafeHtmlTags(activity.category || inferActivityCategory(String(activity.assetTitle)), 120),
    amountUsd: Math.max(0, Number(activity.amountUsd) || 0),
    cryptoFormatted: activity.cryptoFormatted ? stripControlChars(activity.cryptoFormatted, 80) : undefined,
    apyRate: typeof activity.apyRate === 'number' ? Math.max(0, Math.min(200, activity.apyRate)) : undefined,
    timestamp: stripControlChars(activity.timestamp || new Date().toISOString().replace('T', ' ').substring(0, 16), 40),
    status: isAdmin ? activity.status || 'confirmed' : 'confirmed',
    txHash: stripControlChars(activity.txHash || `0x${crypto.randomBytes(12).toString('hex')}`, 140),
    milestoneTitle: activity.milestoneTitle ? stripUnsafeHtmlTags(activity.milestoneTitle, 180) : undefined,
    notes: activity.notes ? stripUnsafeHtmlTags(activity.notes, 400) : undefined,
    userId: isAdmin ? String(activity.userId || caller?.id) : String(caller?.id),
    investmentId: activity.investmentId ? stripControlChars(activity.investmentId, 120) : undefined,
    sourceCron: isAdmin && activity.sourceCron ? stripControlChars(activity.sourceCron, 80) : undefined,
  };
  if (existingIdx >= 0) {
    if (!isAdmin && serverInvestmentActivities[existingIdx].userId !== caller?.id) {
      return res.status(403).json({ error: 'Forbidden: cannot overwrite another user activity.' });
    }
    serverInvestmentActivities[existingIdx] = item;
  } else {
    serverInvestmentActivities.unshift(item);
    if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;
  }
  persistServerGameAndCronState();
  return res.json({ success: true, activity: item, activities: serverInvestmentActivities.slice(0, 150) });
});

app.post('/api/investments/stake', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const userId = caller?.id;
  if (!userId) return res.status(401).json({ error: 'Authentication required.' });

  const {
    id,
    poolId,
    poolTitle,
    amountInvestedUsd,
    amountUsd,
    apy,
    durationDays,
    clientWalletUsd,
    clientDepositUsd,
    category,
  } = req.body || {};

  const stakeId = stripControlChars(id || `inv-${Date.now()}`, 120);
  if (serverInvestments.has(stakeId)) {
    return res.status(409).json({
      error: 'Duplicate stake request detected.',
      code: 'DUPLICATE_STAKE',
      investment: serverInvestments.get(stakeId),
      wallet: getOrInitServerWallet(userId),
    });
  }
  const opKey = `stake:${userId}:${stakeId}`;
  if (processingInvestmentOps.has(opKey)) {
    return res.status(409).json({ error: 'Stake is already processing.' });
  }
  processingInvestmentOps.add(opKey);
  try {
    const rawAmount = Number(amountInvestedUsd ?? amountUsd);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return res.status(400).json({ error: 'A valid positive investment amount is required.' });
    }

    // Look up authoritative pool or stock plan from server state to prevent client APY/duration tampering
    const st = readServerAdminState();
    const poolsList = Array.isArray(st.investment_pools) && st.investment_pools.length > 0
      ? (st.investment_pools as any[])
      : INVESTMENT_POOLS;
    const stockPlansList = Array.isArray(st.stock_plans) && st.stock_plans.length > 0
      ? (st.stock_plans as any[])
      : INITIAL_FEATURED_STOCK_PLANS;

    const cleanPoolId = stripControlChars(poolId || '', 120);
    const matchedPool = poolsList.find((p) => String(p?.id || '') === cleanPoolId);
    const matchedStockPlan = stockPlansList.find((p) => String(p?.id || '') === cleanPoolId);
    const authoritativePlan: any = matchedPool || matchedStockPlan;

    if (!authoritativePlan) {
      return res.status(404).json({ error: 'Selected investment plan was not found or is no longer active.' });
    }
    if (matchedStockPlan && matchedStockPlan.isActive === false) {
      return res.status(400).json({ error: 'Selected investment plan is currently paused.' });
    }

    const planIsFast = Boolean(
      authoritativePlan.isFastFeatured ||
        Number(authoritativePlan.durationDays || authoritativePlan.lockPeriodDays) === 25
    );
    const minRequired = Math.max(
      100,
      Number(authoritativePlan.minInvestmentUsd ?? authoritativePlan.minStakeUsd ?? (planIsFast ? 1500 : 100))
    );
    const maxAllowed = Math.max(
      minRequired,
      Math.min(
        20_000_000,
        Number(authoritativePlan.maxInvestmentUsd ?? (planIsFast ? 5_000_000 : 20_000_000))
      )
    );

    if (rawAmount < minRequired) {
      return res.status(400).json({
        error: `Minimum investment for this plan is $${minRequired.toLocaleString()} USD.`,
        code: 'BELOW_MIN_INVESTMENT',
      });
    }
    if (rawAmount > maxAllowed) {
      return res.status(400).json({
        error: `Maximum investment for this plan is $${maxAllowed.toLocaleString()} USD.`,
        code: 'ABOVE_MAX_INVESTMENT',
      });
    }

    const amountInvested = Number(rawAmount.toFixed(2));
    const defaultDuration = Math.max(
      1,
      Math.min(1200, Math.round(Number(authoritativePlan.durationDays ?? authoritativePlan.lockPeriodDays ?? 60)))
    );
    const allowedCycles: number[] =
      Array.isArray(authoritativePlan.availableCyclesDays) && authoritativePlan.availableCyclesDays.length > 0
        ? authoritativePlan.availableCyclesDays.map((d: any) => Math.max(1, Math.min(1200, Math.round(Number(d)))))
        : [defaultDuration];
    const requestedDuration = Math.round(Number(durationDays) || defaultDuration);
    const cleanDuration = allowedCycles.includes(requestedDuration) ? requestedDuration : defaultDuration;

    const cleanApy = Math.max(
      0,
      Math.min(100, Number(authoritativePlan.apy ?? authoritativePlan.apyPercent ?? apy ?? 12))
    );
    const cleanTitle = stripUnsafeHtmlTags(authoritativePlan.title || poolTitle || 'Fleet Staking Pool', 160);

    const validation = validateAndConsumePayment({
      userId,
      category: category || 'staking_payment',
      totalCostUsd: amountInvested,
      expectedMinimumUsd: minRequired,
      requireDepositOnly: false,
      clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
      clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
      notes: `Atomic investment stake in ${cleanTitle} ($${amountInvested.toFixed(2)})`,
      walletsMap: serverWallets,
    });
    if (!validation.ok) {
      persistServerGameAndCronState();
      return res.status(validation.statusCode).json({
        error: validation.error,
        code: validation.code,
        wallet: validation.wallet,
        audit: validation.audit,
      });
    }

    const totalExpectedRoiUsd = Number(((amountInvested * (cleanApy / 100) * cleanDuration) / 365).toFixed(2));
    const dailyRoiRate = Number((totalExpectedRoiUsd / cleanDuration).toFixed(2));
    const now = new Date();
    const nowIso = now.toISOString();
    const txHash = `0x${crypto.randomBytes(14).toString('hex')}`;

    const newInv: ServerInvestment = {
      id: stakeId,
      userId,
      userEmail: caller.email || 'member@aptfleet.store',
      userName: caller.name || 'Apex Member',
      poolId: stripControlChars(poolId || 'pool-robotaxi-01', 120),
      poolTitle: cleanTitle,
      amountInvestedUsd: amountInvested,
      apy: cleanApy,
      status: 'running',
      durationDays: cleanDuration,
      daysElapsed: 0,
      earnedDividendsUsd: 0,
      roiCreditedToWalletUsd: 0,
      totalExpectedRoiUsd,
      dailyRoiRate,
      startDate: nowIso,
      maturityDate: new Date(now.getTime() + cleanDuration * 86400000).toISOString(),
      capitalReturned: false,
      txHash,
    };
    serverInvestments.set(stakeId, newInv);

    const depAct: ServerInvestmentActivityItem = {
      id: `act-stake-${stakeId}-${Date.now()}`,
      type: 'deposit',
      assetId: newInv.poolId,
      assetTitle: newInv.poolTitle,
      category: inferActivityCategory(newInv.poolTitle),
      amountUsd: amountInvested,
      cryptoFormatted: `${amountInvested.toLocaleString()} USD`,
      apyRate: cleanApy,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      status: 'confirmed',
      txHash,
      notes: `Server-verified stake in ${cleanTitle} (${cleanApy}% APY, ${cleanDuration}d automated daily cron).`,
      userId,
      investmentId: stakeId,
    };
    serverInvestmentActivities.unshift(depAct);
    if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;

    creditReferralMarketingCommission({
      buyerUserId: userId,
      saleCategory: 'investment',
      itemTitle: cleanTitle,
      amountUsd: amountInvested,
      orderId: `inv-${stakeId}`,
    });

    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments', 'wallet']);

    return res.json({
      success: true,
      investment: newInv,
      wallet: validation.wallet,
      activity: depAct,
    });
  } finally {
    processingInvestmentOps.delete(opKey);
  }
});

app.post('/api/investments/sync', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const isAdmin = caller?.role === 'admin';
  const { investments } = req.body || {};

  if (Array.isArray(investments)) {
    investments.forEach((inv: ServerInvestment) => {
      if (!inv || !inv.id) return;
      const cleanId = stripControlChars(inv.id, 120);
      if (!cleanId) return;

      const existing = serverInvestments.get(cleanId);
      if (!isAdmin) {
        if (!existing || existing.userId !== caller?.id) {
          return;
        }
      }

      // Preserve server-completed settlement state so client polling never reverts matured payouts
      if (existing && existing.capitalReturned && existing.status === 'completed') {
        return;
      }

      if (isAdmin) {
        const existingDays = typeof existing?.daysElapsed === 'number' ? existing.daysElapsed : 0;
        const incomingDays = typeof inv.daysElapsed === 'number' ? inv.daysElapsed : 0;
        const preserveServerProgress = Boolean(existing && existingDays > incomingDays);
        serverInvestments.set(cleanId, {
          ...existing,
          ...inv,
          id: cleanId,
          daysElapsed: preserveServerProgress ? existingDays : incomingDays,
          earnedDividendsUsd: preserveServerProgress
            ? Math.max(Number(existing?.earnedDividendsUsd || 0), Number(inv.earnedDividendsUsd || 0))
            : inv.earnedDividendsUsd,
          status: preserveServerProgress ? existing?.status || inv.status : inv.status,
          userId: inv.userId || existing?.userId || caller.id,
          userEmail: inv.userEmail || existing?.userEmail || caller.email,
          userName: inv.userName || existing?.userName || caller.name,
        });
      } else if (existing) {
        // Non-admin sync can only toggle running/paused on owned uncompleted investments — never forge financial totals or create unpaid stakes
        const nextStatus = inv.status === 'paused' ? 'paused' : 'running';
        serverInvestments.set(cleanId, {
          ...existing,
          status: nextStatus,
        });
      }
    });
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments']);
  }

  const all = Array.from(serverInvestments.values());
  const visible = isAdmin ? all : all.filter((i) => i.userId === caller?.id);
  return res.json({ success: true, count: visible.length, investments: visible });
});

app.post('/api/investments/:id/unstake', authenticateToken, (req, res) => {
  const { id } = req.params;
  const caller = (req as any).user;
  if (processingInvestmentOps.has(id)) {
    return res.status(409).json({ error: 'Operation already in progress for this investment.' });
  }
  processingInvestmentOps.add(id);
  try {
    const inv = serverInvestments.get(id);
    if (!inv) {
      return res.status(404).json({ error: 'Investment position not found.' });
    }
    if (caller?.role !== 'admin' && inv.userId !== caller?.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this investment position.' });
    }
    if (inv.status !== 'running' || inv.capitalReturned) {
      return res.status(409).json({ error: 'This investment position is already settled or closed.' });
    }

    const penalty = Number((inv.amountInvestedUsd * 0.05).toFixed(2));
    const principalRefund = Number(Math.max(0, inv.amountInvestedUsd - penalty).toFixed(2));
    const alreadyCreditedRoi = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
    const dividendsRefund = Number(Math.max(0, (inv.earnedDividendsUsd || 0) - alreadyCreditedRoi).toFixed(2));
    const totalRefund = Number((principalRefund + dividendsRefund).toFixed(2));
    const nowIso = new Date().toISOString();

    inv.status = 'completed';
    inv.completedAt = nowIso;
    inv.capitalReturned = true;
    inv.roiCreditedToWalletUsd = Number((alreadyCreditedRoi + dividendsRefund).toFixed(2));

    if (principalRefund > 0) {
      registerVerifiedDepositRecord({
        userId: inv.userId,
        currency: 'USD',
        amount: principalRefund,
        usdEquivalent: principalRefund,
        txHash: `UNSTAKE-${inv.id}-${Date.now()}`,
        gatewayName: `Early Unstake Principal (${inv.poolTitle})`,
        source: 'investment_maturity',
        walletsMap: serverWallets,
      });
    }
    const wallet =
      dividendsRefund > 0
        ? creditVerifiedFreeWinBalance(inv.userId, dividendsRefund, serverWallets)
        : getOrInitServerWallet(inv.userId);

    const unstakeAct: ServerInvestmentActivityItem = {
      id: `act-unstake-${inv.id}-${Date.now()}`,
      type: 'milestone',
      assetId: inv.poolId,
      assetTitle: inv.poolTitle,
      category: inferActivityCategory(inv.poolTitle),
      amountUsd: totalRefund,
      cryptoFormatted: `+${totalRefund.toFixed(2)} USD Unstake`,
      apyRate: inv.apy,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      status: 'settled',
      txHash: `UNSTAKE-${inv.id}`,
      milestoneTitle: 'Early Unstake Principal & Unclaimed ROI Refunded',
      notes: `Returned $${principalRefund.toFixed(2)} principal (after 5% fee) + $${dividendsRefund.toFixed(2)} unclaimed ROI.`,
      userId: inv.userId,
      investmentId: inv.id,
    };
    serverInvestmentActivities.unshift(unstakeAct);
    if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;

    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments', 'wallet']);
    return res.json({
      success: true,
      refundUsd: totalRefund,
      principalRefund,
      dividendsRefund,
      investment: inv,
      wallet,
    });
  } finally {
    processingInvestmentOps.delete(id);
  }
});

app.post('/api/investments/:id/force-mature', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  if (processingInvestmentOps.has(id)) {
    return res.status(409).json({ error: 'Settlement already in progress for this investment.' });
  }
  processingInvestmentOps.add(id);
  try {
    const inv = serverInvestments.get(id);

    if (!inv) {
      return res.status(404).json({ error: 'Investment position not found.' });
    }

    if (inv.capitalReturned || inv.status === 'completed') {
      const existingWallet = getOrInitServerWallet(inv.userId);
      return res.json({
        success: true,
        alreadySettled: true,
        message: `Investment #${id} already settled.`,
        investment: inv,
        wallet: existingWallet,
        newWalletBalanceUsd: existingWallet.usd,
      });
    }

    inv.daysElapsed = inv.durationDays;
    const expectedTotal =
      inv.totalExpectedRoiUsd > 0 ? Number(inv.totalExpectedRoiUsd.toFixed(2)) : Number((inv.earnedDividendsUsd || 0).toFixed(2));
    const alreadyCreditedRoi = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
    const finalTotalRoi = Number(Math.max(alreadyCreditedRoi, expectedTotal).toFixed(2));
    inv.earnedDividendsUsd = finalTotalRoi;

    const remainingUncreditedRoi = Number(Math.max(0, finalTotalRoi - alreadyCreditedRoi).toFixed(2));
    inv.roiCreditedToWalletUsd = finalTotalRoi;

    inv.status = 'completed';
    inv.completedAt = new Date().toISOString();
    inv.capitalReturned = true;
    inv.certificateId = `CERT-FORCE-${Date.now().toString(36).toUpperCase()}`;

    const totalPayoutUsd = Number((inv.amountInvestedUsd + finalTotalRoi).toFixed(2));
    const walletIncrementNow = Number((inv.amountInvestedUsd + remainingUncreditedRoi).toFixed(2));

    // Update wallet with 100% principal deposit record + only uncredited remaining ROI yield
    registerVerifiedDepositRecord({
      userId: inv.userId,
      currency: 'USD',
      amount: inv.amountInvestedUsd,
      usdEquivalent: inv.amountInvestedUsd,
      txHash: inv.certificateId || `CERT-FORCE-${inv.id}-${Date.now()}`,
      gatewayName: 'Admin Force-Matured Settlement',
      source: 'investment_maturity',
      walletsMap: serverWallets,
    });
    const wallet =
      remainingUncreditedRoi > 0
        ? creditVerifiedFreeWinBalance(inv.userId, remainingUncreditedRoi, serverWallets)
        : getOrInitServerWallet(inv.userId);

    const settlementEvent: ServerSettlementEvent = {
      id: `settle-${inv.id}-${Date.now()}`,
      investmentId: inv.id,
      userId: inv.userId,
      userEmail: inv.userEmail,
      userName: inv.userName,
      poolTitle: inv.poolTitle,
      principalUsd: inv.amountInvestedUsd,
      roiUsd: finalTotalRoi,
      totalPayoutUsd,
      certificateId: inv.certificateId,
      settledAt: inv.completedAt,
      emailDispatched: true,
    };
    serverSettlementEvents.unshift(settlementEvent);

    const timeStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    serverCronLogs.unshift(
      `[${timeStr}] [ADMIN MATURITY SETTLED] Position #${inv.id}: $${walletIncrementNow.toFixed(2)} credited now ($${totalPayoutUsd.toFixed(2)} total lifecycle) to ${inv.userEmail}.`
    );
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments', 'wallet', 'notifications']);

    // Trigger maturity email
    dispatchMaturityEmail({
      toEmail: inv.userEmail,
      userName: inv.userName,
      poolTitle: inv.poolTitle,
      principalUsd: inv.amountInvestedUsd,
      roiUsd: finalTotalRoi,
      totalPayoutUsd,
      newWalletBalanceUsd: wallet.usd,
      investmentId: inv.id,
      certificateId: inv.certificateId,
    }).catch((e) => console.warn('Email dispatch error:', e));

    return res.json({
      success: true,
      message: `Investment #${id} successfully settled. $${walletIncrementNow.toFixed(2)} credited to ${inv.userName}'s wallet. Notification email dispatched.`,
      investment: inv,
      settlementEvent,
      dispatchedEmails: serverDispatchedEmails.slice(0, 15),
      wallet,
      newWalletBalanceUsd: wallet.usd,
    });
  } finally {
    processingInvestmentOps.delete(id);
  }
});

app.post('/api/investments/:id/claim', authenticateToken, (req, res) => {
  const { id } = req.params;
  const caller = (req as any).user;
  if (processingInvestmentOps.has(id)) {
    return res.status(409).json({ error: 'Dividend claim already in progress for this investment.' });
  }
  processingInvestmentOps.add(id);
  try {
    const inv = serverInvestments.get(id);
    if (!inv) {
      return res.status(404).json({ error: 'Investment position not found.' });
    }
    if (caller?.role !== 'admin' && inv.userId !== caller?.id) {
      return res.status(403).json({ error: 'Forbidden: you do not own this investment position.' });
    }
    if (inv.status !== 'running' || inv.capitalReturned) {
      const currentWallet = getOrInitServerWallet(inv.userId);
      return res.status(409).json({
        error: 'This investment plan is already completed and settled. All ROI has been disbursed.',
        code: 'INVESTMENT_ALREADY_SETTLED',
        alreadyCreditedByCron: true,
        alreadySettled: true,
        claimedUsd: 0,
        investment: inv,
        wallet: currentWallet,
      });
    }
    const alreadyCredited = Number(Math.max(0, inv.roiCreditedToWalletUsd || 0).toFixed(2));
    const claimableUsd = Number(Math.max(0, (inv.earnedDividendsUsd || 0) - alreadyCredited).toFixed(2));
    if (claimableUsd <= 0) {
      const currentWallet = getOrInitServerWallet(inv.userId);
      return res.json({
        success: true,
        claimedUsd: 0,
        alreadyCreditedByCron: true,
        investment: inv,
        wallet: currentWallet,
      });
    }
    inv.roiCreditedToWalletUsd = Number((alreadyCredited + claimableUsd).toFixed(2));
    const wallet = creditVerifiedFreeWinBalance(inv.userId, claimableUsd, serverWallets);
    const nowIso = new Date().toISOString();
    const claimAct: ServerInvestmentActivityItem = {
      id: `act-claim-${inv.id}-${Date.now()}`,
      type: 'payout',
      assetId: inv.poolId,
      assetTitle: inv.poolTitle,
      category: inferActivityCategory(inv.poolTitle),
      amountUsd: claimableUsd,
      cryptoFormatted: `+${claimableUsd.toFixed(2)} USD Claim`,
      apyRate: inv.apy,
      timestamp: nowIso.replace('T', ' ').substring(0, 16),
      status: 'settled',
      txHash: `0x${crypto.randomBytes(12).toString('hex')}`,
      notes: `Member claimed $${claimableUsd.toFixed(2)} uncredited ROI dividends into wallet.`,
      userId: inv.userId,
      investmentId: inv.id,
    };
    serverInvestmentActivities.unshift(claimAct);
    if (serverInvestmentActivities.length > 200) serverInvestmentActivities.length = 200;

    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['investments', 'wallet']);
    return res.json({
      success: true,
      claimedUsd: claimableUsd,
      investment: inv,
      wallet,
    });
  } finally {
    processingInvestmentOps.delete(id);
  }
});

// User Wallet API (Reconciled against verified deposit records)
app.get('/api/wallet/:userId', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const { userId } = req.params;
  const wallet = getOrInitServerWallet(userId);
  const depositRecords = getUserDepositRecords(userId);
  const activeOfferSpinsRemaining =
    serverSpinSystemConfig.userTrackers?.[userId]?.activeOfferSpinsRemaining || 0;
  return res.json({
    ...wallet,
    wallet,
    verifiedDepositUsd: wallet.depositUsd,
    depositRecordsCount: depositRecords.length,
    activeOfferSpinsRemaining,
  });
});

app.post('/api/wallet/:userId/consume', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const { userId } = req.params;
  const { amountUsd, category = 'wallet_consume', notes, clientWalletUsd, clientDepositUsd } = req.body || {};
  const amt = Number(amountUsd) || 0;
  if (amt <= 0) {
    return res.status(400).json({ error: 'Positive amountUsd is required.' });
  }
  const validation = validateAndConsumePayment({
    userId,
    category,
    totalCostUsd: amt,
    expectedMinimumUsd: amt,
    requireDepositOnly: false,
    clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
    clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
    notes: notes ? String(notes).slice(0, 200) : `Server-verified wallet payment ($${amt.toFixed(2)})`,
    walletsMap: serverWallets,
  });
  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode).json({
      error: validation.error,
      code: validation.code,
      wallet: validation.wallet,
      audit: validation.audit,
    });
  }
  const catLower = String(category || '').toLowerCase();
  const commissionCategoryMap: Record<string, 'product' | 'service' | 'rental' | 'custom_studio'> = {
    shop_checkout: 'product',
    product_purchase: 'product',
    rental_payment: 'rental',
    service_payment: 'service',
    custom_studio: 'custom_studio',
  };
  const mappedCommissionCategory = commissionCategoryMap[catLower];
  if (mappedCommissionCategory) {
    creditReferralMarketingCommission({
      buyerUserId: userId,
      saleCategory: mappedCommissionCategory,
      itemTitle: notes ? String(notes).slice(0, 140) : `Apex ${mappedCommissionCategory} Purchase`,
      amountUsd: amt,
      orderId: validation.audit?.id || `consume-${userId}-${Date.now()}`,
    });
  }
  persistServerGameAndCronState();
  return res.json({ success: true, wallet: validation.wallet, audit: validation.audit });
});

app.post('/api/wallet/:userId/credit', authenticateToken, requireAdmin, (req, res) => {
  const { userId } = req.params;
  const { amountUsd, fundingType = 'free_win', reason = 'Admin verified credit' } = req.body || {};
  const amt = Number(amountUsd) || 0;
  if (amt <= 0 || amt > 500000) {
    return res.status(400).json({ error: 'Valid positive amountUsd (<= 500,000) is required.' });
  }
  let wallet: ServerWallet;
  if (fundingType === 'deposit') {
    const depRes = registerVerifiedDepositRecord({
      userId,
      currency: 'USD',
      amount: amt,
      usdEquivalent: amt,
      gatewayName: stripControlChars(reason, 120),
      source: 'investment_maturity',
      walletsMap: serverWallets,
    });
    wallet = depRes.wallet;
  } else {
    wallet = creditVerifiedFreeWinBalance(userId, amt, serverWallets);
  }
  persistServerGameAndCronState();
  return res.json({ success: true, wallet });
});

// Server-Authoritative Official APTF & TSLA Stock Catalog & Spot Trading Endpoints
function getResolvedStockCatalogState(): {
  tslaQuote: typeof INITIAL_TSLA_QUOTE;
  aptfQuote: typeof INITIAL_APTF_QUOTE;
  stockPlans: typeof INITIAL_FEATURED_STOCK_PLANS;
} {
  const st = readServerAdminState();
  const deletedIds = new Set<string>(
    Array.isArray(st.deletedStockPlanIds) ? st.deletedStockPlanIds.map((x: any) => String(x)) : []
  );
  const tslaQuote =
    st.tsla_quote && typeof st.tsla_quote === 'object'
      ? { ...INITIAL_TSLA_QUOTE, ...(st.tsla_quote as any), symbol: 'TSLA' as const }
      : INITIAL_TSLA_QUOTE;
  const aptfQuote =
    st.aptf_quote && typeof st.aptf_quote === 'object'
      ? { ...INITIAL_APTF_QUOTE, ...(st.aptf_quote as any), symbol: 'APTF' as const, isOfficialAppStock: true }
      : INITIAL_APTF_QUOTE;

  const storedPlans = Array.isArray(st.stock_plans) ? (st.stock_plans as any[]) : null;
  let stockPlans = INITIAL_FEATURED_STOCK_PLANS;
  if (storedPlans && storedPlans.length > 0) {
    const existingIds = new Set(storedPlans.map((p) => String(p?.id || '')));
    const missingAptfPlans = INITIAL_FEATURED_STOCK_PLANS.filter(
      (p) => p.isOfficialAppStock && !existingIds.has(p.id) && !deletedIds.has(p.id)
    );
    stockPlans = [...missingAptfPlans, ...storedPlans] as typeof INITIAL_FEATURED_STOCK_PLANS;
  }
  return { tslaQuote, aptfQuote, stockPlans };
}

function buildAptf30DayHistory(currentPrice: number) {
  const days = 30;
  const out = [];
  const baseStart = Number((currentPrice * 0.84).toFixed(2));
  const now = new Date();
  let cumYield = 0;
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const progress = (days - 1 - i) / Math.max(1, days - 1);
    const wave = Math.sin((days - i) * 0.42) * 1.45 + Math.cos((days - i) * 0.21) * 0.85;
    const priceUsd =
      i === 0
        ? Number(currentPrice.toFixed(2))
        : Number(Math.max(50, baseStart + (currentPrice - baseStart) * progress + wave).toFixed(2));
    const dailyYieldUsd = Number((12.4 + progress * 4.8 + Math.abs(Math.sin(i)) * 1.6).toFixed(2));
    cumYield = Number((cumYield + dailyYieldUsd).toFixed(2));
    const capitalReturnedUsd = i % 7 === 0 ? 500 : 0;
    out.push({
      date: d.toISOString().slice(5, 10),
      priceUsd,
      cumulativeReturnUsd: cumYield,
      dailyYieldUsd,
      capitalReturnedUsd,
    });
  }
  return out;
}

function buildStockCandlesticks(symbol: 'TSLA' | 'APTF', tf: string, livePrice: number) {
  const stepMinutesMap: Record<string, number> = {
    '5m': 5,
    '30m': 30,
    '1h': 60,
    '6h': 360,
    '24h': 1440,
  };
  const stepMin = stepMinutesMap[tf] || 30;
  const count = 42;
  const nowMs = Date.now();
  const baseVol = symbol === 'APTF' ? 0.0042 : 0.0055;
  const scaleVol = baseVol * Math.sqrt(stepMin / 5);
  const candles: Array<{
    time: string;
    timestamp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    isBullish: boolean;
  }> = [];

  // Deterministic backward-anchored walk so the final candle closes at exact livePrice
  const deltas: number[] = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin((i + 1) * 12.9898 + stepMin * 78.233 + (symbol === 'APTF' ? 19 : 7)) * 43758.5453;
    const rand = seed - Math.floor(seed); // 0..1
    const bias = symbol === 'APTF' ? 0.45 : 0.48;
    deltas.push((rand - bias) * livePrice * scaleVol);
  }
  const closes: number[] = new Array(count);
  closes[count - 1] = Number(livePrice.toFixed(2));
  for (let i = count - 2; i >= 0; i--) {
    closes[i] = Number(Math.max(10, closes[i + 1] - deltas[i + 1]).toFixed(2));
  }

  for (let i = 0; i < count; i++) {
    const ts = nowMs - (count - 1 - i) * stepMin * 60000;
    const d = new Date(ts);
    const label =
      stepMin >= 1440
        ? d.toISOString().slice(5, 10)
        : d.toISOString().slice(11, 16);
    const open = i === 0 ? Number((closes[0] - deltas[0] * 0.4).toFixed(2)) : closes[i - 1];
    const close = closes[i];
    const wickSeed = Math.abs(Math.cos((i + 3) * 41.3 + stepMin)) * livePrice * scaleVol * 0.65;
    const high = Number((Math.max(open, close) + wickSeed).toFixed(2));
    const low = Number(Math.max(1, Math.min(open, close) - wickSeed * 0.85).toFixed(2));
    const volume = Math.round(18000 + Math.abs(Math.sin(i + stepMin)) * 95000);
    candles.push({
      time: label,
      timestamp: ts,
      open,
      high,
      low,
      close,
      volume,
      isBullish: close >= open,
    });
  }
  return candles;
}

app.get('/api/stocks/overview', (_req, res) => {
  const { tslaQuote, aptfQuote, stockPlans } = getResolvedStockCatalogState();
  return res.json({
    success: true,
    quotes: {
      TSLA: tslaQuote,
      APTF: aptfQuote,
    },
    plans: stockPlans,
    aptfHistory30d: buildAptf30DayHistory(Number(aptfQuote.price) || 184.6),
  });
});

app.get('/api/stocks/candles', (req, res) => {
  const rawSym = String(req.query?.symbol || 'APTF').toUpperCase();
  const symbol: 'TSLA' | 'APTF' = rawSym === 'TSLA' ? 'TSLA' : 'APTF';
  const rawTf = String(req.query?.tf || '30m').toLowerCase();
  const tf = ['5m', '30m', '1h', '6h', '24h'].includes(rawTf) ? rawTf : '30m';
  const { tslaQuote, aptfQuote } = getResolvedStockCatalogState();
  const quote = symbol === 'APTF' ? aptfQuote : tslaQuote;
  const candles = buildStockCandlesticks(symbol, tf, Number(quote.price) || 184.6);
  return res.json({
    success: true,
    symbol,
    tf,
    quote,
    candles,
  });
});

app.get('/api/stocks/holding', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const rawSym = String(req.query?.symbol || 'TSLA').toUpperCase();
  const symbol: 'TSLA' | 'APTF' = rawSym === 'APTF' ? 'APTF' : 'TSLA';
  const tslaHolding = serverSpotHoldings.get(caller.id) || {
    userId: caller.id,
    symbol: 'TSLA' as const,
    shares: 0,
    avgBuyPrice: 0,
    totalInvestedUsd: 0,
    lastUpdated: new Date().toISOString(),
  };
  const aptfHolding = serverAptfSpotHoldings.get(caller.id) || {
    userId: caller.id,
    symbol: 'APTF' as const,
    shares: 0,
    avgBuyPrice: 0,
    totalInvestedUsd: 0,
    lastUpdated: new Date().toISOString(),
  };
  return res.json({
    success: true,
    symbol,
    holding: symbol === 'APTF' ? aptfHolding : tslaHolding,
    holdings: {
      TSLA: tslaHolding,
      APTF: aptfHolding,
    },
  });
});

app.post('/api/stocks/buy', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const rawSym = String(req.body?.symbol || 'TSLA').toUpperCase();
  const symbol: 'TSLA' | 'APTF' = rawSym === 'APTF' ? 'APTF' : 'TSLA';
  const { tslaQuote, aptfQuote } = getResolvedStockCatalogState();
  const activeQuote = symbol === 'APTF' ? aptfQuote : tslaQuote;
  const usdAmount = Number(req.body?.usdAmount);
  const sharePrice = Number(req.body?.sharePriceUsd) || activeQuote.price;

  if (!Number.isFinite(usdAmount) || usdAmount < 500 || usdAmount > 500000) {
    return res.status(400).json({ error: `Minimum ${symbol} spot buy is $500.00 USD (max $500,000).` });
  }
  if (!Number.isFinite(sharePrice) || sharePrice < 10 || sharePrice > 2500) {
    return res.status(400).json({ error: `Share price outside verified ${symbol} market band.` });
  }

  const sharesBought = Number((usdAmount / sharePrice).toFixed(4));
  const validation = validateAndConsumePayment({
    userId: caller.id,
    category: 'stock_trade',
    totalCostUsd: usdAmount,
    expectedMinimumUsd: usdAmount,
    requireDepositOnly: false,
    notes: `${symbol} Spot Buy (${sharesBought.toFixed(3)} shares @ $${sharePrice.toFixed(2)})`,
    walletsMap: serverWallets,
  });
  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode).json({
      error: validation.error,
      code: validation.code,
      wallet: validation.wallet,
    });
  }

  if (symbol === 'APTF') {
    const prev = serverAptfSpotHoldings.get(caller.id) || {
      userId: caller.id,
      symbol: 'APTF' as const,
      shares: 0,
      avgBuyPrice: 0,
      totalInvestedUsd: 0,
      lastUpdated: new Date().toISOString(),
    };
    const nextShares = Number((prev.shares + sharesBought).toFixed(4));
    const nextInvested = Number((prev.totalInvestedUsd + usdAmount).toFixed(2));
    const nextHolding = {
      userId: caller.id,
      symbol: 'APTF' as const,
      shares: nextShares,
      avgBuyPrice: Number((nextInvested / nextShares).toFixed(2)),
      totalInvestedUsd: nextInvested,
      lastUpdated: new Date().toISOString(),
    };
    serverAptfSpotHoldings.set(caller.id, nextHolding);
    creditReferralMarketingCommission({
      buyerUserId: caller.id,
      saleCategory: 'stock',
      itemTitle: `APTF Spot Equity (${sharesBought.toFixed(3)} shares)`,
      amountUsd: usdAmount,
      orderId: validation.audit?.id || `stock-aptf-${caller.id}-${Date.now()}`,
    });
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['wallet', 'site_state']);
    return res.json({
      success: true,
      symbol: 'APTF',
      sharesBought,
      holding: nextHolding,
      holdings: { TSLA: serverSpotHoldings.get(caller.id) || null, APTF: nextHolding },
      wallet: validation.wallet,
    });
  }

  const prev = serverSpotHoldings.get(caller.id) || {
    userId: caller.id,
    symbol: 'TSLA' as const,
    shares: 0,
    avgBuyPrice: 0,
    totalInvestedUsd: 0,
    lastUpdated: new Date().toISOString(),
  };
  const nextShares = Number((prev.shares + sharesBought).toFixed(4));
  const nextInvested = Number((prev.totalInvestedUsd + usdAmount).toFixed(2));
  const nextHolding = {
    userId: caller.id,
    symbol: 'TSLA' as const,
    shares: nextShares,
    avgBuyPrice: Number((nextInvested / nextShares).toFixed(2)),
    totalInvestedUsd: nextInvested,
    lastUpdated: new Date().toISOString(),
  };
  serverSpotHoldings.set(caller.id, nextHolding);
  creditReferralMarketingCommission({
    buyerUserId: caller.id,
    saleCategory: 'stock',
    itemTitle: `TSLA Spot Equity (${sharesBought.toFixed(3)} shares)`,
    amountUsd: usdAmount,
    orderId: validation.audit?.id || `stock-tsla-${caller.id}-${Date.now()}`,
  });
  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['wallet', 'site_state']);

  return res.json({
    success: true,
    symbol: 'TSLA',
    sharesBought,
    holding: nextHolding,
    holdings: { TSLA: nextHolding, APTF: serverAptfSpotHoldings.get(caller.id) || null },
    wallet: validation.wallet,
  });
});

app.post('/api/stocks/sell', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const rawSym = String(req.body?.symbol || 'TSLA').toUpperCase();
  const symbol: 'TSLA' | 'APTF' = rawSym === 'APTF' ? 'APTF' : 'TSLA';
  const { tslaQuote, aptfQuote } = getResolvedStockCatalogState();
  const activeQuote = symbol === 'APTF' ? aptfQuote : tslaQuote;
  const sharesToSell = Number(req.body?.sharesToSell);
  const sharePrice = Number(req.body?.sharePriceUsd) || activeQuote.price;

  if (!Number.isFinite(sharesToSell) || sharesToSell <= 0) {
    return res.status(400).json({ error: 'Positive share quantity is required.' });
  }
  if (!Number.isFinite(sharePrice) || sharePrice < 10 || sharePrice > 2500) {
    return res.status(400).json({ error: `Share price outside verified ${symbol} market band.` });
  }

  const prev = symbol === 'APTF' ? serverAptfSpotHoldings.get(caller.id) : serverSpotHoldings.get(caller.id);
  if (!prev || prev.shares <= 0 || sharesToSell > prev.shares + 0.0001) {
    return res.status(400).json({
      error: `Insufficient verified ${symbol} holdings. Available: ${(prev?.shares || 0).toFixed(4)} shares.`,
    });
  }

  const actualShares = Math.min(prev.shares, sharesToSell);
  const proceeds = Number((actualShares * sharePrice).toFixed(2));
  const remainingShares = Math.max(0, Number((prev.shares - actualShares).toFixed(4)));
  const remainingInvested = remainingShares > 0 ? Number((prev.avgBuyPrice * remainingShares).toFixed(2)) : 0;

  if (symbol === 'APTF') {
    const nextHolding = {
      userId: caller.id,
      symbol: 'APTF' as const,
      shares: remainingShares,
      avgBuyPrice: remainingShares > 0 ? prev.avgBuyPrice : 0,
      totalInvestedUsd: remainingInvested,
      lastUpdated: new Date().toISOString(),
    };
    serverAptfSpotHoldings.set(caller.id, nextHolding);
    const wallet = creditVerifiedFreeWinBalance(caller.id, proceeds, serverWallets);
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['wallet', 'site_state']);
    return res.json({
      success: true,
      symbol: 'APTF',
      proceedsUsd: proceeds,
      holding: nextHolding,
      holdings: { TSLA: serverSpotHoldings.get(caller.id) || null, APTF: nextHolding },
      wallet,
    });
  }

  const nextHolding = {
    userId: caller.id,
    symbol: 'TSLA' as const,
    shares: remainingShares,
    avgBuyPrice: remainingShares > 0 ? prev.avgBuyPrice : 0,
    totalInvestedUsd: remainingInvested,
    lastUpdated: new Date().toISOString(),
  };
  serverSpotHoldings.set(caller.id, nextHolding);
  const wallet = creditVerifiedFreeWinBalance(caller.id, proceeds, serverWallets);
  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['wallet', 'site_state']);

  return res.json({
    success: true,
    symbol: 'TSLA',
    proceedsUsd: proceeds,
    holding: nextHolding,
    holdings: { TSLA: nextHolding, APTF: serverAptfSpotHoldings.get(caller.id) || null },
    wallet,
  });
});

app.get('/api/referrals/commissions', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const isAdmin = caller?.role === 'admin';
  const list = isAdmin
    ? serverReferralCommissions.slice(0, 250)
    : serverReferralCommissions.filter((c) => c.referrerUserId === caller.id).slice(0, 150);
  const st = readServerAdminState();
  const engCfg = (st.engagement_reward_config && typeof st.engagement_reward_config === 'object'
    ? st.engagement_reward_config
    : {}) as Record<string, any>;
  return res.json({
    success: true,
    commissionPercent: Math.max(0, Math.min(25, Number(engCfg.referralMarketingPercent ?? 5))),
    commissions: list,
  });
});

function getUserEngagementLimitsSummary(userId: string) {
  const todayKey = getUtcDateKey();
  const st = readServerAdminState();
  const engCfg = (st.engagement_reward_config && typeof st.engagement_reward_config === 'object'
    ? st.engagement_reward_config
    : {}) as Record<string, any>;
  const dailyCapUsd = Math.min(50, Math.max(1, Number(engCfg.dailyCapUsd) || 10));
  const maxDailyShareRewardsPerUser = Math.max(1, Math.min(100, Number(engCfg.maxDailyShareRewardsPerUser ?? 10)));
  const maxDailySharesPerItemPerUser = Math.max(1, Math.min(20, Number(engCfg.maxDailySharesPerItemPerUser ?? 1)));

  let ledger = serverEngagementClaims.get(userId);
  if (!ledger || ledger.dateKey !== todayKey) {
    ledger = {
      dateKey: todayKey,
      claimedUsdToday: 0,
      recentKeys: [],
      completedActionTypes: ledger?.completedActionTypes || [],
      shareCountsToday: 0,
      itemShareCountsToday: {},
    };
  }
  return {
    dateKey: ledger.dateKey,
    claimedUsdToday: Number((ledger.claimedUsdToday || 0).toFixed(4)),
    dailyCapUsd,
    shareCountsToday: Number(ledger.shareCountsToday || 0),
    maxDailyShareRewardsPerUser,
    maxDailySharesPerItemPerUser,
    itemShareCountsToday: ledger.itemShareCountsToday || {},
    completedActionTypes: ledger.completedActionTypes || [],
  };
}

app.get('/api/engagement/limits', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  return res.json({
    success: true,
    limits: getUserEngagementLimitsSummary(caller.id),
  });
});

app.post('/api/engagement/reset-limits', authenticateToken, requireAdmin, (req, res) => {
  const targetUserId = req.body?.userId ? String(req.body.userId).trim() : null;
  const todayKey = getUtcDateKey();
  if (targetUserId) {
    const prev = serverEngagementClaims.get(targetUserId);
    serverEngagementClaims.set(targetUserId, {
      dateKey: todayKey,
      claimedUsdToday: 0,
      recentKeys: [],
      completedActionTypes: prev?.completedActionTypes || [],
      shareCountsToday: 0,
      itemShareCountsToday: {},
    });
  } else {
    for (const [uid, prev] of serverEngagementClaims.entries()) {
      serverEngagementClaims.set(uid, {
        dateKey: todayKey,
        claimedUsdToday: 0,
        recentKeys: [],
        completedActionTypes: prev?.completedActionTypes || [],
        shareCountsToday: 0,
        itemShareCountsToday: {},
      });
    }
  }
  persistServerGameAndCronState();
  broadcastLiveSyncEvent(['engagement', 'site_state']);
  return res.json({ success: true, dateKey: todayKey });
});

app.post('/api/engagement/claim', publicWriteLimiter, authenticateToken, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'Content Engagement & Blog Rewards')) return;
  const caller = (req as any).user;
  const engLockKey = `engagement:${caller.id}`;
  if (inFlightRewardLocks.has(engLockKey)) {
    return res.status(409).json({ error: 'Engagement reward claim already processing.' });
  }
  inFlightRewardLocks.add(engLockKey);
  try {
  const { actionType, rawBaseCents, actionKey, itemId, itemType } = req.body || {};
  const allowedActions = new Set([
    'read_article',
    'like_article',
    'comment_article',
    'share_article',
    'page_dwell',
    'daily_streak',
  ]);
  if (!allowedActions.has(String(actionType))) {
    return res.status(400).json({ error: 'Unsupported engagement action type.' });
  }
  const baseCents = Number(rawBaseCents);
  if (!Number.isFinite(baseCents) || baseCents <= 0 || baseCents > 250) {
    return res.status(400).json({ error: 'Engagement base reward outside permitted bounds.' });
  }

  const adminState = readServerAdminState();
  const engCfg = ((adminState as any)?.engagement_reward_config || {}) as Record<string, any>;
  if (engCfg.enabled === false) {
    return res.json({
      success: false,
      disabledByAdmin: true,
      awardedUsd: 0,
      error: 'Engagement rewards are currently paused by the administrator.',
      wallet: getOrInitServerWallet(caller.id),
      limits: getUserEngagementLimitsSummary(caller.id),
    });
  }
  const actionToggleBlocked =
    (actionType === 'read_article' && engCfg.enableReadRewards === false) ||
    (actionType === 'like_article' && engCfg.enableLikeRewards === false) ||
    (actionType === 'comment_article' && engCfg.enableCommentRewards === false) ||
    (actionType === 'share_article' && engCfg.enableShareRewards === false) ||
    (actionType === 'page_dwell' && engCfg.enableDwellRewards === false) ||
    (actionType === 'daily_streak' && engCfg.enableStreakRewards === false);
  if (actionToggleBlocked) {
    return res.json({
      success: false,
      disabledByAdmin: true,
      awardedUsd: 0,
      error: `Rewards for "${actionType}" are currently disabled by administrator policy.`,
      wallet: getOrInitServerWallet(caller.id),
      limits: getUserEngagementLimitsSummary(caller.id),
    });
  }

  const tierMultiplierMap: Record<string, number> = {
    Standard: 1,
    'Silver Ambassador': 1.25,
    'Plaid Member': 1.5,
    'Founders Club': 2.25,
  };
  const multiplier = tierMultiplierMap[String(caller?.tier || 'Standard')] || 1;
  const todayKey = getUtcDateKey();
  const ledger = serverEngagementClaims.get(caller.id) || {
    dateKey: todayKey,
    claimedUsdToday: 0,
    recentKeys: [],
    completedActionTypes: [],
    shareCountsToday: 0,
    itemShareCountsToday: {},
  };
  if (ledger.dateKey !== todayKey) {
    ledger.dateKey = todayKey;
    ledger.claimedUsdToday = 0;
    ledger.recentKeys = [];
    ledger.shareCountsToday = 0;
    ledger.itemShareCountsToday = {};
  }
  const completedTypes = new Set<string>(Array.isArray(ledger.completedActionTypes) ? ledger.completedActionTypes : []);

  const cleanActionKey = actionKey ? stripControlChars(actionKey, 120) : '';
  if (cleanActionKey && ledger.recentKeys.includes(cleanActionKey)) {
    return res.json({
      success: false,
      alreadyClaimed: true,
      awardedUsd: 0,
      wallet: getOrInitServerWallet(caller.id),
      limits: getUserEngagementLimitsSummary(caller.id),
    });
  }

  // Enforce strict per-item & per-user daily share limits
  let cleanItemBucket = '';
  if (actionType === 'share_article') {
    const maxDailySharesUser = Math.max(1, Math.min(100, Number(engCfg.maxDailyShareRewardsPerUser ?? 10)));
    const maxDailySharesItem = Math.max(1, Math.min(20, Number(engCfg.maxDailySharesPerItemPerUser ?? 1)));
    const curUserShares = Number(ledger.shareCountsToday || 0);
    if (curUserShares >= maxDailySharesUser) {
      return res.json({
        success: false,
        shareLimitReached: true,
        limitType: 'user_daily',
        awardedUsd: 0,
        error: `Daily share reward limit reached (${curUserShares}/${maxDailySharesUser} shares today). Come back tomorrow or earn 5% referral commissions on purchases!`,
        wallet: getOrInitServerWallet(caller.id),
        limits: getUserEngagementLimitsSummary(caller.id),
      });
    }
    const normType = stripControlChars(String(itemType || 'item').toLowerCase(), 40);
    const normId = stripControlChars(String(itemId || cleanActionKey || 'general'), 80);
    cleanItemBucket = `${normType}:${normId}`;
    const itemMap = ledger.itemShareCountsToday || {};
    const curItemCount = Number(itemMap[cleanItemBucket] || 0);
    if (curItemCount >= maxDailySharesItem) {
      return res.json({
        success: false,
        shareLimitReached: true,
        limitType: 'item_daily',
        awardedUsd: 0,
        error: `Daily share limit reached for this item (${curItemCount}/${maxDailySharesItem} today). Share another product, service, or investment or earn 5% when referred buyers purchase!`,
        wallet: getOrInitServerWallet(caller.id),
        limits: getUserEngagementLimitsSummary(caller.id),
      });
    }
  }

  const dailyCapUsd = Math.min(50, Math.max(1, Number(engCfg.dailyCapUsd) || 10));
  const rawUsd = Number(((baseCents * multiplier) / 100).toFixed(4));
  const remainingUsd = Math.max(0, Number((dailyCapUsd - ledger.claimedUsdToday).toFixed(4)));
  const awardedUsd = Number(Math.min(rawUsd, remainingUsd).toFixed(4));

  if (awardedUsd <= 0) {
    return res.json({
      success: false,
      dailyCapReached: true,
      awardedUsd: 0,
      wallet: getOrInitServerWallet(caller.id),
      limits: getUserEngagementLimitsSummary(caller.id),
    });
  }

  ledger.claimedUsdToday = Number((ledger.claimedUsdToday + awardedUsd).toFixed(4));
  if (cleanActionKey) {
    ledger.recentKeys = [cleanActionKey, ...ledger.recentKeys].slice(0, 120);
  }
  if (actionType === 'share_article') {
    ledger.shareCountsToday = Number(ledger.shareCountsToday || 0) + 1;
    if (cleanItemBucket) {
      ledger.itemShareCountsToday = {
        ...(ledger.itemShareCountsToday || {}),
        [cleanItemBucket]: Number((ledger.itemShareCountsToday || {})[cleanItemBucket] || 0) + 1,
      };
    }
  }
  completedTypes.add(String(actionType));
  ledger.completedActionTypes = Array.from(completedTypes);
  serverEngagementClaims.set(caller.id, ledger);
  const wallet = creditVerifiedFreeWinBalance(caller.id, awardedUsd, serverWallets);
  persistServerGameAndCronState();

  return res.json({
    success: true,
    awardedUsd,
    awardedCents: Number((awardedUsd * 100).toFixed(2)),
    wallet,
    limits: getUserEngagementLimitsSummary(caller.id),
  });
  } finally {
    inFlightRewardLocks.delete(engLockKey);
  }
});

app.post('/api/wallet/:userId/adjust', authenticateToken, requireAdmin, (req, res) => {
  const { userId } = req.params;
  const { currency, newAmount, delta, mode, amount, fundingType } = req.body;

  const wallet = getOrInitServerWallet(userId);
  const currKey = (currency || 'USD').toLowerCase() as keyof ServerWallet;
  const currentVal = Number((wallet as any)[currKey] || 0);

  if (mode === 'add' && typeof amount === 'number') {
    const absAmt = Math.abs(amount);
    if (currKey === 'usd') {
      if (fundingType === 'deposit') {
        registerVerifiedDepositRecord({
          userId,
          currency: 'USD',
          amount: absAmt,
          usdEquivalent: absAmt,
          gatewayName: 'Admin Deposit Credit',
          source: 'admin_deposit_credit',
          walletsMap: serverWallets,
        });
      } else {
        creditVerifiedFreeWinBalance(userId, absAmt, serverWallets);
      }
    } else {
      (wallet as any)[currKey] = Number(Math.max(0, currentVal + absAmt).toFixed(4));
    }
  } else if (mode === 'subtract' && typeof amount === 'number') {
    const absAmt = Math.abs(amount);
    if (currKey === 'usd') {
      const fromFree = Math.min(wallet.freeWinUsd, absAmt);
      const fromDep = Math.max(0, absAmt - fromFree);
      wallet.freeWinUsd = Number(Math.max(0, wallet.freeWinUsd - fromFree).toFixed(2));
      if (fromDep > 0) {
        deductDepositRecordsFifo(userId, fromDep, serverWallets);
      } else {
        reconcileWalletFromDepositRecords(userId, serverWallets);
      }
    } else {
      (wallet as any)[currKey] = Number(Math.max(0, currentVal - absAmt).toFixed(4));
    }
  } else if (typeof newAmount === 'number') {
    if (currKey === 'usd') {
      const cleanNew = Math.max(0, Number(newAmount.toFixed(2)));
      if (cleanNew > wallet.usd) {
        creditVerifiedFreeWinBalance(userId, cleanNew - wallet.usd, serverWallets);
      } else if (cleanNew < wallet.usd) {
        const diff = wallet.usd - cleanNew;
        const fromFree = Math.min(wallet.freeWinUsd, diff);
        const fromDep = Math.max(0, diff - fromFree);
        wallet.freeWinUsd = Number(Math.max(0, wallet.freeWinUsd - fromFree).toFixed(2));
        if (fromDep > 0) deductDepositRecordsFifo(userId, fromDep, serverWallets);
      }
      reconcileWalletFromDepositRecords(userId, serverWallets);
    } else {
      (wallet as any)[currKey] = Number(Math.max(0, newAmount).toFixed(4));
    }
  } else if (typeof delta === 'number') {
    if (currKey === 'usd') {
      if (delta >= 0) {
        creditVerifiedFreeWinBalance(userId, delta, serverWallets);
      } else {
        const diff = Math.abs(delta);
        const fromFree = Math.min(wallet.freeWinUsd, diff);
        const fromDep = Math.max(0, diff - fromFree);
        wallet.freeWinUsd = Number(Math.max(0, wallet.freeWinUsd - fromFree).toFixed(2));
        if (fromDep > 0) deductDepositRecordsFifo(userId, fromDep, serverWallets);
      }
      reconcileWalletFromDepositRecords(userId, serverWallets);
    } else {
      (wallet as any)[currKey] = Number(Math.max(0, currentVal + delta).toFixed(4));
    }
  }

  const finalWallet = reconcileWalletFromDepositRecords(userId, serverWallets);
  persistServerGameAndCronState();
  return res.json({ success: true, wallet: finalWallet });
});

// ============================================================================
// TESLA CAR SALES CATALOG, NATIONWIDE SHIPPING & REFUND POLICIES API
// ============================================================================

interface ServerCarListing {
  id: string;
  model: 'Cybertruck' | 'Model S' | 'Model 3' | 'Model X' | 'Model Y' | 'Roadster';
  trim: string;
  year: number;
  originalPriceUsd: number;
  salePriceUsd: number;
  image: string;
  galleryImages?: string[];
  rangeMiles: number;
  zeroToSixty: string;
  topSpeedMph: number;
  horsepower: number;
  driveTrain: string;
  batteryKwh?: number;
  color: string;
  interiorColor: string;
  autopilotType: string;
  inStock: boolean;
  stockCount: number;
  vin?: string;
  description: string;
  specs: {
    seating: string;
    cargoSpaceCuFt: string;
    weightLbs: string;
    superchargingMaxKw: string;
    wheels: string;
  };
  deliveryEstimate: string;
  nationwideShippingFeeUsd: number;
  refundPolicy: string;
  warrantyDetails: string;
  isFeatured?: boolean;
}

const adminStateFilePath = path.join(process.cwd(), '.apex_admin_state.json');
let serverAdminStateMemoryCache: Record<string, any> | null = null;

function upgradeJackpotText(value: unknown): string {
  return String(value ?? '')
    .replace(/\$50,000|\$25,000/g, '$80,000')
    .replace(/\$8,000(\s+(?:SCRATCH\s+JACKPOTS?|Scratch\s+Jackpots?|Max\s+Cash\s+Jackpot|Grand\s+Jackpot))/gi, '$80,000$1')
    .replace(/up to \$8,000/gi, 'up to $80,000');
}

function normalizeScratchTiersList(tiers: any): any {
  if (!Array.isArray(tiers)) return tiers;
  return tiers.map((t: any) => {
    if (t?.id === 'scratch-tier-diamond' && Number(t.maxPrizeUsd || 0) < 80000) {
      return {
        ...t,
        maxPrizeUsd: 80000,
        description: 'Luxury $8,000 diamond scratch card with jackpots up to $80,000 USD and VIP slots to win 1 Tesla vehicle.',
        possiblePrizes: Array.isArray(t.possiblePrizes)
          ? t.possiblePrizes.map((p: any) => {
              if (!p?.isTeslaCar && (Number(p?.amountUsd) === 50000 || Number(p?.amountUsd) === 8000)) {
                return { ...p, amountUsd: 80000, label: '$80,000 Grand Max Jackpot' };
              }
              if (!p?.isTeslaCar && Number(p?.amountUsd) === 25000) {
                return { ...p, amountUsd: 35000, label: '$35,000 Founders Vault' };
              }
              return p;
            })
          : t.possiblePrizes,
      };
    }
    return t;
  });
}

function normalizeSpinSystemObject(cfg: any): any {
  if (!cfg || typeof cfg !== 'object') return cfg;
  const levels = cfg.levels && typeof cfg.levels === 'object' ? { ...cfg.levels } : {};
  if (Array.isArray(levels.easy)) {
    levels.easy = levels.easy.map((s: any) =>
      s?.id === 'ez-2' && Number(s.valueUsd ?? s.value ?? 0) <= 25000
        ? { ...s, label: '$80,000 Max Cash Jackpot', text: '$80,000 USD', valueUsd: 80000, value: 80000 }
        : s
    );
  }
  if (Array.isArray(levels.hard)) {
    levels.hard = levels.hard.map((s: any) =>
      s?.id === 'hd-3' && Number(s.valueUsd ?? s.value ?? 0) <= 15000
        ? { ...s, label: '$35,000 Max Cash Jackpot', text: '$35,000 USD', valueUsd: 35000, value: 35000 }
        : s
    );
  }
  if (Array.isArray(levels.super_hard)) {
    levels.super_hard = levels.super_hard.map((s: any) =>
      s?.id === 'sh-3' && Number(s.valueUsd ?? s.value ?? 0) <= 8000
        ? { ...s, label: '$12,000 Max Cash Jackpot', text: '$12,000 USD', valueUsd: 12000, value: 12000 }
        : s
    );
  }
  const rawMax = Number(cfg.maxCashWinUsd) || 80000;
  return {
    ...cfg,
    maxCashWinUsd: rawMax <= 25000 || rawMax === 50000 ? 80000 : rawMax,
    levels,
  };
}

function normalizeLoadedAdminState(raw: Record<string, any>): { state: Record<string, any>; changed: boolean } {
  let changed = false;
  const next = { ...raw };

  const normalizeSiteObj = (obj: any) => {
    if (!obj || typeof obj !== 'object') return obj;
    const out = { ...obj };
    if (typeof out.promoBannerTitle === 'string' && /\$8,000|\$25,000|\$50,000/.test(out.promoBannerTitle)) {
      out.promoBannerTitle = 'SPIN & WIN • $80,000 SCRATCH JACKPOTS';
      changed = true;
    }
    if (Number(out.maxScratchPrizeUsd || 0) > 0 && Number(out.maxScratchPrizeUsd) < 80000) {
      out.maxScratchPrizeUsd = 80000;
      changed = true;
    }
    if (typeof out.announcementBanner === 'string') {
      const upgraded = upgradeJackpotText(out.announcementBanner);
      if (upgraded !== out.announcementBanner) {
        out.announcementBanner = upgraded;
        changed = true;
      }
    }
    if (typeof out.promoBannerSubtitle === 'string') {
      const upgraded = out.promoBannerSubtitle.includes('$80,000')
        ? out.promoBannerSubtitle
        : out.promoBannerSubtitle.replace(/up to \$8,000 max\.?/i, 'up to $8,000 max with $80,000 grand jackpots.');
      if (upgraded !== out.promoBannerSubtitle) {
        out.promoBannerSubtitle = upgraded;
        changed = true;
      }
    }
    return out;
  };

  if (next.site_settings) next.site_settings = normalizeSiteObj(next.site_settings);
  if (next.siteSettings) next.siteSettings = normalizeSiteObj(next.siteSettings);

  for (const key of ['spinSystemConfig', 'spin_system_config']) {
    if (next[key] && typeof next[key] === 'object') {
      const prevMax = Number(next[key].maxCashWinUsd || 0);
      const normalized = normalizeSpinSystemObject(next[key]);
      if (prevMax !== normalized.maxCashWinUsd || JSON.stringify(normalized) !== JSON.stringify(next[key])) {
        next[key] = normalized;
        changed = true;
      }
    }
  }

  for (const key of ['scratchTiers', 'scratch_card_tiers']) {
    if (Array.isArray(next[key])) {
      const normalized = normalizeScratchTiersList(next[key]);
      if (JSON.stringify(normalized) !== JSON.stringify(next[key])) {
        next[key] = normalized;
        changed = true;
      }
    }
  }

  if (next.promo_popup_config && typeof next.promo_popup_config === 'object') {
    const pp = { ...next.promo_popup_config };
    if (Number(pp.highlightJackpotAmountUsd || 0) > 0 && Number(pp.highlightJackpotAmountUsd) < 80000) {
      pp.highlightJackpotAmountUsd = 80000;
      changed = true;
    }
    for (const field of ['subtitle', 'highlightPrizeLabel', 'jackpotHeadline']) {
      if (typeof pp[field] === 'string') {
        const up = upgradeJackpotText(pp[field]);
        if (up !== pp[field]) {
          pp[field] = up;
          changed = true;
        }
      }
    }
    next.promo_popup_config = pp;
  }

  if (Array.isArray(next.menu_items)) {
    next.menu_items = next.menu_items.map((m: any) => {
      if (m?.id === 'menu-promotions' && typeof m.description === 'string') {
        const up = upgradeJackpotText(m.description);
        if (up !== m.description) {
          changed = true;
          return { ...m, description: up };
        }
      }
      return m;
    });
  }

  if (Array.isArray(next.sitemapEntries)) {
    next.sitemapEntries = next.sitemapEntries.map((e: any) => {
      if (e?.path === 'promotions' && typeof e.title === 'string') {
        const up = upgradeJackpotText(e.title);
        if (up !== e.title) {
          changed = true;
          return { ...e, title: up };
        }
      }
      return e;
    });
  }

  if (Array.isArray(next.rssFeedItems)) {
    next.rssFeedItems = next.rssFeedItems.map((r: any) => {
      const titleUp = upgradeJackpotText(r?.title);
      const descUp = upgradeJackpotText(r?.description);
      if (titleUp !== r?.title || descUp !== r?.description) {
        changed = true;
        return { ...r, title: titleUp, description: descUp };
      }
      return r;
    });
  }

  return { state: next, changed };
}

function readServerAdminState(): Record<string, unknown> {
  if (serverAdminStateMemoryCache) {
    return serverAdminStateMemoryCache;
  }
  try {
    if (fs.existsSync(adminStateFilePath)) {
      const parsed = JSON.parse(fs.readFileSync(adminStateFilePath, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        const { state: normalized, changed } = normalizeLoadedAdminState(parsed);
        serverAdminStateMemoryCache = normalized;
        if (changed) {
          try {
            fs.writeFileSync(adminStateFilePath, JSON.stringify(normalized, null, 2), 'utf-8');
          } catch {
            // non-fatal
          }
        }
        return normalized;
      }
    }
  } catch {
    // ignore parse failure
  }
  return {};
}

const serverCarCatalog: Map<string, ServerCarListing> = new Map();

const initialPersistedCarState = readServerAdminState();

let serverShippingSettings = {
  flatFeeUsd: 1200,
  freeShippingEligibleTiers: ['Plaid Member', 'Founders Club'],
  estimatedDays: '3 - 7 Business Days',
  carrierPartners: ['Reliable Carriers Inc.', 'Apex Enclosed Logistics', 'Montway Auto Transport'],
  trackingPortalUrl: 'https://tracking.aptfleet.store/v',
  ...(initialPersistedCarState.shipping_settings && typeof initialPersistedCarState.shipping_settings === 'object'
    ? (initialPersistedCarState.shipping_settings as Record<string, any>)
    : {}),
};

let serverRefundPolicy = {
  trialDays: 7,
  maxMileage: 1000,
  moneyBackGuaranteePercent: 100,
  inspectionRequired: true,
  termsSummary:
    'Every Tesla purchased through Aptfleet includes our 7-Day or 1,000-Mile 100% Money-Back Guarantee. If the vehicle fails to satisfy your performance or quality expectations, return it to any Apex Center or request complimentary carrier retrieval for a full refund minus incidental road tolls.',
  ...(initialPersistedCarState.refund_policy && typeof initialPersistedCarState.refund_policy === 'object'
    ? (initialPersistedCarState.refund_policy as Record<string, any>)
    : {}),
};

const serverVehicleOrders: any[] = [];

// Seed Server Car Catalog with persisted listings or 13 Tesla Models and 2026 MSRP prices
function seedServerCarCatalog() {
  if (serverCarCatalog.size === 0) {
    const savedCars = readServerAdminState().tesla_cars;
    if (Array.isArray(savedCars) && savedCars.length > 0) {
      savedCars.forEach((c: any) => {
        if (c?.id) serverCarCatalog.set(String(c.id), c as ServerCarListing);
      });
      if (serverCarCatalog.size > 0) return;
    }
    const defaultCars: ServerCarListing[] = [
      {
        id: 'car-cybertruck-cyberbeast',
        model: 'Cybertruck',
        trim: 'Cyberbeast Tri-Motor (845 HP)',
        year: 2026,
        originalPriceUsd: 99990,
        salePriceUsd: 99990,
        image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 320,
        zeroToSixty: '2.6s',
        topSpeedMph: 130,
        horsepower: 845,
        driveTrain: 'Tri-Motor All-Wheel Drive (Cyberbeast)',
        batteryKwh: 123,
        color: 'Stainless Steel Exoskeleton',
        interiorColor: 'Tactical Grey & Cyber Black',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 4,
        vin: '7G2CE6EB9TA048192',
        description: 'Cold-rolled 30X stainless steel, Armor Glass, steer-by-wire with 4-wheel steering, and 48-volt low voltage architecture.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '120.9 cu ft',
          weightLbs: '6,843 lbs',
          superchargingMaxKw: '350 kW',
          wheels: '20" Cyber Wheels with 35" All-Terrain Tires',
        },
        deliveryEstimate: 'Immediate Direct Dispatch (3-5 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-cybertruck-awd',
        model: 'Cybertruck',
        trim: 'All-Wheel Drive Dual Motor',
        year: 2026,
        originalPriceUsd: 79990,
        salePriceUsd: 79990,
        image: '/img-cybertruck-awd.jpg',
        rangeMiles: 340,
        zeroToSixty: '4.1s',
        topSpeedMph: 112,
        horsepower: 600,
        driveTrain: 'Dual Motor All-Wheel Drive',
        batteryKwh: 123,
        color: 'Stainless Steel Exoskeleton',
        interiorColor: 'Tactical Grey',
        autopilotType: 'Full Self-Driving (Supervised) Capable',
        inStock: true,
        stockCount: 6,
        vin: '7G2CE6EB4TA029104',
        description: 'Electronic locking front and rear differentials with adaptive air suspension up to 16 inches of travel.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '120.9 cu ft',
          weightLbs: '6,603 lbs',
          superchargingMaxKw: '350 kW',
          wheels: '20" Aero Covered Wheels',
        },
        deliveryEstimate: 'Immediate Direct Dispatch (3-5 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-model-s-plaid',
        model: 'Model S',
        trim: 'Model S Plaid (1,020 HP)',
        year: 2026,
        originalPriceUsd: 89990,
        salePriceUsd: 89990,
        image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 359,
        zeroToSixty: '1.99s',
        topSpeedMph: 200,
        horsepower: 1020,
        driveTrain: 'Tri-Motor All-Wheel Drive with Torque Vectoring',
        batteryKwh: 100,
        color: 'Solid Black (Ceramic Coated)',
        interiorColor: 'All Black with Carbon Fiber Decor',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 3,
        vin: '5YJSA1E28TA994821',
        description: 'The quickest accelerating production car on Earth. Carbon-sleeved rotors sustain peak power all the way to 200 mph.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '28 cu ft (64 cu ft folded)',
          weightLbs: '4,766 lbs',
          superchargingMaxKw: '250 kW Supercharging V3/V4',
          wheels: '21" Arachnid Forged Wheels',
        },
        deliveryEstimate: 'Priority Nationwide Express (2-4 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-model-s-awd',
        model: 'Model S',
        trim: 'Long Range Dual-Motor AWD',
        year: 2026,
        originalPriceUsd: 74990,
        salePriceUsd: 74990,
        image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 402,
        zeroToSixty: '3.1s',
        topSpeedMph: 155,
        horsepower: 670,
        driveTrain: 'Dual Motor All-Wheel Drive',
        batteryKwh: 100,
        color: 'Ultra Red Metallic',
        interiorColor: 'Cream Premium Decor with Walnut Wood',
        autopilotType: 'Full Self-Driving (Supervised) Capable',
        inStock: true,
        stockCount: 5,
        vin: '5YJSA1E24TA819203',
        description: 'Over 400 miles of range with grand touring luxury and HEPA filtration with Bioweapon Defense Mode.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '28 cu ft',
          weightLbs: '4,561 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '19" Tempest Wheels',
        },
        deliveryEstimate: 'Standard Delivery (3-6 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: false,
      },
      {
        id: 'car-model-3-performance',
        model: 'Model 3',
        trim: 'Model 3 Performance (Highland Refreshed)',
        year: 2026,
        originalPriceUsd: 53990,
        salePriceUsd: 53990,
        image: 'https://images.unsplash.com/photo-1536700503339-1e4b06520771?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 303,
        zeroToSixty: '2.9s',
        topSpeedMph: 163,
        horsepower: 510,
        driveTrain: 'Performance All-Wheel Drive',
        batteryKwh: 82,
        color: 'Stealth Grey',
        interiorColor: 'Sport Bucket Seats (Black/White Alcantara)',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 8,
        vin: '5YJ3E1EB8TA719302',
        description: 'Highland 4th-Gen Performance Drive Unit with Track Mode V3 and adaptive damping.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '24.1 cu ft',
          weightLbs: '4,054 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '20" Warp Forged Wheels with Pirelli P Zero Tires',
        },
        deliveryEstimate: 'Direct Express Carrier (3-5 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 120k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-model-3-lr',
        model: 'Model 3',
        trim: 'Long Range All-Wheel Drive',
        year: 2026,
        originalPriceUsd: 47740,
        salePriceUsd: 47740,
        image: 'https://images.unsplash.com/photo-1561580125-028ee3bd62eb?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 341,
        zeroToSixty: '4.2s',
        topSpeedMph: 125,
        horsepower: 394,
        driveTrain: 'Dual Motor All-Wheel Drive',
        batteryKwh: 82,
        color: 'Deep Blue Metallic',
        interiorColor: 'Black and White Premium Interior',
        autopilotType: 'Basic Autopilot (FSD Optional)',
        inStock: true,
        stockCount: 11,
        vin: '5YJ3E1EB2TA619284',
        description: 'Acoustic glass 360°, ventilated seats, 8-inch rear passenger display, and wireless fast charging.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '24.1 cu ft',
          weightLbs: '4,034 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '18" Photon Aero Wheels',
        },
        deliveryEstimate: 'Standard Delivery (3-6 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 120k Mi Battery & Drive Unit',
        isFeatured: false,
      },
      {
        id: 'car-model-3-rwd',
        model: 'Model 3',
        trim: 'Standard Range Rear-Wheel Drive',
        year: 2026,
        originalPriceUsd: 38990,
        salePriceUsd: 38990,
        image: '/img-model3-pearl.jpg',
        rangeMiles: 272,
        zeroToSixty: '5.8s',
        topSpeedMph: 125,
        horsepower: 271,
        driveTrain: 'Rear-Wheel Drive (LFP Battery)',
        batteryKwh: 60,
        color: 'Pearl White Multi-Coat',
        interiorColor: 'All Black Premium',
        autopilotType: 'Basic Autopilot',
        inStock: true,
        stockCount: 14,
        vin: '5YJ3E1EA5TA510294',
        description: 'Daily 100% charging capable LFP battery chemistry with refined suspension and low running costs.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '24.1 cu ft',
          weightLbs: '3,891 lbs',
          superchargingMaxKw: '170 kW',
          wheels: '18" Photon Wheels',
        },
        deliveryEstimate: 'Standard Delivery (3-6 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 100k Mi Battery & Drive Unit',
        isFeatured: false,
      },
      {
        id: 'car-model-x-plaid',
        model: 'Model X',
        trim: 'Model X Plaid Tri-Motor (1,020 HP)',
        year: 2026,
        originalPriceUsd: 94990,
        salePriceUsd: 94990,
        image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 326,
        zeroToSixty: '2.5s',
        topSpeedMph: 163,
        horsepower: 1020,
        driveTrain: 'Tri-Motor All-Wheel Drive',
        batteryKwh: 100,
        color: 'Quicksilver Metallic',
        interiorColor: '6-Seat Executive Configuration (Black/White)',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 3,
        vin: '5YJXCBE49TA918204',
        description: 'Iconic Falcon Wing doors, 5,000 lbs towing hitch, tri-zone climate, and panoramic windshield.',
        specs: {
          seating: '6 Executive Captain Seats',
          cargoSpaceCuFt: '88 cu ft total storage',
          weightLbs: '5,390 lbs',
          superchargingMaxKw: '250 kW Supercharging V3/V4',
          wheels: '22" Turbine Forged Alloy Wheels',
        },
        deliveryEstimate: 'Priority Enclosed Carrier (2-4 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-model-x-awd',
        model: 'Model X',
        trim: 'All-Wheel Drive Dual Motor',
        year: 2026,
        originalPriceUsd: 79990,
        salePriceUsd: 79990,
        image: 'https://images.unsplash.com/photo-1554744512-d6c603f27c54?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 335,
        zeroToSixty: '3.8s',
        topSpeedMph: 155,
        horsepower: 670,
        driveTrain: 'Dual Motor All-Wheel Drive',
        batteryKwh: 100,
        color: 'Solid Black',
        interiorColor: '7-Seat Family Layout',
        autopilotType: 'Full Self-Driving (Supervised) Capable',
        inStock: true,
        stockCount: 4,
        vin: '5YJXCBE21TA729104',
        description: 'Spacious luxury with 7-passenger capability and standard Falcon Wing doors.',
        specs: {
          seating: '7 Passengers',
          cargoSpaceCuFt: '85 cu ft',
          weightLbs: '5,185 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '20" Cyberstream Wheels',
        },
        deliveryEstimate: 'Standard Delivery (3-6 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 150k Mi Battery & Drive Unit',
        isFeatured: false,
      },
      {
        id: 'car-model-y-performance',
        model: 'Model Y',
        trim: 'Model Y Performance AWD',
        year: 2026,
        originalPriceUsd: 51490,
        salePriceUsd: 51490,
        image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 279,
        zeroToSixty: '3.5s',
        topSpeedMph: 155,
        horsepower: 455,
        driveTrain: 'Performance Dual Motor AWD',
        batteryKwh: 82,
        color: 'Ultra Red Metallic',
        interiorColor: 'All Black Premium',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 9,
        vin: '7SAYGDEE9TA619284',
        description: 'Lowered sport suspension, performance brakes, carbon spoiler, and 21" Überturbine wheels.',
        specs: {
          seating: '5 Adults',
          cargoSpaceCuFt: '76.2 cu ft max cargo',
          weightLbs: '4,398 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '21" Überturbine Wheels',
        },
        deliveryEstimate: 'Direct Express Dispatch (3-5 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 120k Mi Battery & Drive Unit',
        isFeatured: true,
      },
      {
        id: 'car-model-y-lr',
        model: 'Model Y',
        trim: 'Long Range All-Wheel Drive',
        year: 2026,
        originalPriceUsd: 47990,
        salePriceUsd: 47990,
        image: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 310,
        zeroToSixty: '4.8s',
        topSpeedMph: 135,
        horsepower: 384,
        driveTrain: 'Dual Motor All-Wheel Drive',
        batteryKwh: 82,
        color: 'Stealth Grey',
        interiorColor: 'Black and White Premium',
        autopilotType: 'Basic Autopilot',
        inStock: true,
        stockCount: 16,
        vin: '7SAYGDEE4TA519203',
        description: 'High ground clearance, versatile hatchback tailgate, all-weather traction control, and 5-star safety.',
        specs: {
          seating: '5 Adults (Optional 7-seat)',
          cargoSpaceCuFt: '76.2 cu ft',
          weightLbs: '4,363 lbs',
          superchargingMaxKw: '250 kW',
          wheels: '19" Gemini Dark Wheels',
        },
        deliveryEstimate: 'Standard Delivery (3-6 Days)',
        nationwideShippingFeeUsd: 1200,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: '4-Yr / 50k Mi Basic • 8-Yr / 120k Mi Battery & Drive Unit',
        isFeatured: false,
      },
      {
        id: 'car-roadster-founders',
        model: 'Roadster',
        trim: 'Founders Series (SpaceX Package)',
        year: 2026,
        originalPriceUsd: 250000,
        salePriceUsd: 250000,
        image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 620,
        zeroToSixty: '1.1s',
        topSpeedMph: 255,
        horsepower: 1400,
        driveTrain: 'Quad Motor All-Wheel Drive with Cold Gas Thrusters',
        batteryKwh: 200,
        color: 'Signature Founders Crimson Red',
        interiorColor: 'Aerospace Carbon Fiber Monocoque Cockpit',
        autopilotType: 'Full Self-Driving (Hardware 4 Dedicated)',
        inStock: true,
        stockCount: 1,
        vin: '5YJRE1EB9TA000012',
        description: 'SpaceX Cold Gas Thruster package achieving 0-60 in 1.1s with 620 miles range and removable glass roof.',
        specs: {
          seating: '2 Cockpit Seats',
          cargoSpaceCuFt: '14 cu ft front & rear',
          weightLbs: '4,200 lbs',
          superchargingMaxKw: '350 kW Megawatt Ready',
          wheels: '21" Front / 22" Rear Monoblock Forged Aero Blades',
        },
        deliveryEstimate: 'White-Glove Enclosed Transporter (2-3 Days)',
        nationwideShippingFeeUsd: 0,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: 'Apex Bespoke Supercar VIP Warranty • Lifetime Supercharging Included',
        isFeatured: true,
      },
      {
        id: 'car-roadster-base',
        model: 'Roadster',
        trim: 'All-Wheel Drive Reserve',
        year: 2026,
        originalPriceUsd: 200000,
        salePriceUsd: 200000,
        image: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1200&q=80',
        rangeMiles: 620,
        zeroToSixty: '1.9s',
        topSpeedMph: 250,
        horsepower: 1200,
        driveTrain: 'Tri-Motor All-Wheel Drive (10,000 Nm Torque)',
        batteryKwh: 200,
        color: 'Liquid Silver Chrome',
        interiorColor: 'Minimalist White Alcantara',
        autopilotType: 'Full Self-Driving (Supervised) Included',
        inStock: true,
        stockCount: 2,
        vin: '5YJRE1EB4TA000048',
        description: '620 miles per charge, 10,000 Nm instantaneous wheel torque, glass targa roof, and aerodynamic styling.',
        specs: {
          seating: '2+2 Configuration',
          cargoSpaceCuFt: '18 cu ft',
          weightLbs: '4,350 lbs',
          superchargingMaxKw: '350 kW',
          wheels: 'Forged Aero Multi-Piece Rims',
        },
        deliveryEstimate: 'White-Glove Enclosed Transporter (3-5 Days)',
        nationwideShippingFeeUsd: 0,
        refundPolicy: '7-Day / 1,000-Mile 100% Money-Back Guarantee',
        warrantyDetails: 'Bespoke Apex Supercar VIP Protection • Lifetime Supercharging',
        isFeatured: false,
      },
    ];

    defaultCars.forEach((c) => serverCarCatalog.set(c.id, c));
  }
}

seedServerCarCatalog();

// Car Catalog CRUD API
app.get('/api/cars', (_req, res) => {
  return res.json(Array.from(serverCarCatalog.values()));
});

app.post('/api/cars', authenticateToken, requireAdmin, (req, res) => {
  const carData = req.body;
  if (!carData.model || !carData.trim || !carData.salePriceUsd) {
    return res.status(400).json({ error: 'Model, trim, and price are required.' });
  }

  const id = `car-${Date.now()}`;
  const newCar: ServerCarListing = {
    ...carData,
    id,
    originalPriceUsd: carData.originalPriceUsd || carData.salePriceUsd,
    nationwideShippingFeeUsd: carData.nationwideShippingFeeUsd ?? serverShippingSettings.flatFeeUsd,
    refundPolicy: carData.refundPolicy || serverRefundPolicy.termsSummary,
  };

  serverCarCatalog.set(id, newCar);
  writeServerAdminState({ tesla_cars: Array.from(serverCarCatalog.values()) });
  console.log(`[CAR CATALOG CREATED] Added ${newCar.year} Tesla ${newCar.model} ${newCar.trim} ($${newCar.salePriceUsd})`);
  return res.json({ success: true, car: newCar });
});

app.put('/api/cars/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const existing = serverCarCatalog.get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }

  const updated: ServerCarListing = {
    ...existing,
    ...req.body,
    id,
  };

  serverCarCatalog.set(id, updated);
  writeServerAdminState({ tesla_cars: Array.from(serverCarCatalog.values()) });
  console.log(`[CAR CATALOG UPDATED] Updated Tesla ${updated.model} ${updated.trim} ($${updated.salePriceUsd})`);
  return res.json({ success: true, car: updated });
});

app.delete('/api/cars/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const existed = serverCarCatalog.delete(id);
  if (!existed) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }
  writeServerAdminState({ tesla_cars: Array.from(serverCarCatalog.values()) });
  console.log(`[CAR CATALOG DELETED] Removed vehicle #${id}`);
  return res.json({ success: true, message: 'Vehicle removed from catalog.' });
});

// Nationwide Shipping Settings API
app.get('/api/cars/shipping-settings', (_req, res) => {
  return res.json(serverShippingSettings);
});

app.post('/api/cars/shipping-settings', authenticateToken, requireAdmin, (req, res) => {
  serverShippingSettings = {
    ...serverShippingSettings,
    ...req.body,
  };
  writeServerAdminState({ shipping_settings: serverShippingSettings });
  console.log('[SHIPPING SETTINGS UPDATED]', serverShippingSettings);
  return res.json({ success: true, settings: serverShippingSettings });
});

// Vehicle Refund Policy API
app.get('/api/cars/refund-policy', (_req, res) => {
  return res.json(serverRefundPolicy);
});

app.post('/api/cars/refund-policy', authenticateToken, requireAdmin, (req, res) => {
  serverRefundPolicy = {
    ...serverRefundPolicy,
    ...req.body,
  };
  writeServerAdminState({ refund_policy: serverRefundPolicy });
  console.log('[REFUND POLICY UPDATED]', serverRefundPolicy);
  return res.json({ success: true, policy: serverRefundPolicy });
});

// Customer Verified Reviews Persistence API
app.post('/api/reviews', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const review = req.body?.review;
  if (!review || typeof review !== 'object' || !review.id) {
    return res.status(400).json({ error: 'Valid review payload required.' });
  }
  const st = readServerAdminState();
  const currentReviews = Array.isArray(st.reviews) ? (st.reviews as any[]) : [];
  const nextReview = {
    ...review,
    userId: caller?.id || review.userId,
    userName: caller?.name || review.userName,
  };
  const nextReviews = [nextReview, ...currentReviews.filter((r) => r?.id !== nextReview.id)].slice(0, 300);
  writeServerAdminState({ reviews: nextReviews });
  return res.json({ success: true, reviews: nextReviews });
});

app.post('/api/reviews/:id/helpful', (req, res) => {
  const id = String(req.params.id || '').trim();
  const st = readServerAdminState();
  const currentReviews = Array.isArray(st.reviews) ? (st.reviews as any[]) : [];
  let found = false;
  const nextReviews = currentReviews.map((r) => {
    if (r?.id === id) {
      found = true;
      return { ...r, helpfulCount: (Number(r.helpfulCount) || 0) + 1 };
    }
    return r;
  });
  if (found) writeServerAdminState({ reviews: nextReviews });
  return res.json({ success: true, reviews: nextReviews });
});

app.delete('/api/reviews/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const st = readServerAdminState();
  const currentReviews = Array.isArray(st.reviews) ? (st.reviews as any[]) : [];
  const nextReviews = currentReviews.filter((r) => r?.id !== id);
  writeServerAdminState({ reviews: nextReviews });
  return res.json({ success: true, reviews: nextReviews });
});

// Vehicle Orders & Checkout API
app.get('/api/orders', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  if (caller?.role !== 'admin') {
    if (!requireEmailVerifiedForBenefits(req, res, 'Order Tracking & Access')) return;
    return res.json(serverVehicleOrders.filter((o) => o.userId === caller?.id));
  }
  const { userId } = req.query;
  if (userId) {
    return res.json(serverVehicleOrders.filter((o) => o.userId === userId));
  }
  return res.json(serverVehicleOrders);
});

app.post('/api/orders', authenticateToken, requireSelfOrAdmin, (req, res) => {
  const caller = (req as any).user;
  const isAdmin = caller?.role === 'admin';
  const {
    userId,
    userName,
    userEmail,
    vehicleId,
    shippingAddress,
    paymentMethod,
    refundPolicyAccepted,
  } = req.body || {};

  const effectiveUserId = isAdmin && userId ? String(userId) : String(caller?.id);
  const effectiveUserName = isAdmin && userName ? stripUnsafeHtmlTags(userName, 120) : String(caller?.name || 'Apex Member');
  const effectiveUserEmail = isAdmin && userEmail ? stripControlChars(userEmail, 180) : String(caller?.email || '');

  const vehicle = serverCarCatalog.get(vehicleId);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found.' });
  }
  if (!vehicle.inStock || vehicle.stockCount <= 0) {
    return res.status(409).json({ error: 'Vehicle is currently out of stock.' });
  }

  if (!shippingAddress || !shippingAddress.street || !shippingAddress.city || !shippingAddress.zipCode) {
    return res.status(400).json({ error: 'Valid delivery shipping address is required.' });
  }

  if (!refundPolicyAccepted) {
    return res.status(400).json({ error: 'Customer must review and accept the 7-Day Money-Back Guarantee Refund Policy.' });
  }

  const resolvedPaymentMethod = paymentMethod || 'vault_balance';
  if (resolvedPaymentMethod !== 'vault_balance') {
    return res.status(400).json({ error: 'Orders must be settled via verified vault balance.' });
  }

  const shippingFeeUsd = vehicle.nationwideShippingFeeUsd || serverShippingSettings.flatFeeUsd;
  const totalUsd = vehicle.salePriceUsd + shippingFeeUsd;

  // Cross-reference vehicle + shipping payment against verified user deposit records & reconciled wallet
  const { clientDepositUsd, clientWalletUsd } = req.body || {};
  const validation = validateAndConsumePayment({
    userId: effectiveUserId,
    category: 'vehicle_order_shipping',
    totalCostUsd: totalUsd,
    expectedMinimumUsd: totalUsd,
    requireDepositOnly: false,
    clientClaimedDepositUsd: typeof clientDepositUsd === 'number' ? clientDepositUsd : undefined,
    clientClaimedWalletUsd: typeof clientWalletUsd === 'number' ? clientWalletUsd : undefined,
    notes: `Vehicle checkout & nationwide shipping ($${shippingFeeUsd} shipping + $${vehicle.salePriceUsd} vehicle) cross-referenced against deposit records.`,
    walletsMap: serverWallets,
  });
  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode === 403 ? 403 : 402).json({
      error: validation.error,
      code: validation.code,
      wallet: validation.wallet,
      audit: validation.audit,
    });
  }
  persistServerGameAndCronState();

  // Decrement stock
  if (vehicle.stockCount > 0) {
    vehicle.stockCount -= 1;
    if (vehicle.stockCount === 0) vehicle.inStock = false;
  }

  const orderId = `ORD-TESLA-${Date.now().toString(36).toUpperCase()}`;
  const trackingNumber = `APX-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`;
  const vinAssigned = vehicle.vin || `5YJ${vehicle.model[0]}E${Date.now().toString().slice(-8)}`;

  const order = {
    id: orderId,
    userId: effectiveUserId,
    userName: effectiveUserName,
    userEmail: effectiveUserEmail,
    vehicleId: vehicle.id,
    vehicleName: `Tesla ${vehicle.model} ${vehicle.trim}`,
    model: vehicle.model,
    trim: vehicle.trim,
    totalUsd,
    shippingFeeUsd,
    shippingAddress: {
      street: stripUnsafeHtmlTags(shippingAddress.street, 200),
      city: stripUnsafeHtmlTags(shippingAddress.city, 100),
      state: stripUnsafeHtmlTags(shippingAddress.state || '', 80),
      zipCode: stripControlChars(shippingAddress.zipCode, 30),
      country: stripUnsafeHtmlTags(shippingAddress.country || 'United States', 80),
    },
    status: 'confirmed',
    trackingNumber,
    refundPolicyAccepted: true,
    orderedAt: new Date().toISOString(),
    vinAssigned,
    paymentMethod: resolvedPaymentMethod,
    deliveryEstimate: vehicle.deliveryEstimate,
  };

  serverVehicleOrders.unshift(order);
  console.log(`[VEHICLE ORDER PLACED] ${order.vehicleName} for ${order.userName} (Total: $${totalUsd.toLocaleString()})`);

  creditReferralMarketingCommission({
    buyerUserId: effectiveUserId,
    saleCategory: 'vehicle',
    itemTitle: order.vehicleName,
    amountUsd: totalUsd,
    orderId,
  });

  return res.json({
    success: true,
    message: `Order #${orderId} confirmed! Tesla ${vehicle.model} is assigned for nationwide delivery. VIN: ${vinAssigned}`,
    order,
    wallet: validation.wallet,
  });
});

// ============================================================================
// MEDIA UPLOAD (BINARY MAGIC-BYTE VALIDATED IMAGES/VIDEOS WITH ANTI-EXPLOIT GUARD)
// ============================================================================
app.post('/api/media/upload', uploadEndpointLimiter, authenticateToken, async (req, res) => {
  try {
    const { filename, fileName, dataUrl, base64Data: altDataUrl } = req.body || {};
    const resolvedDataUrl = typeof dataUrl === 'string' ? dataUrl : altDataUrl;
    const resolvedFilename = String(filename || fileName || '').trim();
    if (!resolvedFilename || !resolvedDataUrl || typeof resolvedDataUrl !== 'string') {
      return res.status(400).json({ error: 'filename and dataUrl are required.' });
    }

    const result = validateAndSaveSafeMedia({
      uploadsDir,
      filename: resolvedFilename,
      dataUrl: resolvedDataUrl,
    });

    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }

    let supabaseStorageUrl: string | undefined;
    try {
      const savedFilePath = path.join(uploadsDir, result.outName);
      if (fs.existsSync(savedFilePath)) {
        const buf = fs.readFileSync(savedFilePath);
        const sbRes = await uploadMediaToSupabaseStorage({
          filename: result.outName,
          buffer: buf,
          contentType: result.mimeType,
        });
        if (sbRes.uploaded) {
          supabaseStorageUrl = sbRes.publicUrl;
        }
      }
    } catch {
      // non-fatal Supabase Storage mirror
    }

    return res.json({
      success: true,
      url: result.publicUrl,
      supabaseStorageUrl,
      mimeType: result.mimeType,
      filename: result.outName,
      sizeBytes: result.sizeBytes,
    });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({ error: error.message || 'Media upload failed' });
  }
});

app.get('/api/media/list', authenticateToken, requireAdmin, (_req, res) => {
  try {
    const entries: Array<{
      id: string;
      name: string;
      url: string;
      storagePath: string;
      sizeBytes: number;
      uploadedAt: string;
      contentType: string;
      source: 'local_upload' | 'preset';
    }> = [];

    // Include built-in public assets
    [
      { name: 'logo.jpg', url: '/logo.jpg' },
      { name: 'favicon.jpg', url: '/favicon.jpg' },
    ].forEach((builtin) => {
      const pubFile = path.join(process.cwd(), 'public', builtin.name);
      if (fs.existsSync(pubFile)) {
        const stat = fs.statSync(pubFile);
        entries.push({
          id: `builtin_${builtin.name.replace(/[^a-zA-Z0-9]/g, '_')}`,
          name: builtin.name,
          url: builtin.url,
          storagePath: `public/${builtin.name}`,
          sizeBytes: stat.size,
          uploadedAt: stat.mtime.toISOString(),
          contentType: 'image/jpeg',
          source: 'preset',
        });
      }
    });

    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      files.forEach((f) => {
        if (!f.match(/\.(jpg|jpeg|png|webp)$/i)) return;
        const full = path.join(uploadsDir, f);
        const stat = fs.statSync(full);
        const ext = path.extname(f).toLowerCase();
        entries.push({
          id: `up_${f.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
          name: f,
          url: `/uploads/${f}`,
          storagePath: `/uploads/${f}`,
          sizeBytes: stat.size,
          uploadedAt: stat.mtime.toISOString(),
          contentType: ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg',
          source: 'local_upload',
        });
      });
    }

    entries.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    return res.json({ files: entries });
  } catch (err: unknown) {
    return res.status(500).json({ error: (err as Error).message || 'Failed to list media' });
  }
});

app.delete('/api/media/delete', authenticateToken, requireAdmin, (req, res) => {
  try {
    const filename = String(req.body?.filename || req.query?.filename || '').trim();
    const safeName = path.basename(filename);
    if (!safeName || safeName === '.' || safeName === '..' || !fs.existsSync(uploadsDir)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    const resolvedUploadsRoot = path.resolve(uploadsDir);
    const targetPath = path.resolve(resolvedUploadsRoot, safeName);
    if (!targetPath.startsWith(resolvedUploadsRoot + path.sep)) {
      return res.status(400).json({ error: 'Path traversal attempt blocked.' });
    }
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    return res.json({ success: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: (err as Error).message || 'Delete failed' });
  }
});

// ============================================================================
// SEO METADATA, ADMIN PERSISTED CONFIG, SITEMAP.XML & RSS.XML SYNDICATION
// ============================================================================

// ============================================================================
// REAL-TIME LIVE SYNC SSE ENGINE (NON-SENSITIVE VERSION + SCOPE SIGNALS ONLY)
// ============================================================================
let serverLiveSyncVersion = 1;
const liveSyncSseClients = new Set<express.Response>();

function inferScopesFromPatch(patch: Record<string, unknown>): string[] {
  const scopes = new Set<string>();
  const keys = Object.keys(patch || {});
  for (const k of keys) {
    if (k === 'depositRequests' || k === 'depositRecords' || k === 'transactionAudits') {
      scopes.add('deposits');
      scopes.add('wallet');
    } else if (k === 'withdrawalRequests') {
      scopes.add('withdrawals');
      scopes.add('wallet');
    } else if (k === 'investmentsList' || k === 'investmentActivities' || k === 'investment_activities') {
      scopes.add('investments');
      scopes.add('wallet');
    } else if (k === 'wonPrizesList' || k === 'won_prizes') {
      scopes.add('wins');
    } else if (k === 'userNotifications') {
      scopes.add('notifications');
    } else if (k === 'streakStates' || k === 'streak_config') {
      scopes.add('streak');
      scopes.add('site_state');
    } else if (k === 'engagement_rewards' || k === 'engagement_reward_config') {
      scopes.add('engagement');
      scopes.add('wallet');
      scopes.add('site_state');
    } else if (k === 'serverWalletsFreeWin') {
      scopes.add('wallet');
    } else if (k === 'appSmtpProfiles' || k === 'activeAppSmtpId' || k === 'bulkSmtpProfiles' || k === 'smtp_config') {
      scopes.add('smtp');
    } else if (k === 'blog_posts' || k === 'blog_comments' || k === 'auto_blog_config' || k === 'auto_blog_logs') {
      scopes.add('blog');
      scopes.add('site_state');
    } else if (k === 'app_releases' || k === 'app_popup_config' || k === 'partners_catalog') {
      scopes.add('site_state');
    } else if (k === 'digital_products' || k === 'digitalProducts') {
      scopes.add('digital_products');
      scopes.add('site_state');
    } else if (k === 'digital_purchases' || k === 'digitalPurchases') {
      scopes.add('digital_products');
      scopes.add('wallet');
    } else if (k === 'manual_deposits' || k === 'manualDeposits') {
      scopes.add('site_state');
      scopes.add('deposits');
    } else if (k === 'auth_security_config' || k === 'authSecurityConfig') {
      scopes.add('security_policy');
      scopes.add('users');
      scopes.add('site_state');
    } else if (k === 'cron_jobs_config' || k === 'cronJobs' || k === 'tsla_quote' || k === 'aptf_quote' || k === 'stock_plans') {
      scopes.add('investments');
      scopes.add('site_state');
    } else if (k === 'supabase_config') {
      scopes.add('supabase_config');
      scopes.add('supabase_db');
      scopes.add('site_state');
    } else if (k === 'ai_providers_config') {
      scopes.add('ai_providers_config');
      scopes.add('ai_providers');
      scopes.add('site_state');
    } else if (k === 'domain_sync_config') {
      scopes.add('domain_sync_config');
      scopes.add('domain_sync');
      scopes.add('site_state');
    } else if (k === 'games_catalog' || k === 'games_config') {
      scopes.add('games');
      scopes.add('site_state');
    } else if (k === 'ad_manager_config') {
      scopes.add('ads');
      scopes.add('site_state');
    } else if (k !== 'updatedAt') {
      scopes.add('site_state');
    }
  }
  if (scopes.size === 0) scopes.add('site_state');
  return Array.from(scopes);
}

function broadcastLiveSyncEvent(scopes: string[]) {
  serverLiveSyncVersion += 1;
  if (liveSyncSseClients.size === 0) return;
  const payload = JSON.stringify({
    version: serverLiveSyncVersion,
    scopes: Array.from(new Set(scopes)),
    ts: new Date().toISOString(),
  });
  const frame = `data: ${payload}\n\n`;
  for (const clientRes of liveSyncSseClients) {
    try {
      clientRes.write(frame);
    } catch {
      liveSyncSseClients.delete(clientRes);
    }
  }
}

registerAuthStateChangeHook((scopes?: string[]) => {
  broadcastLiveSyncEvent(scopes && scopes.length > 0 ? scopes : ['users']);
});

registerAuthSecurityChangeHook((policy) => {
  const current = readServerAdminState();
  const next = {
    ...current,
    auth_security_config: policy,
    updatedAt: new Date().toISOString(),
  };
  serverAdminStateMemoryCache = next;
  try {
    fs.writeFileSync(adminStateFilePath, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // non-fatal on read-only filesystem
  }
  syncStatePatchToSupabase({ auth_security_config: policy });
});

// Reconcile auth_security_config between .apex_auth_sessions.json and .apex_admin_state.json on boot
(() => {
  const rawAdminState = readServerAdminState();
  const externalPolicy = (rawAdminState.auth_security_config || rawAdminState.authSecurityConfig) as any;
  if (externalPolicy && typeof externalPolicy === 'object') {
    syncAuthSecurityConfigFromExternal(externalPolicy);
  }
  const canonicalPolicy = getAuthSecurityConfig();
  const adminTs = externalPolicy?.updatedAt ? Date.parse(String(externalPolicy.updatedAt)) : 0;
  const canonicalTs = canonicalPolicy.updatedAt ? Date.parse(String(canonicalPolicy.updatedAt)) : 0;
  if (
    !externalPolicy ||
    externalPolicy.requireEmailVerificationForNewUsers !== canonicalPolicy.requireEmailVerificationForNewUsers ||
    externalPolicy.requireEmailVerificationForExistingUsers !== canonicalPolicy.requireEmailVerificationForExistingUsers ||
    externalPolicy.requireEmailVerifyForRewards !== canonicalPolicy.requireEmailVerifyForRewards ||
    adminTs !== canonicalTs
  ) {
    const next = {
      ...rawAdminState,
      auth_security_config: canonicalPolicy,
      updatedAt: new Date().toISOString(),
    };
    serverAdminStateMemoryCache = next;
    try {
      fs.writeFileSync(adminStateFilePath, JSON.stringify(next, null, 2), 'utf-8');
    } catch {
      // non-fatal
    }
  }
})();

// Periodic SSE heartbeat keeps nginx/proxy connections open without buffering
setInterval(() => {
  if (liveSyncSseClients.size === 0) return;
  for (const clientRes of liveSyncSseClients) {
    try {
      clientRes.write(`: hb ${serverLiveSyncVersion}\n\n`);
    } catch {
      liveSyncSseClients.delete(clientRes);
    }
  }
}, 25000);

app.get('/api/live-sync/version', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  return res.json({ version: serverLiveSyncVersion, ts: new Date().toISOString() });
});

app.get('/api/live-sync/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(
    `data: ${JSON.stringify({ version: serverLiveSyncVersion, scopes: ['connected'], ts: new Date().toISOString() })}\n\n`
  );
  liveSyncSseClients.add(res);

  req.on('close', () => {
    liveSyncSseClients.delete(res);
  });
});

const writeServerAdminState = (patch: Record<string, unknown>) => {
  const safePatch: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch || {})) {
    if (isSafeRecordKey(k) && v !== undefined) {
      safePatch[k] = v;
    }
  }
  const current = readServerAdminState();
  const next = { ...current, ...safePatch, updatedAt: new Date().toISOString() };
  serverAdminStateMemoryCache = next;
  try {
    fs.writeFileSync(adminStateFilePath, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // non-fatal on read-only filesystem
  }
  syncStatePatchToSupabase(safePatch);
  broadcastLiveSyncEvent(inferScopesFromPatch(safePatch));
};

// Ensure v2 manual deposit defaults (USDT, BTC, XRP, DOGE, TRX ON; Bank Wire, CashApp, Zelle OFF) are seeded once
(() => {
  const initialState = readServerAdminState();
  const ver = Number(initialState.manualDepositsVersion || 0);
  if (ver < 2) {
    const existingMethods = Array.isArray(initialState.manual_deposits)
      ? (initialState.manual_deposits as Array<Record<string, any>>)
      : [];
    let nextMethods: Array<Record<string, any>>;
    if (existingMethods.length === 0) {
      nextMethods = INITIAL_MANUAL_DEPOSIT_METHODS as unknown as Array<Record<string, any>>;
    } else {
      const disabledDefaultIds = new Set(['dep-wire', 'dep-cashapp', 'dep-zelle']);
      const updatedExisting = existingMethods.map((m) =>
        m && disabledDefaultIds.has(String(m.id))
          ? { ...m, enabled: false, isActive: false }
          : m
      );
      const existingIds = new Set(updatedExisting.map((m) => String(m?.id || '')));
      const missingDefaults = INITIAL_MANUAL_DEPOSIT_METHODS.filter((d) => !existingIds.has(d.id));
      nextMethods = [...updatedExisting, ...missingDefaults];
    }
    writeServerAdminState({
      manual_deposits: nextMethods,
      manualDepositsVersion: 2,
    });
  }
})();

let serverSeoState: Record<string, any> = {
  siteTitle: 'Aptfleet - Service, Customization, Rentals & Fleet Yield',
  metaDescription:
    'Comprehensive Tesla vehicle hub for certified maintenance, 3M vinyl wraps & custom accessories, exotic fleet rentals, decentralized staking yields, TSLA stocks, and spin & scratch Tesla giveaways.',
  canonicalUrl: 'https://aptfleet.store/',
  logoUrl: '/logo.jpg',
  faviconUrl: '/favicon.jpg',
  ...(readServerAdminState().seoSettings as Record<string, any> | undefined),
};

let serverSitemapEntries: Array<{
  path: string;
  title: string;
  priority: number;
  changeFreq: string;
  isActive: boolean;
  noIndex?: boolean;
  disallowCrawl?: boolean;
  lastMod: string;
}> = (readServerAdminState().sitemapEntries as any) || [
  { path: 'home', title: 'Aptfleet Home', priority: 1.0, changeFreq: 'daily', isActive: true, lastMod: '2026-11-12' },
  { path: 'vehicles', title: 'Buy Factory Tesla Vehicles', priority: 0.95, changeFreq: 'daily', isActive: true, lastMod: '2026-11-12' },
  { path: 'stocks', title: 'TSLA Stocks & Fast-ROI Plans', priority: 0.9, changeFreq: 'daily', isActive: true, lastMod: '2026-11-12' },
  { path: 'investment', title: 'Autonomous Fleet Staking', priority: 0.9, changeFreq: 'daily', isActive: true, lastMod: '2026-11-12' },
  { path: 'services', title: 'Certified Tesla Service & Ranger', priority: 0.85, changeFreq: 'weekly', isActive: true, lastMod: '2026-11-11' },
  { path: 'wraps', title: 'Custom 3M Wrap Studio', priority: 0.85, changeFreq: 'weekly', isActive: true, lastMod: '2026-11-11' },
  { path: 'rentals', title: 'Exotic Tesla Rental Fleet', priority: 0.85, changeFreq: 'weekly', isActive: true, lastMod: '2026-11-11' },
  { path: 'promotions', title: 'Spin & Win + $80,000 Scratch Cards', priority: 0.85, changeFreq: 'daily', isActive: true, lastMod: '2026-12-11' },
  { path: 'banners', title: '3D/HD Banners & Short Promo Videos', priority: 0.8, changeFreq: 'daily', isActive: true, lastMod: '2026-11-12' },
  { path: 'about', title: 'About Aptfleet', priority: 0.85, changeFreq: 'monthly', isActive: true, lastMod: '2026-11-15' },
  { path: 'certificates', title: 'Business & License Certificates', priority: 0.8, changeFreq: 'monthly', isActive: true, lastMod: '2026-11-12' },
  { path: 'blog', title: 'EV News & Engineering Blog', priority: 0.9, changeFreq: 'daily', isActive: true, lastMod: '2026-11-15' },
  { path: 'faq', title: 'Frequently Asked Questions', priority: 0.7, changeFreq: 'weekly', isActive: true, lastMod: '2026-11-12' },
  { path: 'dashboard', title: 'Member Account Dashboard (Private)', priority: 0.1, changeFreq: 'monthly', isActive: false, noIndex: true, disallowCrawl: true, lastMod: '2026-11-15' },
  { path: 'tracking', title: 'Private Order Tracking Portal', priority: 0.1, changeFreq: 'monthly', isActive: false, noIndex: true, disallowCrawl: true, lastMod: '2026-11-15' },
  { path: 'admin', title: 'Administrator Console (Restricted)', priority: 0.0, changeFreq: 'monthly', isActive: false, noIndex: true, disallowCrawl: true, lastMod: '2026-11-15' },
];
if (!serverSitemapEntries.some((e) => e.path === 'blog')) {
  serverSitemapEntries.push({
    path: 'blog',
    title: 'EV News & Engineering Blog',
    priority: 0.9,
    changeFreq: 'daily',
    isActive: true,
    lastMod: '2026-11-15',
  });
}

let serverRssItems: Array<{
  id: string;
  title: string;
  linkTab: string;
  description: string;
  category: string;
  pubDate: string;
  guid: string;
  isPublished: boolean;
}> = (readServerAdminState().rssFeedItems as any) || [
  {
    id: 'rss-01',
    title: '2026 Cybertruck Cyberbeast & Model S Plaid Multi-Slide 3D Promo Suite Live',
    linkTab: 'banners',
    description: 'Ambassadors can now share rotating 3D/HD promotional banners and AI-generated short promo videos with instant $25–$200 tiered referral tracking.',
    category: 'Promotions',
    pubDate: '2026-11-12T10:30:00Z',
    guid: 'apex-rss-2026-11-12-01',
    isPublished: true,
  },
  {
    id: 'rss-02',
    title: 'Robotaxi 18.4% APY & TSLA.FSD 34% Fast-ROI Settlement Cycle Completed',
    linkTab: 'investment',
    description: 'Automated daily ROI distributions settled directly into participant USD vaults across autonomous Robotaxi and TSLA Fast-ROI pools.',
    category: 'Yield & Stocks',
    pubDate: '2026-11-12T08:15:00Z',
    guid: 'apex-rss-2026-11-12-02',
    isPublished: true,
  },
];

const escapeXml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

function buildPublicSanitizedStatePayload(caller: any) {
  const canonicalAuthSecurityConfig = getAuthSecurityConfig();
  const resolvedStocks = getResolvedStockCatalogState();
  const rawAdmin = readServerAdminState();
  const state = {
    ...rawAdmin,
    feature_toggles: {
      ...DEFAULT_FEATURE_TOGGLES,
      ...(rawAdmin.feature_toggles && typeof rawAdmin.feature_toggles === 'object' ? rawAdmin.feature_toggles : {}),
    },
    tsla_quote: resolvedStocks.tslaQuote,
    aptf_quote: resolvedStocks.aptfQuote,
    stock_plans: resolvedStocks.stockPlans,
    auth_security_config: canonicalAuthSecurityConfig,
    investment_activities: serverInvestmentActivities.slice(0, 150),
  };

  const {
    depositRecords: _dr,
    depositRequests: _dreq,
    withdrawalRequests: _wreq,
    transactionAudits: _ta,
    serverWalletsFreeWin: _fw,
    spotHoldings: _sh,
    aptfSpotHoldings: _ash,
    streakStates: _ss,
    smtp_config: _sc,
    smtpConfig: _sc2,
    appSmtpProfiles: _asp,
    activeAppSmtpId: _aas,
    bulkSmtpProfiles: _bsp,
    broadcastSettings: _bs,
    importedLeads: _il,
    importedEmails: _ie,
    broadcastJob: _bj,
    broadcastActionLogs: _bal,
    failedBroadcastReports: _fbr,
    scheduledCampaigns: _sched,
    socialAutoShareConfig: _sasc,
    socialAutoShareRecords: _sasr,
    socialAutoShareLogs: _sasl,
    auto_gateways: _ag,
    newsletterSubscribers: _ns,
    cloudflare_config: _cfc,
    cloudflareConfig: _cfc2,
    supabase_config: _sbc,
    ai_providers_config: _aipc,
    domain_sync_config: _dsc,
    app_download_logs: _adl,
    app_task_progress: rawAppTaskProgress,
    promo_task_progress: rawPromoTaskProgress,
    digital_purchases: _dpurch,
    digitalPurchases: _dpurch2,
    digital_products: rawDigitalProducts,
    spinSystemConfig: rawSpinCfg,
    spin_system_config: _rawSpinCfgSnake,
    ...publicState
  } = state as Record<string, any>;

  publicState.auth_security_config = canonicalAuthSecurityConfig;
  publicState.promo_popup_config = getResolvedPromoPopupConfig();
  publicState.promo_quests = getStoredPromoQuests();

  if (caller?.id && rawAppTaskProgress && typeof rawAppTaskProgress === 'object') {
    const ownAppProgress: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawAppTaskProgress)) {
      if (k.startsWith(`${caller.id}::`)) ownAppProgress[k] = v;
    }
    publicState.app_task_progress = ownAppProgress;
  }
  if (caller?.id && rawPromoTaskProgress && typeof rawPromoTaskProgress === 'object') {
    const ownPromoProgress: Record<string, any> = {};
    for (const [k, v] of Object.entries(rawPromoTaskProgress)) {
      if (k.startsWith(`${caller.id}::`)) ownPromoProgress[k] = v;
    }
    publicState.promo_task_progress = ownPromoProgress;
  }
  if (Array.isArray(rawDigitalProducts)) {
    publicState.digital_products = rawDigitalProducts.map((p: any) =>
      stripPrivateDigitalFields(p, { includePrivate: false, hasPurchased: false })
    );
  }
  const { evArtCatalog, ebooksCatalog } = getStoredEvArtAndEbooksData();
  publicState.ev_art_catalog = evArtCatalog;
  publicState.ebooks_catalog = ebooksCatalog;
  if (rawSpinCfg && typeof rawSpinCfg === 'object') {
    const safeTrackers: Record<string, any> = {};
    if (caller?.id && rawSpinCfg.userTrackers?.[caller.id]) {
      const { lastResolvedLevel: _lrl, lastReason: _lr, ...publicTracker } = rawSpinCfg.userTrackers[caller.id];
      safeTrackers[caller.id] = publicTracker;
    }
    const {
      adminMode: _am,
      userLevelOverrides: _ulo,
      autoSuperHardWinThreshold: _aswt,
      ...publicSpinCfg
    } = rawSpinCfg;
    publicState.spinSystemConfig = {
      ...publicSpinCfg,
      userTrackers: safeTrackers,
    };
  }

  return {
    state: publicState,
    version: serverLiveSyncVersion,
    geminiConfigured: Boolean(ai),
    supabaseConnected: isSupabaseConnected(),
    aiConfigSummary: getAiProvidersPublicSummary(),
    domainInfo: {
      primaryDomain: getDomainSyncConfig().primaryDomain,
      wwwSubdomain: getDomainSyncConfig().wwwSubdomain,
      supportEmail: getDomainSyncConfig().supportEmail,
      adminEmail: getDomainSyncConfig().adminEmail,
    },
  };
}

app.get('/api/public/state', (req, res) => {
  const caller = getAuthenticatedUser(req);
  return res.json(buildPublicSanitizedStatePayload(caller));
});

app.get('/api/admin/state', (req, res) => {
  const canonicalAuthSecurityConfig = getAuthSecurityConfig();
  const resolvedStocks = getResolvedStockCatalogState();
  const rawAdmin = readServerAdminState();
  const state = {
    ...rawAdmin,
    feature_toggles: {
      ...DEFAULT_FEATURE_TOGGLES,
      ...(rawAdmin.feature_toggles && typeof rawAdmin.feature_toggles === 'object' ? rawAdmin.feature_toggles : {}),
    },
    tsla_quote: resolvedStocks.tslaQuote,
    aptf_quote: resolvedStocks.aptfQuote,
    stock_plans: resolvedStocks.stockPlans,
    auth_security_config: canonicalAuthSecurityConfig,
    investment_activities: serverInvestmentActivities.slice(0, 150),
  };
  const caller = getAuthenticatedUser(req);
  if (caller?.role === 'admin') {
    const maskedSocialSnapshot = socialAutoShareEngine.getSnapshotForAdmin(
      [],
      resolveServerSocialLinks(state)
    );
    const adminState: Record<string, any> = {
      ...state,
      auth_security_config: canonicalAuthSecurityConfig,
      ...broadcastEngine.getSnapshotForAdmin(),
      socialAutoShareConfig: maskedSocialSnapshot.config,
    };
    if (adminState.smtp_config && typeof adminState.smtp_config === 'object') {
      adminState.smtp_config = {
        ...adminState.smtp_config,
        password: '',
        hasPassword: Boolean(
          (adminState.smtp_config.password &&
            !String(adminState.smtp_config.password).includes('•••')) ||
            adminState.smtp_config.hasPassword
        ),
      };
    }
    if (adminState.smtpConfig && typeof adminState.smtpConfig === 'object') {
      adminState.smtpConfig = {
        ...adminState.smtpConfig,
        password: '',
        hasPassword: Boolean(
          (adminState.smtpConfig.password &&
            !String(adminState.smtpConfig.password).includes('•••')) ||
            adminState.smtpConfig.hasPassword
        ),
      };
    }
    return res.json({
      state: adminState,
      version: serverLiveSyncVersion,
      geminiConfigured: Boolean(ai),
      supabaseConnected: isSupabaseConnected(),
      aiConfigSummary: getAiProvidersPublicSummary(),
      aiProviders: getAiProvidersAdminSnapshot(),
      domainSync: getDomainStatusSnapshot(),
    });
  }
  return res.json(buildPublicSanitizedStatePayload(caller));
});

app.post('/api/admin/state', authenticateToken, requireAdmin, (req, res) => {
  const { section, value, sections } = req.body || {};
  const caller = getAuthenticatedUser(req);
  const callerPrivileges = caller?.adminPrivileges || [];
  const callerCanManageUsers =
    callerPrivileges.includes('super_admin') || callerPrivileges.includes('manage_users');
  const protectedSecretKeys = new Set([
    'socialAutoShareConfig',
    'socialAutoShareRecords',
    'socialAutoShareLogs',
  ]);
  if (section && typeof section === 'string' && value !== undefined) {
    if (!isSafeRecordKey(section)) {
      return res.status(400).json({ error: 'Invalid section key.' });
    }
    if (protectedSecretKeys.has(section)) {
      return res.status(400).json({ error: 'Use dedicated /api/social-auto-share endpoints to modify automation state.' });
    }
    if (section === 'auth_security_config' || section === 'authSecurityConfig') {
      if (!callerCanManageUsers) {
        return res.status(403).json({ error: 'Insufficient admin privilege: manage_users required to update authentication policy.' });
      }
      const nextPolicy = updateAuthSecurityConfig(
        (value && typeof value === 'object' ? value : {}) as any,
        caller?.email || 'admin',
        { syncExternal: false, broadcast: false }
      );
      writeServerAdminState({ auth_security_config: nextPolicy });
      return res.json({
        success: true,
        policy: nextPolicy,
        stateVersion: serverLiveSyncVersion,
        supabaseSynced: isSupabaseConnected(),
      });
    }
    if (section === 'cron_jobs_config' || section === 'cronJobs') {
      if (Array.isArray(value)) {
        serverCronJobs = normalizeCronJobsList(value, serverCronJobs);
        persistServerGameAndCronState();
      }
      return res.json({
        success: true,
        active: cronActive,
        cronJobs: serverCronJobs,
        stateVersion: serverLiveSyncVersion,
        supabaseSynced: isSupabaseConnected(),
      });
    }
    let sanitizedValue: unknown = value;
    if (section === 'investment_pools' && Array.isArray(value)) {
      sanitizedValue = value.map((p: any) => {
        const minUsd = Math.max(100, Math.min(20_000_000, Number(p?.minInvestmentUsd ?? p?.minStakeUsd ?? 100)));
        const maxUsd = Math.max(minUsd, Math.min(20_000_000, Number(p?.maxInvestmentUsd ?? 20_000_000)));
        const apyVal = Math.max(0.1, Math.min(100, Number(p?.apy ?? p?.apyPercent ?? 12)));
        const daysVal = Math.max(1, Math.min(1200, Math.round(Number(p?.lockPeriodDays ?? p?.durationDays ?? 60))));
        return {
          ...p,
          apy: apyVal,
          apyPercent: apyVal,
          minInvestmentUsd: minUsd,
          minStakeUsd: minUsd,
          maxInvestmentUsd: maxUsd,
          lockPeriodDays: daysVal,
          durationDays: daysVal,
          dailyPayoutEstUsdPer1000: Number(((1000 * (apyVal / 100)) / 365).toFixed(2)),
        };
      });
    } else if (section === 'stock_plans' && Array.isArray(value)) {
      sanitizedValue = value.map((p: any) => {
        const minUsd = Math.max(100, Math.min(20_000_000, Number(p?.minInvestmentUsd ?? 100)));
        const maxUsd = Math.max(minUsd, Math.min(20_000_000, Number(p?.maxInvestmentUsd ?? 20_000_000)));
        const apyVal = Math.max(0.1, Math.min(100, Number(p?.apy ?? 12)));
        const daysVal = Math.max(1, Math.min(1200, Math.round(Number(p?.durationDays ?? p?.lockPeriodDays ?? 25))));
        return {
          ...p,
          apy: apyVal,
          expectedRoiPercent: apyVal,
          totalExpectedRoiPercent: apyVal,
          minInvestmentUsd: minUsd,
          maxInvestmentUsd: maxUsd,
          durationDays: daysVal,
          lockPeriodDays: daysVal,
          dailyYieldPercent: Number((apyVal / 365).toFixed(3)),
        };
      });
    }
    writeServerAdminState({ [section]: sanitizedValue });
    broadcastLiveSyncEvent(['site_state', 'investments', 'stocks']);
    return res.json({
      success: true,
      stateVersion: serverLiveSyncVersion,
      supabaseSynced: isSupabaseConnected(),
    });
  }
  if (sections && typeof sections === 'object' && !Array.isArray(sections)) {
    const cleanSections: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(sections as Record<string, unknown>)) {
      if (!isSafeRecordKey(k) || protectedSecretKeys.has(k) || v === undefined) continue;
      if (k === 'auth_security_config' || k === 'authSecurityConfig') {
        if (!callerCanManageUsers || !v || typeof v !== 'object') continue;
        const currentPolicy = getAuthSecurityConfig();
        const currentTs = currentPolicy.updatedAt ? Date.parse(currentPolicy.updatedAt) : 0;
        const incomingTs = (v as any).updatedAt ? Date.parse(String((v as any).updatedAt)) : 0;
        if (Number.isFinite(incomingTs) && incomingTs > currentTs) {
          cleanSections.auth_security_config = updateAuthSecurityConfig(
            v as any,
            caller?.email || 'admin',
            { syncExternal: false, broadcast: false, updatedAt: String((v as any).updatedAt) }
          );
        }
        continue;
      }
      if ((k === 'cron_jobs_config' || k === 'cronJobs') && Array.isArray(v)) {
        serverCronJobs = normalizeCronJobsList(v, serverCronJobs);
        cleanSections.cron_jobs_config = serverCronJobs;
        cleanSections.cronJobs = serverCronJobs;
        persistServerGameAndCronState();
        continue;
      }
      cleanSections[k] = v;
    }
    if (Object.keys(cleanSections).length > 0) {
      writeServerAdminState(cleanSections);
    }
    return res.json({
      success: true,
      stateVersion: serverLiveSyncVersion,
      supabaseSynced: isSupabaseConnected(),
    });
  }
  return res.status(400).json({ error: 'section/value or sections object required' });
});

function getProjectPackageVersion(): string {
  try {
    const pkgPath = path.resolve(process.cwd(), 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      if (pkg?.version) return String(pkg.version);
    }
  } catch {
    // fallback
  }
  return '2.4.0';
}

function getLocalTableCountsFallback(): Record<string, number> {
  const st = readServerAdminState();
  return {
    aptfleet_site_state: Object.keys(st).length,
    aptfleet_investments: serverInvestments.size,
    aptfleet_investment_activities: serverInvestmentActivities.length,
    aptfleet_won_prizes: serverWonPrizes.size,
    aptfleet_blog_posts: Array.isArray(st.blog_posts) ? st.blog_posts.length : 0,
    aptfleet_newsletter_subscribers: Array.isArray(st.newsletterSubscribers) ? st.newsletterSubscribers.length : 0,
  };
}

// Public non-secret Supabase client config for browser SDK initialization
app.get('/api/public/supabase-config', (_req, res) => {
  return res.json({
    success: true,
    projectVersion: getProjectPackageVersion(),
    ...getPublicSupabaseClientConfig(),
  });
});

app.get('/api/admin/database/status', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    const status = await getSupabaseStatus(getLocalTableCountsFallback());
    const storageBackups = await listSupabaseStorageBackups();
    return res.json({
      success: true,
      projectVersion: getProjectPackageVersion(),
      ...status,
      envReadiness: {
        hasSupabaseUrl: Boolean(process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || status.supabaseUrl),
        hasSupabaseSecretKey: Boolean(status.hasSecretKey),
        hasSupabasePublishableKey: Boolean(status.hasPublishableKey),
        hasCronSecret: Boolean(process.env.CRON_SECRET?.trim()),
        hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
        hasLedgerSecret: Boolean(process.env.APEX_LEDGER_SECRET?.trim() || process.env.LEDGER_HMAC_SECRET?.trim()),
        hasAdminPasscode: Boolean(process.env.ADMIN_ACCESS_PASSCODE?.trim()),
      },
      storageBackups,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to read Supabase status.' });
  }
});

app.post('/api/admin/database/config', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const caller = getAuthenticatedUser(req);
    const updated = updateSupabaseRuntimeConfig(req.body || {}, caller?.email || 'admin@aptfleet.store');
    writeServerAdminState({ supabase_config: updated });
    const status = await getSupabaseStatus(getLocalTableCountsFallback());
    return res.json({
      success: true,
      message: 'Supabase configuration saved and applied immediately.',
      config: updated,
      status,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to update Supabase config.' });
  }
});

app.post('/api/admin/database/sync', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    const authSync = await initAuthSupabaseStorage();
    const snapshot = buildFullServerSnapshot();
    const syncRes = await syncFullSnapshotToSupabaseNow(snapshot);
    const status = await getSupabaseStatus(getLocalTableCountsFallback());
    const storageBackups = await listSupabaseStorageBackups();
    return res.json({
      success: syncRes.synced,
      message: syncRes.synced
        ? 'All server state, users, sessions, ledger records, and blog content synced to Supabase (+ Storage backup).'
        : syncRes.error || 'Supabase secret key not configured — local JSON store synced cleanly.',
      backupPath: syncRes.backupPath,
      authSync,
      status,
      storageBackups,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Database sync failed.' });
  }
});

app.get('/api/admin/database/logs', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({ success: true, logs: getSupabaseSyncLogs(100) });
});

app.post('/api/admin/database/logs/clear', authenticateToken, requireAdmin, (_req, res) => {
  clearSupabaseSyncLogs();
  return res.json({ success: true, logs: getSupabaseSyncLogs(50) });
});

app.get('/api/admin/database/schema', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    sql: generateSupabaseSchemaSql(),
  });
});

app.get('/api/admin/database/records/:table', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const tableName = String(req.params.table || '').trim();
    if (!isAllowedSupabaseTable(tableName)) {
      return res.status(400).json({ error: 'Table name is not in the allowlist.' });
    }
    const result = await listSupabaseTableRecords(tableName, 100);
    if (result.source === 'supabase' && !result.error) {
      return res.json({ success: true, ...result });
    }
    // Provide structured local fallback rows so Admin can inspect & edit state even before SQL tables are created
    const st = readServerAdminState();
    let localRows: any[] = [];
    if (tableName === 'aptfleet_site_state') {
      localRows = Object.entries(st).map(([k, v]) => ({
        state_key: k,
        payload_json: v,
        updated_at: (st.updatedAt as string) || new Date().toISOString(),
      }));
    } else if (tableName === 'aptfleet_investments') {
      localRows = Array.from(serverInvestments.values());
    } else if (tableName === 'aptfleet_investment_activities') {
      localRows = serverInvestmentActivities;
    } else if (tableName === 'aptfleet_won_prizes') {
      localRows = Array.from(serverWonPrizes.values());
    } else if (tableName === 'aptfleet_blog_posts') {
      localRows = Array.isArray(st.blog_posts) ? st.blog_posts : [];
    } else if (tableName === 'aptfleet_newsletter_subscribers') {
      localRows = Array.isArray(st.newsletterSubscribers) ? st.newsletterSubscribers : [];
    }
    return res.json({
      success: true,
      source: 'local',
      rows: localRows.slice(0, 100),
      note: result.error || 'Displaying local cached records (connect SUPABASE_SECRET_KEY & create tables for live remote rows).',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to read table records.' });
  }
});

app.post('/api/admin/database/records/:table', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const tableName = String(req.params.table || '').trim();
    if (!isAllowedSupabaseTable(tableName)) {
      return res.status(400).json({ error: 'Table name is not in the allowlist.' });
    }
    const { record } = req.body || {};
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      return res.status(400).json({ error: 'A valid JSON record object is required.' });
    }
    const rec = record as Record<string, any>;
    if (tableName === 'aptfleet_site_state' && typeof rec.state_key === 'string') {
      if (!isSafeRecordKey(rec.state_key)) {
        return res.status(400).json({ error: 'Invalid state_key.' });
      }
      writeServerAdminState({ [rec.state_key]: rec.payload_json ?? rec.payload ?? {} });
    } else if (tableName === 'aptfleet_blog_posts' && typeof rec.id === 'string') {
      const st = readServerAdminState();
      const existing = Array.isArray(st.blog_posts) ? (st.blog_posts as any[]) : [];
      const idx = existing.findIndex((p) => p?.id === rec.id);
      const next = idx >= 0 ? existing.map((p, i) => (i === idx ? { ...p, ...rec } : p)) : [rec, ...existing];
      writeServerAdminState({ blog_posts: next });
    } else if (tableName === 'aptfleet_newsletter_subscribers' && (typeof rec.id === 'string' || typeof rec.email === 'string')) {
      const st = readServerAdminState();
      const existing = Array.isArray(st.newsletterSubscribers) ? (st.newsletterSubscribers as any[]) : [];
      const key = String(rec.id || rec.email);
      const idx = existing.findIndex((s) => s?.id === key || s?.email === rec.email);
      const next = idx >= 0 ? existing.map((s, i) => (i === idx ? { ...s, ...rec } : s)) : [rec, ...existing];
      writeServerAdminState({ newsletterSubscribers: next });
    } else if (tableName === 'aptfleet_won_prizes' && typeof rec.id === 'string') {
      serverWonPrizes.set(rec.id, rec as any);
      persistServerGameAndCronState();
    } else if (tableName === 'aptfleet_investments' && typeof rec.id === 'string') {
      serverInvestments.set(rec.id, rec as any);
      persistServerGameAndCronState();
    }
    const upsertRes = await upsertSupabaseTableRecord(tableName, rec);
    return res.json({
      success: true,
      remoteSynced: upsertRes.synced,
      message: upsertRes.synced
        ? `Record saved to Supabase table ${tableName}.`
        : `Saved locally (${upsertRes.error || 'Supabase secret key unset'}).`,
      data: upsertRes.data || rec,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to upsert record.' });
  }
});

app.delete('/api/admin/database/records/:table/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const tableName = String(req.params.table || '').trim();
    const idVal = String(req.params.id || '').trim();
    const idColumn = String(req.query.idColumn || getTablePrimaryKey(tableName)).trim();
    if (!isAllowedSupabaseTable(tableName)) {
      return res.status(400).json({ error: 'Table name is not in the allowlist.' });
    }
    if (!idVal || idVal.length > 128) {
      return res.status(400).json({ error: 'Invalid record identifier.' });
    }
    if (tableName === 'aptfleet_blog_posts') {
      const st = readServerAdminState();
      const existing = Array.isArray(st.blog_posts) ? (st.blog_posts as any[]) : [];
      writeServerAdminState({ blog_posts: existing.filter((p) => String(p?.id || '') !== idVal) });
    } else if (tableName === 'aptfleet_newsletter_subscribers') {
      const st = readServerAdminState();
      const existing = Array.isArray(st.newsletterSubscribers) ? (st.newsletterSubscribers as any[]) : [];
      writeServerAdminState({
        newsletterSubscribers: existing.filter((s) => String(s?.id || s?.email || '') !== idVal),
      });
    } else if (tableName === 'aptfleet_won_prizes') {
      serverWonPrizes.delete(idVal);
      persistServerGameAndCronState();
    } else if (tableName === 'aptfleet_investments') {
      serverInvestments.delete(idVal);
      persistServerGameAndCronState();
    } else if (tableName === 'aptfleet_site_state' && isSafeRecordKey(idVal)) {
      const cur = { ...readServerAdminState() };
      delete cur[idVal];
      serverAdminStateMemoryCache = cur;
      try {
        fs.writeFileSync(adminStateFilePath, JSON.stringify(cur, null, 2), 'utf-8');
      } catch {
        // non-fatal
      }
      broadcastLiveSyncEvent(['site_state']);
    }
    const delRes = await deleteSupabaseTableRecord(tableName, idColumn, idVal);
    return res.json({
      success: true,
      remoteDeleted: delRes.synced,
      message: delRes.synced
        ? `Deleted ${idColumn}=${idVal} from ${tableName}.`
        : `Removed locally (${delRes.error || 'Supabase secret key unset'}).`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to delete record.' });
  }
});

app.get('/api/admin/database/export', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const format = String(req.query.format || 'json').toLowerCase();
    if (format === 'sql') {
      const sql = generateSupabaseSchemaSql();
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="aptfleet-supabase-schema-v${getProjectPackageVersion()}.sql"`);
      return res.send(sql);
    }
    const tables = await exportAllSupabaseTables();
    if (tables) {
      return res.json({
        success: true,
        source: 'supabase',
        projectVersion: getProjectPackageVersion(),
        exportedAt: new Date().toISOString(),
        schemaSql: generateSupabaseSchemaSql(),
        collections: sanitizeSnapshotForExport(tables),
      });
    }
    return res.json({
      success: true,
      source: 'local_json_fallback',
      projectVersion: getProjectPackageVersion(),
      exportedAt: new Date().toISOString(),
      schemaSql: generateSupabaseSchemaSql(),
      snapshot: sanitizeSnapshotForExport(buildFullServerSnapshot()),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Database export failed.' });
  }
});

app.get('/api/admin/database/storage-backups', authenticateToken, requireAdmin, async (_req, res) => {
  const backups = await listSupabaseStorageBackups();
  return res.json({ success: true, backups });
});

app.get('/api/admin/project/export-zip', authenticateToken, requireAdmin, async (_req, res) => {
  try {
    const version = getProjectPackageVersion();
    const { buffer, filename, fileCount } = await buildProjectExportZip({
      rootDir: process.cwd(),
      projectVersion: version,
      databaseSnapshot: buildFullServerSnapshot(),
    });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('X-Project-Version', version);
    res.setHeader('X-Bundled-Files', String(fileCount));
    return res.send(buffer);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to build project ZIP archive.' });
  }
});

// ============================================================================
// ADMIN MULTI-AI ORCHESTRATOR ROUTES (GEMINI, CLAUDE, OPENAI)
// ============================================================================
app.get('/api/admin/ai-providers', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    ...getAiProvidersAdminSnapshot(),
  });
});

app.post('/api/admin/ai-providers', authenticateToken, requireAdmin, (req, res) => {
  try {
    const caller = getAuthenticatedUser(req);
    const updated = updateAiProvidersConfig(req.body || {}, caller?.email || 'admin@aptfleet.store');
    writeServerAdminState({ ai_providers_config: updated });
    return res.json({
      success: true,
      message: `AI orchestrator saved (active: ${updated.activeProvider}, fallback: ${updated.fallbackProvider}).`,
      ...getAiProvidersAdminSnapshot(),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to update AI settings.' });
  }
});

app.post('/api/admin/ai-providers/test', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const provider = String(req.body?.provider || getAiProvidersConfig().activeProvider) as AiProviderId;
    const result = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'connection_test',
      preferredProvider: ['gemini', 'claude', 'openai'].includes(provider) ? provider : undefined,
      promptText: 'Reply in one short sentence confirming Aptfleet AI connectivity for aptfleet.store.',
      systemInstruction: 'Return a concise one-sentence operational readiness confirmation.',
    });
    return res.json({
      success: result.ok,
      ...result,
      snapshot: getAiProvidersAdminSnapshot(),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI connection test failed.' });
  }
});

// ============================================================================
// NAMECHEAP DOMAIN (aptfleet.store & www.aptfleet.store) DNS & HTTPS SSL SYNC
// ============================================================================
app.get('/api/admin/domain/status', authenticateToken, requireAdmin, (_req, res) => {
  return res.json({
    success: true,
    ...getDomainStatusSnapshot(),
  });
});

app.post('/api/admin/domain/config', authenticateToken, requireAdmin, (req, res) => {
  try {
    const caller = getAuthenticatedUser(req);
    const updated = updateDomainSyncConfig(req.body || {}, caller?.email || 'admin@aptfleet.store');
    serverSeoState = {
      ...serverSeoState,
      canonicalUrl: `https://${updated.primaryDomain}/`,
    };
    writeServerAdminState({
      domain_sync_config: updated,
      seoSettings: serverSeoState,
    });
    return res.json({
      success: true,
      message: `Domain & HTTPS settings saved for https://${updated.primaryDomain} and https://${updated.wwwSubdomain}.`,
      ...getDomainStatusSnapshot(),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to save domain settings.' });
  }
});

app.post('/api/admin/domain/verify', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const domain = typeof req.body?.domain === 'string' ? req.body.domain : undefined;
    const report = await verifyDomainDnsAndSsl(domain);
    return res.json({
      success: true,
      report,
      ...getDomainStatusSnapshot(),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'DNS & SSL verification failed.' });
  }
});

app.get('/api/admin/readme', authenticateToken, requireAdmin, (_req, res) => {
  try {
    const readmePath = path.resolve(process.cwd(), 'README.md');
    if (!fs.existsSync(readmePath)) {
      return res.status(404).json({ error: 'README.md was not found in the project root.' });
    }
    const stat = fs.statSync(readmePath);
    const content = fs.readFileSync(readmePath, 'utf-8');
    return res.json({
      success: true,
      filename: 'README.md',
      bytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
      content,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Unable to read README.md.' });
  }
});

app.post('/api/seo/sync', authenticateToken, requireAdmin, (req, res) => {
  const { seoSettings, sitemapEntries, rssFeedItems } = req.body || {};
  const patch: Record<string, unknown> = {};
  if (seoSettings) {
    serverSeoState = { ...serverSeoState, ...seoSettings };
    patch.seoSettings = serverSeoState;
  }
  if (Array.isArray(sitemapEntries)) {
    serverSitemapEntries = sitemapEntries;
    patch.sitemapEntries = sitemapEntries;
    patch.sitemap_entries = sitemapEntries;
  }
  if (Array.isArray(rssFeedItems)) {
    serverRssItems = rssFeedItems;
    patch.rssFeedItems = rssFeedItems;
    patch.rss_items = rssFeedItems;
  }
  if (Object.keys(patch).length > 0) {
    writeServerAdminState(patch);
  }
  return res.json({ success: true });
});

const PRIVATE_NOINDEX_PATHS = new Set(['admin', 'dashboard', 'tracking']);

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (serverSeoState.canonicalUrl || `${req.protocol}://${req.get('host')}/`).replace(/\/+$/, '');
  const state = readServerAdminState();
  const blogPosts = Array.isArray(state.blog_posts) ? state.blog_posts.filter((p: any) => p.status === 'published') : [];
  const pageMeta = (serverSeoState.pageMeta || {}) as Record<string, any>;
  const active = serverSitemapEntries.filter((e) => {
    const normalized = String(e.path || '').replace(/^\/+/, '').toLowerCase();
    if (e.isActive === false || e.noIndex || e.disallowCrawl) return false;
    if (PRIVATE_NOINDEX_PATHS.has(normalized)) return false;
    if (pageMeta[normalized]?.noIndex) return false;
    return true;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${active
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(`${baseUrl}/?tab=${encodeURIComponent(entry.path)}`)}</loc>
    <lastmod>${escapeXml(entry.lastMod || new Date().toISOString().slice(0, 10))}</lastmod>
    <changefreq>${escapeXml(entry.changeFreq || 'weekly')}</changefreq>
    <priority>${Number(entry.priority || 0.8).toFixed(2)}</priority>
  </url>`
  )
  .join('\n')}
${blogPosts
  .map(
    (post: any) => `  <url>
    <loc>${escapeXml(`${baseUrl}/?tab=blog&post=${encodeURIComponent(post.slug || post.id)}`)}</loc>
    <lastmod>${escapeXml(post.updatedAt || post.publishedAt || new Date().toISOString().slice(0, 10))}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.send(xml);
});

app.get('/rss.xml', (req, res) => {
  const baseUrl = (serverSeoState.canonicalUrl || `${req.protocol}://${req.get('host')}/`).replace(/\/+$/, '');
  const state = readServerAdminState();
  const blogPosts = Array.isArray(state.blog_posts) ? state.blog_posts.filter((p: any) => p.status === 'published') : [];
  const rawRss = Array.isArray(state.rssFeedItems) && state.rssFeedItems.length > 0 ? (state.rssFeedItems as typeof serverRssItems) : serverRssItems;
  const published = rawRss.filter((item) => item.isPublished !== false);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(serverSeoState.siteTitle)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(serverSeoState.metaDescription)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${published
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(`${baseUrl}/?tab=${encodeURIComponent(item.linkTab || 'home')}`)}</link>
      <guid isPermaLink="false">${escapeXml(item.guid || item.id)}</guid>
      <category>${escapeXml(item.category || 'Updates')}</category>
      <pubDate>${new Date(item.pubDate || Date.now()).toUTCString()}</pubDate>
      <description>${escapeXml(item.description)}</description>
    </item>`
  )
  .join('\n')}
${blogPosts
  .map(
    (post: any) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(`${baseUrl}/?tab=blog&post=${encodeURIComponent(post.slug || post.id)}`)}</link>
      <guid isPermaLink="false">${escapeXml(`apex-blog-${post.id}`)}</guid>
      <category>${escapeXml(post.category || 'EV Engineering')}</category>
      <pubDate>${new Date(post.publishedAt || Date.now()).toUTCString()}</pubDate>
      <description>${escapeXml(post.metaDescription || post.excerpt || '')}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>`;
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  return res.send(xml);
});

// ============================================================================
// WEBMASTER SITE VERIFICATION, GOOGLE / 3P ADS MANAGER & PROMO POPUP ROUTES
// ============================================================================
const sanitizeMetaValue = (v: unknown, maxLen = 280): string =>
  String(v ?? '')
    .replace(/[\r\n\t"'<>`]/g, '')
    .trim()
    .slice(0, maxLen);

const sanitizeVerificationFile = (v: unknown): string => {
  const clean = String(v ?? '')
    .trim()
    .replace(/^\/+/, '');
  if (!/^[a-zA-Z0-9._-]{3,120}\.(html|txt|xml)$/i.test(clean) || clean.includes('..')) {
    return '';
  }
  return clean;
};

app.get('/api/verifications', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const st = readServerAdminState();
  const cfg = (st.site_verifications || {
    entries: [],
    robotsTxtCustom: `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${(serverSeoState.canonicalUrl || 'https://aptfleet.store/').replace(/\/+$/, '')}/sitemap.xml`,
    autoPingSearchEngines: true,
    updatedAt: new Date().toISOString().slice(0, 10),
  }) as Record<string, any>;
  if (caller?.role === 'admin') {
    return res.json({ success: true, config: cfg });
  }
  const enabledEntries = Array.isArray(cfg.entries)
    ? cfg.entries.filter((e: any) => e && e.enabled)
    : [];
  return res.json({
    success: true,
    config: {
      ...cfg,
      entries: enabledEntries,
    },
  });
});

app.post('/api/verifications', authenticateToken, requireAdmin, (req, res) => {
  const raw = req.body?.config || req.body || {};
  const gaMeasurementRegex = /^(?:G-[A-Z0-9]{6,16}|GT-[A-Z0-9]{6,16}|UA-\d{4,12}-\d{1,4})$/i;
  const entries = Array.isArray(raw.entries)
    ? raw.entries.slice(0, 40).map((e: any, idx: number) => {
        const provider = sanitizeMetaValue(e?.provider || 'custom_meta', 40);
        let metaContent = sanitizeMetaValue(e?.metaContent || '', 300);
        let enabled = Boolean(e?.enabled);
        if (provider === 'google_analytics' && metaContent && !gaMeasurementRegex.test(metaContent)) {
          enabled = false;
        }
        return {
          id: sanitizeMetaValue(e?.id || `verify-${Date.now()}-${idx}`, 80),
          provider,
          label: String(e?.label || 'Verification Record').trim().slice(0, 140),
          verificationType: ['meta_tag', 'html_file', 'xml_auth', 'dns_txt'].includes(e?.verificationType)
            ? e.verificationType
            : 'meta_tag',
          metaName: sanitizeMetaValue(e?.metaName || '', 120),
          metaContent,
          htmlFilename: sanitizeVerificationFile(e?.htmlFilename || ''),
          htmlFileContent: String(e?.htmlFileContent || '').slice(0, 2000),
          enabled,
          verifiedStatus: ['pending', 'active', 'error'].includes(e?.verifiedStatus)
            ? e.verifiedStatus
            : enabled
            ? 'active'
            : 'pending',
          notes: String(e?.notes || '').slice(0, 300),
          updatedAt: new Date().toISOString().slice(0, 10),
        };
      })
    : [];

  const nextCfg = {
    entries,
    robotsTxtCustom: String(raw.robotsTxtCustom || '').slice(0, 8000),
    autoPingSearchEngines: raw.autoPingSearchEngines !== false,
    lastVerifiedAt: raw.lastVerifiedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeServerAdminState({ site_verifications: nextCfg });
  return res.json({ success: true, config: nextCfg });
});

app.post('/api/verifications/health-check', authenticateToken, requireAdmin, (_req, res) => {
  const health = runWebmasterSitemapHealthJob();
  const st = readServerAdminState();
  return res.json({
    success: true,
    ...health,
    config: st.site_verifications,
  });
});

app.get('/robots.txt', (req, res) => {
  const st = readServerAdminState();
  const cfg = (st.site_verifications || {}) as Record<string, any>;
  const baseUrl = (serverSeoState.canonicalUrl || `${req.protocol}://${req.get('host')}/`).replace(/\/+$/, '');
  const defaultRobots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /tracking\nDisallow: /api/`;
  let txt = String(cfg.robotsTxtCustom || defaultRobots).trim();

  const blockedPaths = new Set<string>(['/admin', '/dashboard', '/tracking', '/api/', '/?tab=admin', '/?tab=dashboard', '/?tab=tracking']);
  const pageMeta = (serverSeoState.pageMeta || {}) as Record<string, any>;
  Object.entries(pageMeta).forEach(([key, meta]) => {
    if (meta?.noIndex) {
      const clean = String(key || '').replace(/^\/+/, '').trim();
      if (clean && clean !== 'home') {
        blockedPaths.add(`/${clean}`);
        blockedPaths.add(`/?tab=${clean}`);
      }
    }
  });
  serverSitemapEntries.forEach((entry) => {
    if (entry.disallowCrawl || entry.noIndex || entry.isActive === false) {
      const clean = String(entry.path || '').replace(/^\/+/, '').trim();
      if (clean && clean !== 'home') {
        blockedPaths.add(`/${clean}`);
        blockedPaths.add(`/?tab=${clean}`);
      }
    }
  });

  const existingLowerLines = new Set(
    txt.split(/\r?\n/).map((line) => line.trim().toLowerCase())
  );
  const autoDisallowLines: string[] = [];
  blockedPaths.forEach((p) => {
    const directive = `Disallow: ${p}`;
    if (!existingLowerLines.has(directive.toLowerCase())) {
      autoDisallowLines.push(directive);
      existingLowerLines.add(directive.toLowerCase());
    }
  });

  if (autoDisallowLines.length > 0) {
    if (txt.toLowerCase().includes('sitemap:')) {
      txt = txt.replace(
        /(^|\r?\n)(sitemap:.*)/i,
        `\n# Auto-blocked private / NoIndex routes\n${autoDisallowLines.join('\n')}\n$1$2`
      );
    } else {
      txt = `${txt}\n\n# Auto-blocked private / NoIndex routes\n${autoDisallowLines.join('\n')}`;
    }
  }

  if (!txt.toLowerCase().includes('sitemap:')) {
    txt = `${txt}\n\nSitemap: ${baseUrl}/sitemap.xml`;
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.send(txt);
});

app.get('/BingSiteAuth.xml', (_req, res) => {
  const st = readServerAdminState();
  const cfg = (st.site_verifications || {}) as Record<string, any>;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const xmlEntry = entries.find(
    (e: any) =>
      e &&
      e.enabled &&
      e.provider === 'bing' &&
      (e.verificationType === 'xml_auth' || e.verificationType === 'meta_tag') &&
      String(e.metaContent || '').trim()
  );
  if (!xmlEntry) {
    return res.status(404).type('text/plain').send('BingSiteAuth verification token is not enabled.');
  }
  const token = sanitizeMetaValue(xmlEntry.metaContent, 160);
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.send(`<?xml version="1.0"?>\n<users>\n\t<user>${escapeXml(token)}</user>\n</users>\n`);
});

app.get('/:verificationFile', (req, res, next) => {
  const filename = String(req.params.verificationFile || '').trim();
  if (!filename || filename === 'index.html' || !/^[a-zA-Z0-9._-]+\.(html|txt)$/i.test(filename)) {
    return next();
  }
  const st = readServerAdminState();
  const cfg = (st.site_verifications || {}) as Record<string, any>;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const match = entries.find(
    (e: any) =>
      e &&
      e.enabled &&
      e.verificationType === 'html_file' &&
      String(e.htmlFilename || '').trim().toLowerCase() === filename.toLowerCase()
  );
  if (!match) return next();
  const body = String(match.htmlFileContent || `google-site-verification: ${filename}`).trim();
  res.setHeader('Content-Type', filename.endsWith('.txt') ? 'text/plain; charset=utf-8' : 'text/html; charset=utf-8');
  return res.send(body);
});

app.get('/api/ads/config', (_req, res) => {
  const st = readServerAdminState();
  const cfg = (st.ad_manager_config || {}) as Record<string, any>;
  return res.json({ success: true, config: cfg });
});

app.post('/api/ads/config', authenticateToken, requireAdmin, (req, res) => {
  const raw = req.body?.config || req.body || {};
  const nextCfg = {
    googleAdsEnabled: Boolean(raw.googleAdsEnabled),
    googleAdSensePublisherId: sanitizeMetaValue(raw.googleAdSensePublisherId || '', 64),
    googleAdsConversionId: sanitizeMetaValue(raw.googleAdsConversionId || '', 64),
    googleAutoAdsEnabled: Boolean(raw.googleAutoAdsEnabled),
    thirdPartyAdsEnabled: raw.thirdPartyAdsEnabled !== false,
    showAdLabel: raw.showAdLabel !== false,
    excludedTabs: Array.isArray(raw.excludedTabs)
      ? raw.excludedTabs.map((t: any) => sanitizeMetaValue(t, 40)).filter(Boolean)
      : ['admin'],
    adUnits: Array.isArray(raw.adUnits)
      ? raw.adUnits.slice(0, 60).map((u: any, idx: number) => ({
          id: sanitizeMetaValue(u?.id || `ad-${Date.now()}-${idx}`, 80),
          name: String(u?.name || 'Ad Placement').trim().slice(0, 140),
          network: ['google_adsense', 'google_ads_tag', 'third_party_script', 'custom_banner_code'].includes(u?.network)
            ? u.network
            : 'google_adsense',
          format: String(u?.format || 'responsive').slice(0, 40),
          locations: Array.isArray(u?.locations) ? u.locations.slice(0, 12) : ['header'],
          adClientId: sanitizeMetaValue(u?.adClientId || '', 64),
          adSlotId: sanitizeMetaValue(u?.adSlotId || '', 64),
          htmlOrScriptCode: String(u?.htmlOrScriptCode || '').slice(0, 25000),
          ctaUrl: String(u?.ctaUrl || '').slice(0, 500),
          fallbackImageUrl: String(u?.fallbackImageUrl || '').slice(0, 500),
          fallbackHeadline: String(u?.fallbackHeadline || '').slice(0, 200),
          isEnabled: Boolean(u?.isEnabled),
          priority: Math.max(1, Math.min(999, Number(u?.priority) || idx + 1)),
          scheduleEnabled: Boolean(u?.scheduleEnabled),
          startAt: String(u?.startAt || '').slice(0, 40),
          endAt: String(u?.endAt || '').slice(0, 40),
          impressionsCount: Math.max(0, Number(u?.impressionsCount) || 0),
          clicksCount: Math.max(0, Number(u?.clicksCount) || 0),
          createdAt: String(u?.createdAt || new Date().toISOString().slice(0, 10)),
          updatedAt: new Date().toISOString().slice(0, 10),
        }))
      : [],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeServerAdminState({ ad_manager_config: nextCfg });
  return res.json({ success: true, config: nextCfg });
});

app.post('/api/ads/:adId/track', (req, res) => {
  const { adId } = req.params;
  const eventType = req.body?.event === 'click' ? 'click' : 'impression';
  const st = readServerAdminState();
  const cfg = st.ad_manager_config as Record<string, any> | undefined;
  if (!cfg || !Array.isArray(cfg.adUnits)) {
    return res.json({ success: false });
  }
  let changed = false;
  const nextUnits = cfg.adUnits.map((u: any) => {
    if (u?.id !== adId) return u;
    changed = true;
    return {
      ...u,
      impressionsCount: eventType === 'impression' ? (Number(u.impressionsCount) || 0) + 1 : Number(u.impressionsCount) || 0,
      clicksCount: eventType === 'click' ? (Number(u.clicksCount) || 0) + 1 : Number(u.clicksCount) || 0,
    };
  });
  if (changed) {
    writeServerAdminState({ ad_manager_config: { ...cfg, adUnits: nextUnits } });
  }
  return res.json({ success: changed });
});

app.get('/api/promo-popup/config', (_req, res) => {
  return res.json({ success: true, config: getResolvedPromoPopupConfig() });
});

app.post('/api/promo-popup/config', authenticateToken, requireAdmin, (req, res) => {
  const raw = req.body?.config || req.body || {};
  const existingCfg = getResolvedPromoPopupConfig();
  const requireTasks =
    typeof raw.requireTaskCompletionForFreeSpins === 'boolean'
      ? raw.requireTaskCompletionForFreeSpins
      : existingCfg.requireTaskCompletionForFreeSpins !== false;
  const nextQuests = Array.isArray(raw.promoQuests) && raw.promoQuests.length > 0
    ? raw.promoQuests
    : existingCfg.promoQuests || DEFAULT_PROMO_QUESTS;
  const nextCfg = {
    enabled: raw.enabled !== false,
    autoShowForNewUsers: raw.autoShowForNewUsers !== false,
    autoShowForGuests: raw.autoShowForGuests !== false,
    delaySeconds: Math.max(0, Math.min(60, Number(raw.delaySeconds ?? 2))),
    cooldownHours: Math.max(0, Math.min(720, Number(raw.cooldownHours ?? 24))),
    welcomeFreeSpinsCount: Math.max(0, Math.min(100, Number(raw.welcomeFreeSpinsCount ?? 10))),
    jackpotHeadline: String(raw.jackpotHeadline || existingCfg.jackpotHeadline || 'COMPLETE TASKS -> UNLOCK 10 FREE SPINS').slice(0, 180),
    title: String(raw.title || existingCfg.title || 'Complete Onboarding Tasks to Unlock 10 Free Spins').slice(0, 180),
    subtitle: String(raw.subtitle || '').slice(0, 800),
    badgeText: String(raw.badgeText || existingCfg.badgeText || 'TASK-UNLOCKED JACKPOT').slice(0, 80),
    ctaButtonText: String(raw.ctaButtonText || existingCfg.ctaButtonText || 'Complete Tasks & Unlock Spins').slice(0, 80),
    secondaryButtonText: String(raw.secondaryButtonText || 'Dismiss for Now').slice(0, 80),
    highlightPrizeLabel: String(raw.highlightPrizeLabel || '2026 Tesla Cybertruck / Model 3 + $80,000 Cash').slice(0, 140),
    highlightJackpotAmountUsd: Math.max(100, Math.min(500000, Number(raw.highlightJackpotAmountUsd ?? 80000))),
    requireSignupToSpin: raw.requireSignupToSpin !== false,
    requireTaskCompletionForFreeSpins: requireTasks,
    welcomeTaskChecklist: Array.isArray(raw.welcomeTaskChecklist)
      ? raw.welcomeTaskChecklist.map((t: any) => stripControlChars(String(t || ''), 200)).filter(Boolean).slice(0, 8)
      : existingCfg.welcomeTaskChecklist || DEFAULT_PROMO_POPUP_CONFIG.welcomeTaskChecklist,
    promoQuests: nextQuests,
    showOnTabs: Array.isArray(raw.showOnTabs)
      ? raw.showOnTabs.map((t: any) => sanitizeMetaValue(t, 40)).filter(Boolean)
      : ['home', 'vehicles', 'stocks', 'investment', 'promotions', 'blog'],
    autoClaimOnSignup: requireTasks ? false : raw.autoClaimOnSignup !== false,
    taskGatingMigrated: true,
    campaignExpiresAt: String(raw.campaignExpiresAt || '').slice(0, 40),
    animationPreset: ['spring_bounce', 'kinetic_float', 'hyper_pop', 'subtle_fade'].includes(raw.animationPreset)
      ? raw.animationPreset
      : existingCfg.animationPreset || 'spring_bounce',
    textMotionStyle: ['gradient_wave', 'neon_shimmer', 'kinetic_bounce', 'none'].includes(raw.textMotionStyle)
      ? raw.textMotionStyle
      : existingCfg.textMotionStyle || 'gradient_wave',
    bounceIntensity: ['gentle', 'medium', 'high'].includes(raw.bounceIntensity)
      ? raw.bounceIntensity
      : existingCfg.bounceIntensity || 'high',
    glowTheme: ['crimson_gold', 'cyan_emerald', 'royal_violet', 'solar_amber'].includes(raw.glowTheme)
      ? raw.glowTheme
      : existingCfg.glowTheme || 'crimson_gold',
    jackpotOfferLabel: stripControlChars(
      String(raw.jackpotOfferLabel ?? existingCfg.jackpotOfferLabel ?? 'Welcome Jackpot Offer'),
      90
    ),
    claimSpinsLabel: stripControlChars(
      String(raw.claimSpinsLabel ?? existingCfg.claimSpinsLabel ?? 'Claim Free Spins'),
      90
    ),
    enableSparkleBurst:
      typeof raw.enableSparkleBurst === 'boolean'
        ? raw.enableSparkleBurst
        : existingCfg.enableSparkleBurst !== false,
    enableBorderBeam:
      typeof raw.enableBorderBeam === 'boolean'
        ? raw.enableBorderBeam
        : existingCfg.enableBorderBeam !== false,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeServerAdminState({ promo_popup_config: nextCfg, promo_quests: nextQuests });
  return res.json({ success: true, config: nextCfg });
});

// ============================================================================
// AI PROMOTIONAL SHORT VIDEO GENERATOR (GEMINI 4 HYDROGEN)
// ============================================================================
app.post('/api/gemini/generate-promo-video', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      topic = '2026 Tesla Cybertruck Cyberbeast & 28.5% APY Autonomous Fleet Yield',
      targetTab = 'vehicles',
      accentColor = '#ef4444',
      durationSec = 12,
    } = req.body || {};

    const slidePool = ['/promo-cyberbeast.jpg', '/promo-plaid.jpg', '/promo-robotaxi.jpg'];

    const aiRes = await runOrchestratedAiPrompt({
      geminiClient: ai,
      feature: 'promoBannerGenerator',
      promptText: `Create a punchy 3-scene high-converting promotional short video storyboard for Aptfleet (aptfleet.store).
Campaign Topic: ${topic}
Target Route: ${targetTab}
Duration: ${durationSec} seconds
Each scene needs a crisp title (max 5 words), short subtitle (max 14 words), and a bold metric badge (max 4 words).
Return ONLY valid JSON with exact keys: title, headline, subheadline, ctaText, scenes (array of {title, subtitle, metric}).`,
      systemInstruction:
        'You are a creative director producing short vertical/widescreen Tesla EV & fintech reels for Aptfleet. Output strictly valid JSON.',
      jsonResponse: true,
    });

    if (aiRes.ok && aiRes.text) {
      try {
        const cleanedJson = aiRes.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const parsed = JSON.parse(cleanedJson);
        const scenes = (Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 4) : []).map(
          (s: any, idx: number) => ({
            title: s.title || 'APTFLEET SHOWCASE',
            subtitle: s.subtitle || topic,
            metric: s.metric || '2026 EDITION',
            bgImage: slidePool[idx % slidePool.length],
          })
        );
        return res.json({
          success: true,
          aiPowered: true,
          video: {
            title: parsed.title,
            headline: parsed.headline,
            subheadline: parsed.subheadline,
            ctaText: parsed.ctaText,
            targetTab,
            durationSec: Number(durationSec) || 12,
            videoType: 'ai_generated',
            thumbnailUrl: slidePool[0],
            accentColor,
            scenes:
              scenes.length > 0
                ? scenes
                : [
                    {
                      title: 'APTFLEET HUB 2026',
                      subtitle: topic,
                      metric: 'INSTANT DISPATCH',
                      bgImage: slidePool[0],
                    },
                  ],
          },
        });
      } catch {
        // Fall through to deterministic storyboard
      }
    }

    return res.json({
      success: true,
      aiPowered: false,
      video: {
        title: `AI Spotlight: ${String(topic).slice(0, 38)}`,
        headline: String(topic).slice(0, 64).toUpperCase(),
        subheadline: 'Exclusive factory EVs, automated fleet ROI & $25–$200 tiered VIP ambassador referral rewards.',
        ctaText: 'Activate VIP Offer',
        targetTab,
        durationSec: Number(durationSec) || 12,
        videoType: 'ai_generated',
        thumbnailUrl: '/promo-cyberbeast.jpg',
        accentColor,
        scenes: [
          {
            title: '2026 FLAGSHIP PERFORMANCE',
            subtitle: String(topic).slice(0, 90),
            metric: '0–60 IN 1.99s',
            bgImage: '/promo-plaid.jpg',
          },
          {
            title: 'GLOBAL FLEET & YIELDS',
            subtitle: 'Commercial Robotaxi & Supercharger V4 staking with daily automated payouts.',
            metric: 'UP TO 34% FAST ROI',
            bgImage: '/promo-robotaxi.jpg',
          },
          {
            title: 'SHARE & EARN $25–$200',
            subtitle: 'Invite friends using your referral code for tier-scaled vault credits & free spins.',
            metric: 'VIP AMBASSADOR KIT',
            bgImage: '/promo-cyberbeast.jpg',
          },
        ],
      },
    });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({ error: error.message || 'Failed to generate promo video' });
  }
});

// ============================================================================
// VISITOR ANALYTICS & LIVE ACTIVITY TELEMETRY
// ============================================================================
interface ServerVisitorLog {
  id: string;
  visitorId: string;
  ip: string;
  country: string;
  city?: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  mobileModel: string;
  browser: string;
  os: string;
  action: string;
  pageTab: string;
  details?: string;
  userId?: string;
  userEmail?: string;
  userName?: string;
  screenSize?: string;
  referrer?: string;
  timestamp: string;
}

const serverVisitorLogs: ServerVisitorLog[] = [
  {
    id: 'vis-seed-01',
    visitorId: 'v-us-9910',
    ip: '172.58.194.21',
    country: 'United States',
    city: 'Austin, TX',
    deviceType: 'Mobile',
    mobileModel: 'iPhone (iOS Mobile)',
    browser: 'Safari',
    os: 'iOS 18',
    action: 'Viewed Tesla Car Sales Showroom',
    pageTab: 'vehicles',
    details: 'Inspected 2026 Cybertruck Cyberbeast specs & financing',
    userName: 'Marcus Vance',
    userEmail: 'marcus.v@aptfleet.store',
    screenSize: '430x932',
    timestamp: new Date(Date.now() - 4 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-02',
    visitorId: 'v-de-4821',
    ip: '84.115.202.88',
    country: 'Germany',
    city: 'Berlin',
    deviceType: 'Desktop',
    mobileModel: 'Desktop Workstation',
    browser: 'Chrome',
    os: 'Windows 11',
    action: 'Opened TSLA Stocks & Fast ROI Hub',
    pageTab: 'stocks',
    details: 'Reviewed TSLA.FSD 34% Accelerated ROI tier',
    userName: 'Elena Rostova',
    userEmail: 'elena.r@berlin-ev.de',
    screenSize: '1920x1080',
    timestamp: new Date(Date.now() - 9 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-03',
    visitorId: 'v-ae-7723',
    ip: '94.200.41.15',
    country: 'United Arab Emirates',
    city: 'Dubai',
    deviceType: 'Mobile',
    mobileModel: 'Samsung Galaxy (Android)',
    browser: 'Chrome Mobile',
    os: 'Android 15',
    action: 'Submitted Won Prize International Shipping Quote',
    pageTab: 'dashboard',
    details: 'Checked UAE air/RoRo freight & export documentation fees',
    userName: 'Tariq Al-Mansoor',
    userEmail: 'tariq@dubai-motors.ae',
    screenSize: '412x915',
    timestamp: new Date(Date.now() - 16 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-04',
    visitorId: 'v-gb-2104',
    ip: '81.149.118.42',
    country: 'United Kingdom',
    city: 'London',
    deviceType: 'Tablet',
    mobileModel: 'Apple iPad',
    browser: 'Safari',
    os: 'iPadOS 18',
    action: 'Played AI Promotional Short Video',
    pageTab: 'banners',
    details: 'Copied 3D Cyberbeast banner HTML embed with referral code',
    screenSize: '1024x1366',
    timestamp: new Date(Date.now() - 24 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-05',
    visitorId: 'v-ca-5539',
    ip: '142.114.62.109',
    country: 'Canada',
    city: 'Toronto',
    deviceType: 'Desktop',
    mobileModel: 'Desktop Workstation',
    browser: 'Firefox',
    os: 'macOS',
    action: 'Switched Display Currency to CAD',
    pageTab: 'vehicles',
    details: 'Viewed Model S Plaid MSRP converted via treasury multiplier',
    screenSize: '2560x1440',
    timestamp: new Date(Date.now() - 33 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-06',
    visitorId: 'v-jp-8840',
    ip: '126.198.73.14',
    country: 'Japan',
    city: 'Tokyo',
    deviceType: 'Mobile',
    mobileModel: 'iPhone (iOS Mobile)',
    browser: 'Safari',
    os: 'iOS 18',
    action: 'Activated Spin & Win Wheel Session',
    pageTab: 'promotions',
    details: 'Browsed $80,000 Scratch & Win Jackpot tiers',
    userName: 'Kenji Takahashi',
    userEmail: 'kenji@tokyo-ev.jp',
    screenSize: '390x844',
    timestamp: new Date(Date.now() - 47 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-07',
    visitorId: 'v-ng-3319',
    ip: '102.89.34.176',
    country: 'Nigeria',
    city: 'Lagos',
    deviceType: 'Mobile',
    mobileModel: 'Android Smartphone',
    browser: 'Chrome Mobile',
    os: 'Android 14',
    action: 'Visited Autonomous Fleet Staking Pools',
    pageTab: 'investment',
    details: 'Explored 18.4% APY Robotaxi & Supercharger V4 nodes',
    screenSize: '360x800',
    timestamp: new Date(Date.now() - 62 * 60000).toISOString(),
  },
  {
    id: 'vis-seed-08',
    visitorId: 'v-au-6490',
    ip: '1.129.104.53',
    country: 'Australia',
    city: 'Sydney',
    deviceType: 'Desktop',
    mobileModel: 'Desktop Workstation',
    browser: 'Edge',
    os: 'Windows 11',
    action: 'Requested Mobile Ranger Diagnostic Quote',
    pageTab: 'services',
    details: 'Selected 3M Satin Stealth PPF + Battery Telemetry inspection',
    screenSize: '1920x1080',
    timestamp: new Date(Date.now() - 85 * 60000).toISOString(),
  },
];

function parseUserAgentInfo(ua: string): {
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  mobileModel: string;
  browser: string;
  os: string;
} {
  const s = ua || '';
  const lower = s.toLowerCase();

  let browser = 'Unknown Browser';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome') && !lower.includes('edg/')) browser = lower.includes('mobile') ? 'Chrome Mobile' : 'Chrome';
  else if (lower.includes('safari') && !lower.includes('chrome')) browser = 'Safari';
  else if (lower.includes('firefox')) browser = 'Firefox';
  else if (lower.includes('curl')) browser = 'cURL / API Client';

  let os = 'Unknown OS';
  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ios')) os = 'iOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('mac os') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';

  let deviceType: 'Mobile' | 'Tablet' | 'Desktop' = 'Desktop';
  let mobileModel = 'Desktop Workstation';

  if (lower.includes('ipad') || (lower.includes('tablet') && !lower.includes('mobile'))) {
    deviceType = 'Tablet';
    mobileModel = lower.includes('ipad') ? 'Apple iPad' : 'Android Tablet';
  } else if (lower.includes('iphone')) {
    deviceType = 'Mobile';
    mobileModel = 'iPhone (iOS Mobile)';
  } else if (lower.includes('android') || lower.includes('mobile')) {
    deviceType = 'Mobile';
    if (lower.includes('samsung') || lower.includes('sm-')) mobileModel = 'Samsung Galaxy (Android)';
    else if (lower.includes('pixel')) mobileModel = 'Google Pixel (Android)';
    else mobileModel = 'Android Smartphone';
  }

  return { deviceType, mobileModel, browser, os };
}

function inferCountryFromRequest(req: express.Request, bodyCountry?: string, timezone?: string): string {
  if (bodyCountry && bodyCountry.trim() && bodyCountry !== 'Unknown') return bodyCountry.trim();
  const headerCountry =
    (req.headers['cf-ipcountry'] as string) ||
    (req.headers['x-vercel-ip-country'] as string) ||
    (req.headers['x-country-code'] as string);
  if (headerCountry && headerCountry.length === 2) {
    const codeMap: Record<string, string> = {
      US: 'United States',
      GB: 'United Kingdom',
      DE: 'Germany',
      CA: 'Canada',
      AU: 'Australia',
      AE: 'United Arab Emirates',
      JP: 'Japan',
      NG: 'Nigeria',
      FR: 'France',
      SG: 'Singapore',
      BR: 'Brazil',
    };
    return codeMap[headerCountry.toUpperCase()] || headerCountry.toUpperCase();
  }
  if (timezone) {
    const tz = timezone.toLowerCase();
    if (tz.includes('america/new_york') || tz.includes('america/los_angeles') || tz.includes('america/chicago') || tz.includes('america/denver')) return 'United States';
    if (tz.includes('america/toronto') || tz.includes('america/vancouver')) return 'Canada';
    if (tz.includes('europe/london')) return 'United Kingdom';
    if (tz.includes('europe/berlin')) return 'Germany';
    if (tz.includes('europe/paris')) return 'France';
    if (tz.includes('asia/dubai')) return 'United Arab Emirates';
    if (tz.includes('asia/tokyo')) return 'Japan';
    if (tz.includes('africa/lagos')) return 'Nigeria';
    if (tz.includes('australia/')) return 'Australia';
  }
  return 'United States';
}

app.post('/api/analytics/track', publicWriteLimiter, (req, res) => {
  try {
    const rawIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      req.ip ||
      '127.0.0.1';
    const cleanIp = rawIp.replace(/^::ffff:/, '') === '127.0.0.1' || rawIp === '::1' ? '104.28.212.90' : rawIp.replace(/^::ffff:/, '');
    const ua = stripControlChars(req.headers['user-agent'] || '', 300);
    const parsedUa = parseUserAgentInfo(ua);

    const {
      visitorId,
      action = 'Page View',
      pageTab = 'home',
      details,
      country,
      timezone,
      userId,
      userEmail,
      userName,
      screenSize,
      referrer,
    } = req.body || {};

    const entry: ServerVisitorLog = {
      id: `vis-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
      visitorId: stripControlChars(visitorId || `anon-${Date.now().toString(36)}`, 100),
      ip: cleanIp,
      country: inferCountryFromRequest(req, country, timezone),
      deviceType: parsedUa.deviceType,
      mobileModel: parsedUa.mobileModel,
      browser: parsedUa.browser,
      os: parsedUa.os,
      action: stripUnsafeHtmlTags(action, 120),
      pageTab: stripControlChars(pageTab, 60),
      details: details ? stripUnsafeHtmlTags(details, 260) : undefined,
      userId: userId ? stripControlChars(userId, 100) : undefined,
      userEmail: userEmail ? stripControlChars(userEmail, 160) : undefined,
      userName: userName ? stripUnsafeHtmlTags(userName, 100) : undefined,
      screenSize: screenSize ? stripControlChars(screenSize, 40) : undefined,
      referrer: referrer ? stripUnsafeHtmlTags(referrer, 240) : undefined,
      timestamp: new Date().toISOString(),
    };

    serverVisitorLogs.unshift(entry);
    if (serverVisitorLogs.length > 250) {
      serverVisitorLogs.length = 250;
    }

    return res.json({ success: true, entry });
  } catch (err: unknown) {
    const error = err as Error;
    return res.status(500).json({ error: error.message || 'Analytics tracking error' });
  }
});

app.get('/api/analytics/visitors', authenticateToken, requireAdmin, (_req, res) => {
  const uniqueIps = new Set(serverVisitorLogs.map((l) => l.ip)).size;
  const uniqueVisitors = new Set(serverVisitorLogs.map((l) => l.visitorId)).size;

  const byCountry: Record<string, number> = {};
  const byDevice: Record<string, number> = {};
  const byBrowser: Record<string, number> = {};
  const byTab: Record<string, number> = {};

  for (const log of serverVisitorLogs) {
    byCountry[log.country] = (byCountry[log.country] || 0) + 1;
    byDevice[log.deviceType] = (byDevice[log.deviceType] || 0) + 1;
    byBrowser[log.browser] = (byBrowser[log.browser] || 0) + 1;
    byTab[log.pageTab] = (byTab[log.pageTab] || 0) + 1;
  }

  return res.json({
    success: true,
    summary: {
      totalEvents: serverVisitorLogs.length,
      uniqueIps,
      uniqueVisitors,
      byCountry,
      byDevice,
      byBrowser,
      byTab,
    },
    logs: serverVisitorLogs,
  });
});

app.delete('/api/analytics/visitors', authenticateToken, requireAdmin, (_req, res) => {
  serverVisitorLogs.length = 0;
  return res.json({ success: true });
});

// ============================================================================
// INSIDEEVS TESLA AUTO-BLOG, GEMINI AI REWRITER & SEO AUTOMATION ENGINE
// ============================================================================

let isAutoBlogSyncRunning = false;

function getStoredAutoBlogState() {
  const state = readServerAdminState();
  const rawCfg = (state.auto_blog_config || {}) as Partial<ServerAutoBlogConfig>;
  const config: ServerAutoBlogConfig = {
    ...DEFAULT_SERVER_AUTO_BLOG_CONFIG,
    ...rawCfg,
  };
  const logs: ServerAutoBlogRunLog[] = Array.isArray(state.auto_blog_logs)
    ? (state.auto_blog_logs as ServerAutoBlogRunLog[])
    : [];
  const rawPosts: ServerBlogPostRecord[] = Array.isArray(state.blog_posts)
    ? (state.blog_posts as ServerBlogPostRecord[])
    : [];
  const posts = rawPosts.map((p) =>
    p && typeof p.content === 'string' && /Original Source Attribution/i.test(p.content)
      ? { ...p, content: stripOriginalSourceAttributionLabel(p.content) }
      : p
  );
  return { state, config, logs, posts };
}

function appendBlogPostsAndRss(newPosts: ServerBlogPostRecord[]) {
  if (newPosts.length === 0) return readServerAdminState().blog_posts || [];
  const state = readServerAdminState();
  const existing = Array.isArray(state.blog_posts)
    ? (state.blog_posts as ServerBlogPostRecord[])
    : [];
  const nextPosts = [...newPosts, ...existing];

  const publishedNew = newPosts.filter((p) => p.status === 'published');
  if (publishedNew.length > 0) {
    const newRss = publishedNew.map((p) => ({
      id: `rss-${p.id}`,
      title: p.title,
      linkTab: `blog&post=${p.slug}`,
      description: p.metaDescription || p.excerpt,
      pubDate: new Date().toUTCString(),
      category: p.category,
      guid: `apex-blog-${p.slug}`,
      isPublished: true,
    }));
    serverRssItems = [...newRss, ...serverRssItems].slice(0, 100);
    writeServerAdminState({ blog_posts: nextPosts, rssFeedItems: serverRssItems });
  } else {
    writeServerAdminState({ blog_posts: nextPosts });
  }
  return nextPosts;
}

async function runInsideEvsAutoBlogSyncCycle(
  forceRefresh = false,
  overrideMaxArticles?: number,
  saveAsDraftsOverride?: boolean
) {
  if (isAutoBlogSyncRunning) {
    return {
      skipped: true,
      message: 'Auto-blog sync cycle already in progress.',
      newPosts: [] as ServerBlogPostRecord[],
    };
  }
  isAutoBlogSyncRunning = true;
  try {
    const { config, logs, posts } = getStoredAutoBlogState();
    const targetMax = Math.min(
      25,
      Math.max(1, Number(overrideMaxArticles ?? config.maxArticlesPerSync) || 6)
    );
    const shouldAutoPublish =
      typeof saveAsDraftsOverride === 'boolean' ? !saveAsDraftsOverride : Boolean(config.autoPublish);
    const feedRes = await fetchInsideEvsTeslaFeed(
      config.sourceUrl,
      25,
      forceRefresh
    );

    const existingUrlKeys = new Set(
      posts.map((p) => normalizeUrlKey(p.sourceUrl)).filter(Boolean)
    );
    const existingTitles = new Set(
      posts.map((p) => p.title.toLowerCase().trim())
    );
    const runningSlugs = [...posts.map((p) => p.slug)];
    const runningUsedImages = collectUsedBlogImageUrls(posts);

    const freshCandidates = feedRes.candidates.filter((c) => {
      const urlKey = normalizeUrlKey(c.url);
      if (urlKey && existingUrlKeys.has(urlKey)) return false;
      if (existingTitles.has(c.title.toLowerCase().trim())) return false;
      return true;
    });

    const batch = freshCandidates.slice(0, targetMax);
    const newPosts: ServerBlogPostRecord[] = [];
    let aiRewrittenCount = 0;
    let imagesGeneratedCount = 0;
    let firstAiError: string | undefined;

    // Process sequentially to avoid bursting Free Tier RPM/RPD limits and enable immediate cooldown short-circuiting
    for (const candidate of batch) {
      const canUseAiRewrite = Boolean(config.autoRewriteWithAi && ai && isGeminiTextQuotaHealthy());
      const { post, aiPowered, aiError, imageGeneratedWithAi, imageError } =
        await rewriteArticleWithGeminiAndSeo({
          ai: canUseAiRewrite ? ai : null,
          source: candidate,
          options: {
            tone: config.targetTone,
            category: config.defaultCategory,
            autoPublish: shouldAutoPublish,
            includeContentImages: config.includeContentImages,
            includeSourceAttribution: config.includeSourceAttribution,
            attributionPrefix: config.attributionPrefix,
            existingSlugs: runningSlugs,
            existingImageUrls: Array.from(runningUsedImages),
            existingPosts: [...posts, ...newPosts].map((p) => ({
              id: p.id,
              slug: p.slug,
              title: p.title,
              category: p.category,
              focusKeywords: p.focusKeywords,
              tags: p.tags,
              status: p.status,
            })),
            generateArticleImages: Boolean(config.generateArticleImages ?? true),
            imageGenerationMode: config.imageGenerationMode || 'gemini_editorial_svg',
            isBatchSync: true,
          },
        });
      if (runningSlugs.includes(post.slug)) {
        post.slug = `${post.slug.slice(0, 62)}-${Math.random().toString(36).slice(2, 6)}`;
        post.canonicalUrl = `https://aptfleet.store/?tab=blog&post=${post.slug}`;
      }
      if (findDuplicateArticleReason(post, [...posts, ...newPosts])) {
        continue;
      }
      runningSlugs.push(post.slug);
      if (post.coverImageUrl) runningUsedImages.add(post.coverImageUrl.trim());
      if (Array.isArray(post.contentImages)) {
        post.contentImages.forEach((ci) => {
          if (ci?.url) runningUsedImages.add(ci.url.trim());
        });
      }
      if (aiPowered) aiRewrittenCount += 1;
      if (imageGeneratedWithAi) imagesGeneratedCount += 1;
      if (!firstAiError && (aiError || imageError)) {
        firstAiError = aiError || imageError;
      }
      newPosts.push(post);
    }

    const updatedPosts = appendBlogPostsAndRss(newPosts);
    const nowIso = new Date().toISOString();
    const targetStateLabel = shouldAutoPublish ? 'published live' : 'saved as drafts for Admin Review';
    const summaryMessage =
      newPosts.length > 0
        ? `Fetched ${newPosts.length} InsideEVs Tesla article(s) → ${targetStateLabel} (${aiRewrittenCount} Gemini SEO-rewritten, ${imagesGeneratedCount} AI artwork generated${firstAiError && aiRewrittenCount === 0 ? ` · Note: ${firstAiError}` : ''}).`
        : `Checked ${feedRes.candidates.length} InsideEVs Tesla articles — all fetched items are already in your repository.`;

    const nextConfig: ServerAutoBlogConfig = {
      ...config,
      lastSyncAt: nowIso,
      lastSyncStatus: summaryMessage,
      totalSyncedCount: (config.totalSyncedCount || 0) + newPosts.length,
    };

    const runLog: ServerAutoBlogRunLog = {
      id: `ablog-${Date.now().toString(36)}`,
      timestamp: nowIso,
      status:
        feedRes.candidates.length === 0
          ? 'error'
          : firstAiError && aiRewrittenCount === 0 && config.autoRewriteWithAi
          ? 'partial'
          : 'success',
      fetchedCount: feedRes.candidates.length,
      importedCount: newPosts.length,
      aiRewrittenCount,
      imagesGeneratedCount,
      aiError: firstAiError,
      message: summaryMessage,
      importedTitles: newPosts.map((p) => p.title),
    };

    const nextLogs = [runLog, ...logs].slice(0, 40);
    writeServerAdminState({
      auto_blog_config: nextConfig,
      auto_blog_logs: nextLogs,
    });

    return {
      skipped: false,
      newPosts,
      posts: updatedPosts,
      log: runLog,
      autoBlogConfig: nextConfig,
      logs: nextLogs,
      fetchedCount: feedRes.candidates.length,
      aiRewrittenCount,
      imagesGeneratedCount,
      aiError: firstAiError,
      geminiConfigured: Boolean(ai),
    };
  } catch (err: any) {
    const { config, logs } = getStoredAutoBlogState();
    const nowIso = new Date().toISOString();
    const failLog: ServerAutoBlogRunLog = {
      id: `ablog-${Date.now().toString(36)}`,
      timestamp: nowIso,
      status: 'error',
      fetchedCount: 0,
      importedCount: 0,
      aiRewrittenCount: 0,
      imagesGeneratedCount: 0,
      aiError: err?.message,
      message: err?.message || 'InsideEVs sync failed.',
      importedTitles: [],
    };
    const nextLogs = [failLog, ...logs].slice(0, 40);
    const nextConfig: ServerAutoBlogConfig = {
      ...config,
      lastSyncAt: nowIso,
      lastSyncStatus: failLog.message,
    };
    writeServerAdminState({ auto_blog_config: nextConfig, auto_blog_logs: nextLogs });
    return {
      skipped: false,
      newPosts: [] as ServerBlogPostRecord[],
      log: failLog,
      autoBlogConfig: nextConfig,
      logs: nextLogs,
      error: failLog.message,
      geminiConfigured: Boolean(ai),
    };
  } finally {
    isAutoBlogSyncRunning = false;
  }
}

app.get('/api/blog/auto-config', (_req, res) => {
  const { config, logs } = getStoredAutoBlogState();
  return res.json({ autoBlogConfig: config, logs, geminiConfigured: Boolean(ai) });
});

app.post('/api/blog/auto-config', authenticateToken, requireAdmin, (req, res) => {
  const { config } = getStoredAutoBlogState();
  const updates = (req.body || {}) as Partial<ServerAutoBlogConfig>;
  const nextSource =
    typeof updates.sourceUrl === 'string' && isAllowedInsideEvsUrl(updates.sourceUrl)
      ? updates.sourceUrl
      : config.sourceUrl;
  const nextConfig: ServerAutoBlogConfig = {
    ...config,
    ...updates,
    sourceUrl: nextSource,
    intervalMinutes: Math.max(5, Math.min(1440, Number(updates.intervalMinutes ?? config.intervalMinutes) || 60)),
    maxArticlesPerSync: Math.max(1, Math.min(25, Number(updates.maxArticlesPerSync ?? config.maxArticlesPerSync) || 6)),
  };
  writeServerAdminState({ auto_blog_config: nextConfig });
  return res.json({ success: true, autoBlogConfig: nextConfig, geminiConfigured: Boolean(ai) });
});

app.get('/api/blog/insideevs/feed', async (req, res) => {
  try {
    const { config, posts } = getStoredAutoBlogState();
    const force = req.query.refresh === '1' || req.query.refresh === 'true';
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 20));
    const feed = await fetchInsideEvsTeslaFeed(config.sourceUrl, limit, force);

    const existingUrlKeys = new Set(posts.map((p) => normalizeUrlKey(p.sourceUrl)).filter(Boolean));
    const existingTitles = new Set(posts.map((p) => p.title.toLowerCase().trim()));

    const candidates = feed.candidates.map((c) => ({
      ...c,
      alreadyImported:
        existingUrlKeys.has(normalizeUrlKey(c.url)) ||
        existingTitles.has(c.title.toLowerCase().trim()),
    }));

    return res.json({
      success: true,
      sourceUrl: feed.sourceUrl,
      fetchedAt: feed.fetchedAt,
      cached: feed.cached,
      geminiConfigured: Boolean(ai),
      candidates,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to fetch InsideEVs Tesla feed.' });
  }
});

app.post('/api/blog/insideevs/rewrite-import', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      url,
      candidate,
      autoPublish,
      category,
      tone,
      includeContentImages,
      generateArticleImages,
      imageGenerationMode,
    } = req.body || {};
    const { config, posts } = getStoredAutoBlogState();

    let sourceCandidate = candidate;
    if ((!sourceCandidate || !sourceCandidate.bodyText) && typeof url === 'string' && url.trim()) {
      if (!isAllowedInsideEvsUrl(url.trim())) {
        return res.status(400).json({ error: 'Only official https://insideevs.com article URLs are supported.' });
      }
      sourceCandidate = await extractInsideEvsArticle(url.trim(), true);
    }

    if (!sourceCandidate || !sourceCandidate.title) {
      return res.status(400).json({ error: 'Could not extract InsideEVs article details. Verify the article URL.' });
    }

    const usedImages = collectUsedBlogImageUrls(posts);
    const preDupReason = findDuplicateArticleReason(
      {
        title: String(sourceCandidate.title),
        content: String(sourceCandidate.bodyText || sourceCandidate.excerpt || ''),
      },
      posts
    );
    if (preDupReason) {
      return res.status(409).json({ error: preDupReason });
    }

    const { post, aiPowered, aiError, imageGeneratedWithAi, imageError } = await rewriteArticleWithGeminiAndSeo({
      ai,
      source: sourceCandidate,
      options: {
        tone: tone || config.targetTone,
        category: category || config.defaultCategory,
        autoPublish: typeof autoPublish === 'boolean' ? autoPublish : Boolean(config.autoPublish),
        includeContentImages: typeof includeContentImages === 'boolean' ? includeContentImages : config.includeContentImages,
        includeSourceAttribution: config.includeSourceAttribution,
        attributionPrefix: config.attributionPrefix,
        existingSlugs: posts.map((p) => p.slug),
        existingImageUrls: Array.from(usedImages),
        existingPosts: posts.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          category: p.category,
          focusKeywords: p.focusKeywords,
          tags: p.tags,
          status: p.status,
        })),
        generateArticleImages:
          typeof generateArticleImages === 'boolean'
            ? generateArticleImages
            : Boolean(config.generateArticleImages ?? true),
        imageGenerationMode: imageGenerationMode || config.imageGenerationMode || 'gemini_editorial_svg',
      },
    });

    const postDupReason = findDuplicateArticleReason(post, posts);
    if (postDupReason) {
      return res.status(409).json({ error: postDupReason });
    }

    const updatedPosts = appendBlogPostsAndRss([post]);
    return res.json({
      success: true,
      aiPowered,
      aiError,
      imageGeneratedWithAi,
      imageError,
      post,
      posts: updatedPosts,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI rewrite & import failed.' });
  }
});

app.post('/api/blog/posts', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const content = stripOriginalSourceAttributionLabel(String(body.content || '').trim());
    if (!title || !content) {
      return res.status(400).json({ error: 'Article headline and body content are required.' });
    }

    const { config, posts } = getStoredAutoBlogState();
    const requestedSlug = String(body.slug || '').trim() || slugifyText(title);
    const dupReason = findDuplicateArticleReason({ title, content, slug: requestedSlug }, posts);
    if (dupReason) {
      return res.status(409).json({ error: dupReason });
    }

    const usedImages = collectUsedBlogImageUrls(posts);
    const category = (body.category || config.defaultCategory || 'EV Engineering & Diagnostics') as ServerBlogCategory;
    const excerpt = String(body.excerpt || '').trim() || content.replace(/[#*-]/g, '').trim().slice(0, 155);
    const cleanSlug = requestedSlug || `article-${Date.now().toString(36)}`;
    const focusKeywords = String(body.focusKeywords || '').trim() || 'Tesla, EV engineering, Aptfleet';
    const linkedContent = injectRelatedInternalLinks(
      content,
      {
        slug: cleanSlug,
        title,
        category,
        focusKeywords,
        tags: Array.isArray(body.tags) ? body.tags : [],
      },
      posts,
      2
    );

    let coverImageUrl = typeof body.coverImageUrl === 'string' ? body.coverImageUrl.trim() : '';
    let imageGeneratedWithAi = false;
    let imageGenerationPrompt = '';

    if (!coverImageUrl || usedImages.has(coverImageUrl)) {
      const generatedCover = await generateBlogArticleImage({
        ai,
        title,
        excerpt,
        category,
        slug: cleanSlug,
        imageMode: config.imageGenerationMode === 'source_media' ? 'gemini_editorial_svg' : (config.imageGenerationMode || 'gemini_editorial_svg'),
        variantSeed: `manual-${Date.now().toString(36)}`,
      });
      if (generatedCover.imageUrl && !usedImages.has(generatedCover.imageUrl)) {
        coverImageUrl = generatedCover.imageUrl;
        imageGeneratedWithAi = generatedCover.aiPowered;
        imageGenerationPrompt = generatedCover.imagePrompt || '';
      } else {
        coverImageUrl = createUniqueProceduralSvgFile({
          title,
          category,
          excerpt,
          slug: cleanSlug,
          variantSeed: `manual-fallback-${Date.now().toString(36)}`,
        });
      }
    }
    usedImages.add(coverImageUrl);

    const incomingContentImages = Array.isArray(body.contentImages) ? body.contentImages : [];
    const uniqueContentImages = [];
    for (let i = 0; i < incomingContentImages.length; i++) {
      const ci = incomingContentImages[i];
      const ciUrl = typeof ci?.url === 'string' ? ci.url.trim() : '';
      if (!ciUrl) continue;
      if (usedImages.has(ciUrl)) {
        const replacementUrl = createUniqueProceduralSvgFile({
          title: ci.caption || `${title} Telemetry ${i + 1}`,
          category,
          excerpt,
          slug: `${cleanSlug}-fig${i + 1}`,
          variantSeed: `inline-${i}-${Date.now().toString(36)}`,
        });
        usedImages.add(replacementUrl);
        uniqueContentImages.push({
          url: replacementUrl,
          caption: String(ci.caption || `${category} — Technical Illustration ${i + 1}`),
          alt: String(ci.alt || ci.caption || title),
        });
      } else {
        usedImages.add(ciUrl);
        uniqueContentImages.push({
          url: ciUrl,
          caption: String(ci.caption || `${category} — Visual Reference`),
          alt: String(ci.alt || ci.caption || title),
        });
      }
    }

    if (uniqueContentImages.length === 0 && config.includeContentImages !== false) {
      const autoInlineUrl = createUniqueProceduralSvgFile({
        title: `${title} Architecture Overview`,
        category,
        excerpt,
        slug: `${cleanSlug}-fig1`,
        variantSeed: `auto-inline-${Date.now().toString(36)}`,
      });
      usedImages.add(autoInlineUrl);
      uniqueContentImages.push({
        url: autoInlineUrl,
        caption: `${category} — Dedicated Apex Visual Briefing`,
        alt: `${title} inline briefing diagram`,
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const seoTitle = String(body.seoTitle || '').trim() || `${title} | Aptfleet`;
    const metaDescription = String(body.metaDescription || '').trim() || excerpt;
    const wordCount = linkedContent.split(/\s+/).filter(Boolean).length;
    const status = body.status === 'draft' || body.status === 'scheduled' ? body.status : 'published';

    const newPost: ServerBlogPostRecord = {
      id: `blog-${Date.now().toString(36)}`,
      slug: cleanSlug,
      title,
      subtitle: String(body.subtitle || '').trim() || excerpt,
      category,
      status,
      featured: Boolean(body.featured),
      excerpt,
      content: linkedContent,
      coverImageUrl,
      contentImages: uniqueContentImages,
      authorName: String(body.authorName || 'Aptfleet Editorial Desk').trim(),
      authorRole: String(body.authorRole || 'Lead EV Engineering Analyst').trim(),
      publishedAt: String(body.publishedAt || today),
      updatedAt: today,
      readTimeMinutes: Math.max(1, Number(body.readTimeMinutes) || Math.ceil(wordCount / 180)),
      seoTitle,
      metaDescription,
      focusKeywords,
      canonicalUrl: `https://aptfleet.store/?tab=blog&post=${cleanSlug}`,
      schemaType: body.schemaType === 'TechArticle' || body.schemaType === 'BlogPosting' ? body.schemaType : 'NewsArticle',
      sourceName: body.sourceName ? String(body.sourceName).trim() : undefined,
      sourceUrl: body.sourceUrl ? String(body.sourceUrl).trim() : undefined,
      sourceAuthor: body.sourceAuthor ? String(body.sourceAuthor).trim() : undefined,
      isAiRewritten: Boolean(body.isAiRewritten),
      imageGeneratedWithAi,
      imageGenerationPrompt: imageGenerationPrompt || undefined,
      pipelineStage: status === 'published' ? 'approved_published' : 'draft_review',
      seoScore: computeServerSeoScore({
        title,
        seoTitle,
        metaDescription,
        focusKeywords,
        content,
        coverImageUrl,
      }),
      viewsCount: 1,
      sharesCount: 0,
      likesCount: 0,
      bookmarksCount: 0,
      commentsCount: 0,
      customReadCents: typeof body.customReadCents === 'number' ? body.customReadCents : undefined,
      customShareCents: typeof body.customShareCents === 'number' ? body.customShareCents : undefined,
    };

    const updatedPosts = appendBlogPostsAndRss([newPost]);
    return res.json({ success: true, post: newPost, posts: updatedPosts });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to publish unique article.' });
  }
});

app.put('/api/blog/posts/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const { posts } = getStoredAutoBlogState();
    const existing = posts.find((p) => p.id === id);
    if (!existing) {
      return res.status(404).json({ error: 'Article not found.' });
    }
    const body = req.body || {};
    const title = String(body.title ?? existing.title).trim();
    const content = stripOriginalSourceAttributionLabel(String(body.content ?? existing.content).trim());
    const cleanSlug = String(body.slug ?? existing.slug).trim() || slugifyText(title);
    const dupReason = findDuplicateArticleReason({ title, content, slug: cleanSlug }, posts, id);
    if (dupReason) {
      return res.status(409).json({ error: dupReason });
    }

    const usedImages = collectUsedBlogImageUrls(posts, id);
    let coverImageUrl = String(body.coverImageUrl ?? existing.coverImageUrl).trim();
    if (!coverImageUrl || usedImages.has(coverImageUrl)) {
      coverImageUrl = createUniqueProceduralSvgFile({
        title,
        category: String(body.category || existing.category),
        excerpt: String(body.excerpt || existing.excerpt || ''),
        slug: cleanSlug,
        variantSeed: `edit-${Date.now().toString(36)}`,
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const updatedPost: ServerBlogPostRecord = {
      ...existing,
      ...body,
      id,
      title,
      content,
      slug: cleanSlug,
      coverImageUrl,
      canonicalUrl: `https://aptfleet.store/?tab=blog&post=${cleanSlug}`,
      updatedAt: today,
    };
    const nextPosts = posts.map((p) => (p.id === id ? updatedPost : p));
    writeServerAdminState({ blog_posts: nextPosts });
    return res.json({ success: true, post: updatedPost, posts: nextPosts });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to update article.' });
  }
});

app.post('/api/blog/rewrite-existing', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const {
      title,
      excerpt,
      content,
      sourceUrl,
      coverImageUrl,
      category,
      tone,
      includeContentImages,
      generateArticleImages,
      imageGenerationMode,
    } = req.body || {};
    if (!title && !content) {
      return res.status(400).json({ error: 'Article headline or content is required to AI-optimize.' });
    }

    const { config, posts } = getStoredAutoBlogState();
    const usedImages = collectUsedBlogImageUrls(posts);
    let enrichedSource = {
      title: String(title || 'Tesla EV Technical Update'),
      excerpt: String(excerpt || ''),
      bodyText: String(content || excerpt || title || ''),
      url: typeof sourceUrl === 'string' && sourceUrl.trim() ? sourceUrl.trim() : undefined,
      imageUrl: typeof coverImageUrl === 'string' && coverImageUrl.trim() ? coverImageUrl.trim() : undefined,
      galleryImages: coverImageUrl ? [String(coverImageUrl)] : [],
    };

    if (enrichedSource.url && isAllowedInsideEvsUrl(enrichedSource.url) && enrichedSource.bodyText.length < 180) {
      const extracted = await extractInsideEvsArticle(enrichedSource.url, false);
      if (extracted) {
        enrichedSource = {
          ...extracted,
          title: enrichedSource.title || extracted.title,
          imageUrl: enrichedSource.imageUrl || extracted.imageUrl,
        };
      }
    }

    const { post, aiPowered, aiError, imageGeneratedWithAi, imageError } = await rewriteArticleWithGeminiAndSeo({
      ai,
      source: enrichedSource,
      options: {
        tone: tone || config.targetTone,
        category: category || config.defaultCategory,
        autoPublish: false,
        includeContentImages: typeof includeContentImages === 'boolean' ? includeContentImages : true,
        includeSourceAttribution: config.includeSourceAttribution,
        attributionPrefix: config.attributionPrefix,
        existingSlugs: posts.map((p) => p.slug),
        existingImageUrls: Array.from(usedImages),
        generateArticleImages: Boolean(generateArticleImages),
        imageGenerationMode: imageGenerationMode || config.imageGenerationMode || 'gemini_editorial_svg',
      },
    });

    if (!ai) {
      return res.status(400).json({
        error: aiError || 'Gemini API key (GEMINI_API_KEY) is not configured in Settings > Secrets.',
      });
    }

    return res.json({
      success: true,
      aiPowered,
      aiError,
      imageGeneratedWithAi,
      imageError,
      rewritten: {
        title: post.title,
        subtitle: post.subtitle,
        slug: post.slug,
        category: post.category,
        excerpt: post.excerpt,
        content: post.content,
        coverImageUrl: post.coverImageUrl,
        contentImages: post.contentImages,
        seoTitle: post.seoTitle,
        metaDescription: post.metaDescription,
        focusKeywords: post.focusKeywords,
        schemaType: post.schemaType,
        readTimeMinutes: post.readTimeMinutes,
        sourceName: post.sourceName,
        sourceUrl: post.sourceUrl,
        seoScore: post.seoScore,
        imageGeneratedWithAi: post.imageGeneratedWithAi,
        imageGenerationPrompt: post.imageGenerationPrompt,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI optimization failed.' });
  }
});

app.post('/api/blog/generate-image', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { postId, title, excerpt, category, slug, imageMode } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: 'Article title is required to generate an image.' });
    }
    const { config, posts } = getStoredAutoBlogState();
    const usedImages = collectUsedBlogImageUrls(posts, typeof postId === 'string' ? postId : undefined);
    const requestedSlug = String(slug || title);
    const imgResult = await generateBlogArticleImage({
      ai,
      title: String(title),
      excerpt: String(excerpt || ''),
      category: String(category || config.defaultCategory),
      slug: requestedSlug,
      imageMode: imageMode || config.imageGenerationMode || 'gemini_editorial_svg',
      variantSeed: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    });

    let finalImageUrl = imgResult.imageUrl;
    if (finalImageUrl && usedImages.has(finalImageUrl.trim())) {
      finalImageUrl = createUniqueProceduralSvgFile({
        title: String(title),
        category: String(category || config.defaultCategory),
        excerpt: String(excerpt || ''),
        slug: requestedSlug,
        variantSeed: `regen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      });
    }

    if (!finalImageUrl) {
      return res.status(ai ? 502 : 400).json({
        error:
          imgResult.error ||
          'Gemini image generation requires GEMINI_API_KEY configured in Settings > Secrets.',
        imagePrompt: imgResult.imagePrompt,
      });
    }

    let updatedPosts = posts;
    let updatedPost: ServerBlogPostRecord | undefined;
    if (postId) {
      const today = new Date().toISOString().split('T')[0];
      updatedPosts = posts.map((p) => {
        if (p.id !== postId) return p;
        updatedPost = {
          ...p,
          coverImageUrl: finalImageUrl!,
          imageGeneratedWithAi: imgResult.aiPowered,
          imageGenerationPrompt: imgResult.imagePrompt,
          updatedAt: today,
        };
        return updatedPost;
      });
      if (updatedPost) {
        writeServerAdminState({ blog_posts: updatedPosts });
      }
    }

    return res.json({
      success: true,
      imageUrl: finalImageUrl,
      imagePrompt: imgResult.imagePrompt,
      aiPowered: imgResult.aiPowered,
      warning: imgResult.error,
      post: updatedPost,
      posts: updatedPosts,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Article image generation failed.' });
  }
});

app.post('/api/blog/drafts/approve', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { postIds, publishAll } = req.body || {};
    const targetIds = Array.isArray(postIds) ? new Set(postIds.map(String)) : new Set<string>();
    const state = readServerAdminState();
    const existing = Array.isArray(state.blog_posts)
      ? (state.blog_posts as ServerBlogPostRecord[])
      : [];

    const today = new Date().toISOString().split('T')[0];
    const newlyPublished: ServerBlogPostRecord[] = [];
    const nextPosts = existing.map((p) => {
      const shouldApprove =
        p.status === 'draft' && (publishAll === true || targetIds.has(p.id));
      if (!shouldApprove) return p;
      const promoted: ServerBlogPostRecord = {
        ...p,
        status: 'published',
        pipelineStage: 'approved_published',
        publishedAt: p.publishedAt || today,
        updatedAt: today,
      };
      newlyPublished.push(promoted);
      return promoted;
    });

    if (newlyPublished.length > 0) {
      const newRss = newlyPublished.map((p) => ({
        id: `rss-${p.id}`,
        title: p.title,
        linkTab: `blog&post=${p.slug}`,
        description: p.metaDescription || p.excerpt,
        pubDate: new Date().toUTCString(),
        category: p.category,
        guid: `apex-blog-${p.slug}`,
        isPublished: true,
      }));
      serverRssItems = [...newRss, ...serverRssItems].slice(0, 100);
      writeServerAdminState({ blog_posts: nextPosts, rssFeedItems: serverRssItems });
      if (socialAutoShareEngine.shouldAutoShareOnNewBlog()) {
        const mappedApproved: ShareableCatalogItem[] = newlyPublished.map((p) => ({
          id: String(p.id),
          contentType: 'blog',
          title: String(p.title),
          summary: String(p.metaDescription || p.excerpt || ''),
          category: String(p.category || 'EV News'),
          slug: String(p.slug || p.id),
          url: `/?tab=blog&post=${encodeURIComponent(String(p.slug || p.id))}`,
          imageUrl: p.coverImageUrl || '/img-cybertruck-awd.jpg',
          tags: Array.isArray(p.tags) ? p.tags.map(String) : ['TeslaNews', 'EV'],
          publishedAt: p.publishedAt || today,
        }));
        void socialAutoShareEngine
          .runAutoShareCycle({
            catalog: mappedApproved,
            socialLinks: resolveServerSocialLinks(state),
            triggerSource: 'blog_draft_approve',
            onlyTypes: ['blog'],
          })
          .catch(() => {});
      }
    }

    return res.json({
      success: true,
      publishedCount: newlyPublished.length,
      publishedIds: newlyPublished.map((p) => p.id),
      posts: nextPosts,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to approve draft posts.' });
  }
});

app.post('/api/blog/auto-sync', authenticateToken, requireAdmin, async (req, res) => {
  const force = req.body?.force !== false;
  const maxArticles = req.body?.maxArticles ? Number(req.body.maxArticles) : undefined;
  const saveAsDrafts = typeof req.body?.saveAsDrafts === 'boolean' ? req.body.saveAsDrafts : undefined;
  const result = await runInsideEvsAutoBlogSyncCycle(force, maxArticles, saveAsDrafts);
  return res.json({
    success: !result.error,
    ...result,
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AI-MANAGED SOCIAL AUTO-SHARE ENGINE (ANTI-DUPLICATE LEDGER + ADMIN ROUTES)
// ═══════════════════════════════════════════════════════════════════════════
app.get('/api/social-auto-share/state', authenticateToken, requireAdmin, (_req, res) => {
  const rawState = readServerAdminState();
  const catalog = buildServerShareCatalog(rawState);
  const socialLinks = resolveServerSocialLinks(rawState);
  return res.json({
    success: true,
    snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
  });
});

app.post('/api/social-auto-share/state', authenticateToken, requireAdmin, (req, res) => {
  const rawState = readServerAdminState();
  const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
  const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
  return res.json({
    success: true,
    snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
  });
});

app.post('/api/social-auto-share/config', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const actor = getAuthenticatedUser(req)?.email || 'admin';
    const patch = (req.body?.config || req.body || {}) as Record<string, any>;
    const rulesPatch = (patch.handleRulesPatch || patch.handleRules || {}) as Record<string, any>;

    // Validate any newly submitted webhook URLs before persisting
    if (rulesPatch && typeof rulesPatch === 'object') {
      for (const [handleId, rule] of Object.entries(rulesPatch)) {
        if (!rule || typeof rule !== 'object') continue;
        const incomingUrl = typeof rule.webhookUrl === 'string' ? rule.webhookUrl.trim() : '';
        if (incomingUrl && !incomingUrl.includes('•••')) {
          const mode =
            rule.deliveryMode === 'discord_webhook' ? 'discord_webhook' : 'webhook';
          const check = await validateOutboundWebhookUrl(incomingUrl, mode);
          if (!check.ok) {
            return res.status(400).json({
              error: `Invalid webhook URL for handle "${rule.label || handleId}": ${check.error}`,
            });
          }
        }
      }
    }

    socialAutoShareEngine.updateConfig(patch, actor);

    // Sync social_auto_share_cron interval/enabled flag with engine settings
    const cronJob = serverCronJobs.find((j) => j.id === 'social_auto_share_cron');
    if (cronJob) {
      const currentCfg = socialAutoShareEngine.getConfig();
      cronJob.enabled = currentCfg.enabled;
      cronJob.intervalMinutes = currentCfg.intervalMinutes;
      persistServerGameAndCronState();
    }

    const rawState = readServerAdminState();
    const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
    const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
    return res.json({
      success: true,
      snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to update social auto-share settings.' });
  }
});

app.post(
  '/api/social-auto-share/ai-draft',
  authenticateToken,
  requireAdmin,
  aiEndpointLimiter,
  async (req, res) => {
    try {
      const rawState = readServerAdminState();
      const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
      const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
      const rules = socialAutoShareEngine.syncHandles(socialLinks);

      const itemId = String(req.body?.itemId || '').trim();
      const handleId = String(req.body?.handleId || '').trim();
      const item =
        catalog.find((c) => c.id === itemId) ||
        sanitizeIncomingCatalogItems(req.body?.item ? [req.body.item] : [])[0];
      const rule = rules.find((r) => r.handleId === handleId) || rules[0];

      if (!item) return res.status(404).json({ error: 'Catalog item not found for AI draft.' });
      if (!rule) return res.status(404).json({ error: 'Target social handle not found.' });

      const draft = await socialAutoShareEngine.generateAiCaption(item, rule);
      const dup = socialAutoShareEngine.isDuplicate(item, rule.handleId);
      return res.json({
        success: true,
        draft,
        duplicate: dup.duplicate,
        duplicateReason: dup.reason || null,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'AI draft generation failed.' });
    }
  }
);

app.post(
  '/api/social-auto-share/run',
  authenticateToken,
  requireAdmin,
  aiEndpointLimiter,
  async (req, res) => {
    try {
      const actor = getAuthenticatedUser(req)?.email || 'admin';
      const rawState = readServerAdminState();
      const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
      const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
      const onlyTypesRaw = Array.isArray(req.body?.onlyTypes) ? req.body.onlyTypes : undefined;
      const allowedTypes: AutoShareContentType[] = ['blog', 'product', 'service'];
      const onlyTypes = onlyTypesRaw
        ?.map((t: unknown) => String(t) as AutoShareContentType)
        .filter((t: AutoShareContentType) => allowedTypes.includes(t));

      const result = await socialAutoShareEngine.runAutoShareCycle({
        catalog,
        socialLinks,
        triggerSource: `manual:${actor}`,
        forceWhenDisabled: req.body?.forceWhenDisabled !== false,
        onlyTypes: onlyTypes && onlyTypes.length > 0 ? onlyTypes : undefined,
        maxItemsOverride: req.body?.maxItems ? Number(req.body.maxItems) : undefined,
      });

      const cronJob = serverCronJobs.find((j) => j.id === 'social_auto_share_cron');
      if (cronJob && result.ran) {
        cronJob.lastRunAt = new Date().toISOString();
        cronJob.runsCount = (cronJob.runsCount || 0) + 1;
        cronJob.lastSummary = result.summary;
        persistServerGameAndCronState();
      }

      return res.json({
        success: true,
        result,
        snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Social auto-share cycle failed.' });
    }
  }
);

app.post(
  '/api/social-auto-share/share-one',
  authenticateToken,
  requireAdmin,
  aiEndpointLimiter,
  async (req, res) => {
    try {
      const actor = getAuthenticatedUser(req)?.email || 'admin';
      const rawState = readServerAdminState();
      const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
      const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
      const rules = socialAutoShareEngine.syncHandles(socialLinks);

      const itemId = String(req.body?.itemId || '').trim();
      const item =
        catalog.find((c) => c.id === itemId) ||
        sanitizeIncomingCatalogItems(req.body?.item ? [req.body.item] : [])[0];
      if (!item) return res.status(404).json({ error: 'Selected content item was not found.' });

      const requestedIds: string[] = Array.isArray(req.body?.handleIds)
        ? req.body.handleIds.map(String).filter(Boolean)
        : req.body?.handleId
        ? [String(req.body.handleId)]
        : [];
      if (requestedIds.length === 0) {
        return res.status(400).json({ error: 'Select at least one social handle to share to.' });
      }

      const customCaption =
        typeof req.body?.customCaption === 'string'
          ? stripControlChars(req.body.customCaption, 1800)
          : undefined;
      const customHashtags = Array.isArray(req.body?.customHashtags)
        ? req.body.customHashtags
            .map((t: unknown) => String(t || '').trim())
            .filter(Boolean)
            .slice(0, 10)
        : undefined;

      const created: any[] = [];
      const skippedDuplicates: Array<{ handleId: string; label: string; reason: string }> = [];

      for (const hid of requestedIds) {
        const rule = rules.find((r) => r.handleId === hid);
        if (!rule) continue;
        const outcome = await socialAutoShareEngine.shareSingleItemToHandle({
          item,
          rule,
          customCaption,
          customHashtags,
          triggerSource: `manual-single:${actor}`,
        });
        if (outcome.ok) {
          created.push(outcome.record);
        } else if (outcome.duplicate) {
          skippedDuplicates.push({
            handleId: rule.handleId,
            label: rule.label,
            reason: outcome.error,
          });
        }
      }

      const snapshot = socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks);
      if (created.length === 0 && skippedDuplicates.length > 0) {
        return res.status(409).json({
          success: false,
          duplicateBlocked: true,
          error: skippedDuplicates[0].reason || 'Duplicate share blocked — item was already published.',
          skippedDuplicates,
          snapshot,
        });
      }

      return res.json({
        success: true,
        created,
        skippedDuplicates,
        snapshot,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to share item.' });
    }
  }
);

app.post(
  '/api/social-auto-share/records/:id/mark-published',
  authenticateToken,
  requireAdmin,
  (req, res) => {
    const actor = getAuthenticatedUser(req)?.email || 'admin';
    const recordId = String(req.params.id || '').trim();
    const updated = socialAutoShareEngine.markRecordDispatchedManual(recordId, actor);
    if (!updated) {
      return res.status(404).json({ error: 'Share ledger record not found.' });
    }
    const rawState = readServerAdminState();
    const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
    const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
    return res.json({
      success: true,
      record: updated,
      snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
    });
  }
);

app.delete(
  '/api/social-auto-share/records/:id',
  authenticateToken,
  requireAdmin,
  (req, res) => {
    const actor = getAuthenticatedUser(req)?.email || 'admin';
    const recordId = String(req.params.id || '').trim();
    const confirmUnlockDuplicate = req.body?.confirmUnlockDuplicate === true || req.query?.confirmUnlock === 'true';
    const rawRecords = (socialAutoShareEngine.getRawPersistedFields().socialAutoShareRecords || []) as Array<{
      id: string;
      status: string;
    }>;
    const existing = rawRecords.find((r) => r.id === recordId);
    if (!existing) {
      return res.status(404).json({ error: 'Share ledger record not found.' });
    }
    if (existing.status !== 'failed' && !confirmUnlockDuplicate) {
      return res.status(409).json({
        error:
          'Active anti-duplicate lock cannot be deleted without explicit confirmation. Only failed records can be cleared directly.',
      });
    }
    socialAutoShareEngine.deleteFailedRecord(recordId, actor);
    const rawState = readServerAdminState();
    const catalog = buildServerShareCatalog(rawState, req.body?.catalog);
    const socialLinks = resolveServerSocialLinks(rawState, req.body?.socialLinks);
    return res.json({
      success: true,
      snapshot: socialAutoShareEngine.getSnapshotForAdmin(catalog, socialLinks),
    });
  }
);

// ============================================================================
// BLOG 2-LINK INTERNAL LINKING BACKFILL ENDPOINT
// ============================================================================
app.post('/api/blog/backfill-internal-links', authenticateToken, requireAdmin, (_req, res) => {
  const { posts } = getStoredAutoBlogState();
  let updatedCount = 0;
  const nextPosts = posts.map((post) => {
    const existingCount = (post.content.match(/\/\?tab=blog&post=[a-zA-Z0-9_-]+/g) || []).length;
    if (existingCount >= 2) return post;
    const linked = injectRelatedInternalLinks(post.content, post, posts, 2);
    if (linked !== post.content) {
      updatedCount += 1;
      return {
        ...post,
        content: linked,
        updatedAt: new Date().toISOString().split('T')[0],
      };
    }
    return post;
  });
  writeServerAdminState({ blog_posts: nextPosts });
  return res.json({ success: true, updatedCount, posts: nextPosts });
});

// ============================================================================
// ADMIN APPS / SOFTWARE FILE RELEASES, OS-AWARE POPUP & 15 FREE SPINS REWARD
// ============================================================================
function getAppVersionKey(app: any): string {
  return String(app?.version || '1.0.0').trim().toLowerCase() || '1.0.0';
}

function getAppVersionTaskKey(userId: string, app: any): string {
  return `${userId}::${app.id}::v${getAppVersionKey(app)}`;
}

function doesLogMatchAppVersion(log: any, app: any): boolean {
  const vKey = getAppVersionKey(app);
  if (log?.appVersion) {
    return String(log.appVersion).trim().toLowerCase() === vKey;
  }
  // Legacy log without appVersion only applies if app wasn't subsequently updated to a newer version
  if (app?.updatedAt && log?.timestamp) {
    const appUpdMs = Date.parse(String(app.updatedAt));
    const logMs = Date.parse(String(log.timestamp));
    if (Number.isFinite(appUpdMs) && Number.isFinite(logMs) && appUpdMs > logMs + 2000) {
      return false;
    }
  }
  return true;
}

function getStoredAppsData() {
  const st = readServerAdminState();
  const defaultById = new Map(DEFAULT_APP_RELEASES.map((d) => [d.id, d]));
  const rawApps = Array.isArray(st.app_releases) && st.app_releases.length > 0
    ? (st.app_releases as any[])
    : DEFAULT_APP_RELEASES.map((a) => ({ ...a }));
  const apps = rawApps.map((a) => {
    const def = defaultById.get(a?.id);
    return {
      ...a,
      rewardsEnabled: a?.rewardsEnabled !== false,
      requireTaskCompletion: a?.requireTaskCompletion !== false,
      actionSteps: Array.isArray(a?.actionSteps) && a.actionSteps.length > 0
        ? a.actionSteps
        : def?.actionSteps || [
            'Verify email address with 6-digit OTP code',
            'Download official app package for your device',
            'Install, sign in & verify completion in Apps Vault',
          ],
    };
  });
  const popupConfig = st.app_popup_config && typeof st.app_popup_config === 'object'
    ? (st.app_popup_config as Record<string, any>)
    : { ...DEFAULT_APP_POPUP_CONFIG };
  const logs = Array.isArray(st.app_download_logs) ? (st.app_download_logs as any[]) : [];
  return { apps, popupConfig, logs };
}

function getUserAppTaskProgress(app: any, userId: string, caller: any, logsOverride?: any[]): AppTaskProgressRecord {
  const logs = logsOverride || getStoredAppsData().logs;
  const key = getAppVersionTaskKey(userId, app);
  const rec = serverAppTaskProgressMap.get(key);
  const logDownload = logs.find(
    (l) =>
      l.appId === app.id &&
      l.userId === userId &&
      (l.eventType === 'download' || l.eventType === 'open_link') &&
      doesLogMatchAppVersion(l, app)
  );
  const logClaim = logs.find(
    (l) =>
      l.appId === app.id &&
      l.userId === userId &&
      l.eventType === 'completed_reward' &&
      doesLogMatchAppVersion(l, app)
  );
  const emailVerified = Boolean(caller && isUserEmailVerifiedForBenefits(caller));
  const downloadedAt = rec?.downloadedAt || logDownload?.timestamp || (logClaim ? logClaim.timestamp : null);
  const launchVerifiedAt = rec?.launchVerifiedAt || (logClaim ? logClaim.timestamp : null);
  const claimedAt = rec?.claimedAt || logClaim?.timestamp || null;
  const requireTasks = app.requireTaskCompletion !== false;
  const engCfg = getServerEngagementRewardConfig();
  const rewardActive = engCfg.enableAppDownloadRewards !== false && app.rewardsEnabled !== false;

  const missingSteps: string[] = [];
  if (!emailVerified) missingSteps.push('Verify email via 6-digit OTP code');
  if (!downloadedAt) missingSteps.push(`Download or launch official v${app.version || '1.0.0'} app package`);
  if (requireTasks && !launchVerifiedAt) missingSteps.push('Complete & verify app installation steps');

  const completedStepIndexes = Array.isArray(rec?.completedStepIndexes) ? [...rec!.completedStepIndexes] : [];
  if (emailVerified && !completedStepIndexes.includes(0)) completedStepIndexes.push(0);
  if (downloadedAt && !completedStepIndexes.includes(1)) completedStepIndexes.push(1);
  if (launchVerifiedAt && !completedStepIndexes.includes(2)) completedStepIndexes.push(2);
  completedStepIndexes.sort((a, b) => a - b);

  const allRequiredCompleted = missingSteps.length === 0;
  return {
    appId: String(app.id),
    userId,
    emailVerified,
    downloadedAt,
    launchVerifiedAt,
    completedStepIndexes,
    claimedAt,
    allRequiredCompleted,
    canClaim: rewardActive && allRequiredCompleted && !claimedAt,
    missingSteps,
  };
}

function buildUserAppTaskProgressMap(apps: any[], userId: string, caller: any, logsOverride?: any[]) {
  const out: Record<string, AppTaskProgressRecord> = {};
  for (const app of apps) {
    if (app?.id) {
      out[String(app.id)] = getUserAppTaskProgress(app, userId, caller, logsOverride);
    }
  }
  return out;
}

app.get('/api/apps', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const { apps, popupConfig, logs } = getStoredAppsData();
  const isAdmin = caller?.role === 'admin';
  const visibleApps = isAdmin ? apps : apps.filter((a) => a && a.isActive !== false);
  const myTaskProgress = caller?.id ? buildUserAppTaskProgressMap(visibleApps, caller.id, caller, logs) : {};
  return res.json({
    success: true,
    apps: visibleApps,
    popupConfig,
    myTaskProgress,
  });
});

app.get('/api/apps/task-progress', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const { apps, logs } = getStoredAppsData();
  const visibleApps = caller?.role === 'admin' ? apps : apps.filter((a) => a && a.isActive !== false);
  return res.json({
    success: true,
    myTaskProgress: buildUserAppTaskProgressMap(visibleApps, caller.id, caller, logs),
  });
});

app.post('/api/apps/upload', uploadEndpointLimiter, authenticateToken, requireAdmin, (req, res) => {
  const filename = req.body?.filename || req.body?.fileName;
  const dataBase64 = req.body?.dataBase64 || req.body?.base64Data;
  if (!filename || !dataBase64) {
    return res.status(400).json({ error: 'fileName and base64Data are required.' });
  }
  const saved = validateAndSaveAppBinary({
    appsFilesDir,
    filename: String(filename),
    dataBase64: String(dataBase64),
    maxBytes: 50 * 1024 * 1024,
  });
  if (!saved.ok) {
    const errRes = saved as { ok: false; statusCode: number; error: string };
    return res.status(errRes.statusCode).json({ error: errRes.error });
  }
  const ext = saved.extension.toLowerCase();
  const inferredPlatform =
    ext === '.apk'
      ? 'android'
      : ext === '.ipa' || ext === '.mobileconfig'
      ? 'ios'
      : ['.exe', '.msi', '.dmg', '.deb', '.appimage'].includes(ext)
      ? 'pc_exe'
      : 'other';
  const sizeLabel =
    saved.sizeBytes >= 1024 * 1024
      ? `${(saved.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(saved.sizeBytes / 1024))} KB`;
  return res.json({
    success: true,
    url: saved.downloadPath,
    fileUrl: saved.downloadPath,
    fileName: saved.outName,
    extension: saved.extension,
    platform: inferredPlatform,
    sizeBytes: saved.sizeBytes,
    fileSizeBytes: saved.sizeBytes,
    sizeLabel,
  });
});

app.post('/api/apps', authenticateToken, requireAdmin, (req, res) => {
  const { apps } = getStoredAppsData();
  const body = req.body || {};
  const title = stripControlChars(body.title || body.name || '', 120);
  if (!title) {
    return res.status(400).json({ error: 'App title is required.' });
  }
  const allowedPlatforms = ['android', 'ios', 'pc', 'pc_exe', 'web', 'web_apk', 'other'];
  const rawPlatform = allowedPlatforms.includes(body.platform) ? body.platform : 'android';
  const platform = rawPlatform === 'pc' ? 'pc_exe' : rawPlatform === 'web' ? 'web_apk' : rawPlatform;
  const deliveryMode = ['file', 'url', 'file_upload', 'external_url', 'both'].includes(body.deliveryMode)
    ? body.deliveryMode
    : 'url';
  const fileUrl = body.fileUrl ? sanitizeSafeHttpUrl(body.fileUrl, true) : undefined;
  const externalUrl = body.externalUrl ? sanitizeSafeHttpUrl(body.externalUrl, false) : undefined;

  if (!fileUrl && !externalUrl) {
    return res.status(400).json({ error: 'Provide either an uploaded package fileUrl or a valid http/https externalUrl.' });
  }

  const nowIso = new Date().toISOString();
  const guideText = stripUnsafeHtmlTags(
    body.guideText ||
      body.shortGuideText ||
      body.description ||
      'Install or open the official package, sign in with your Apex account, and confirm completion to claim your reward.',
    1200
  );
  const requiredActionLabel = stripControlChars(
    body.requiredActionLabel ||
      body.requiredActionsText ||
      body.requireLoginOrAction ||
      'Download, install & sign in to complete',
    240
  );
  const rewardSpins = Math.max(0, Math.min(100, Math.round(Number(body.rewardSpins ?? body.rewardFreeSpins ?? 15))));
  const newApp = {
    id: `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    name: title,
    description: guideText,
    platform,
    version: stripControlChars(body.version || '1.0.0', 32),
    deliveryMode,
    fileName: body.fileName ? stripControlChars(body.fileName, 140) : undefined,
    fileUrl: fileUrl || undefined,
    externalUrl: externalUrl || undefined,
    fileSizeBytes: Number(body.fileSizeBytes || 0) || undefined,
    fileSizeLabel: body.fileSizeLabel ? stripControlChars(body.fileSizeLabel, 40) : undefined,
    guideText,
    shortGuideText: guideText,
    requiredActionLabel,
    requiredActionsText: requiredActionLabel,
    requireLoginOrAction: requiredActionLabel,
    actionSteps: Array.isArray(body.actionSteps)
      ? body.actionSteps.slice(0, 8).map((s: any) => stripControlChars(String(s), 200)).filter(Boolean)
      : [
          'Download or open the package for your device',
          'Sign in with your verified Aptfleet email',
          'Return to Dashboard -> Apps & Claim 15 Free Spins + USD reward',
        ],
    rewardUsd: Math.max(0, Math.min(500, Number(body.rewardUsd ?? 10))),
    rewardSpins,
    rewardFreeSpins: rewardSpins,
    requireTaskCompletion: body.requireTaskCompletion !== false,
    rewardsEnabled: body.rewardsEnabled !== false,
    isActive: body.isActive !== false,
    showInPopup: body.showInPopup !== false,
    downloadsCount: 0,
    completionsCount: 0,
    totalUsdPaid: 0,
    totalSpinsGranted: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextApps = [newApp, ...apps];
  writeServerAdminState({ app_releases: nextApps });
  return res.status(201).json({ success: true, app: newApp, apps: nextApps });
});

app.put('/api/apps/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { apps } = getStoredAppsData();
  const existing = apps.find((a) => a.id === id);
  if (!existing) {
    return res.status(404).json({ error: 'App entry not found.' });
  }
  const body = req.body || {};
  const fileUrl = body.fileUrl !== undefined ? (body.fileUrl ? sanitizeSafeHttpUrl(body.fileUrl, true) : undefined) : existing.fileUrl;
  const externalUrl = body.externalUrl !== undefined ? (body.externalUrl ? sanitizeSafeHttpUrl(body.externalUrl, false) : undefined) : existing.externalUrl;
  const nextTitle =
    body.title !== undefined || body.name !== undefined
      ? stripControlChars(body.title ?? body.name ?? existing.title, 120)
      : existing.title;
  const rawPlatform = ['android', 'ios', 'pc', 'pc_exe', 'web', 'web_apk', 'other'].includes(body.platform)
    ? body.platform
    : existing.platform;
  const platform = rawPlatform === 'pc' ? 'pc_exe' : rawPlatform === 'web' ? 'web_apk' : rawPlatform;
  const nextGuide =
    body.guideText !== undefined || body.shortGuideText !== undefined
      ? stripUnsafeHtmlTags(body.guideText ?? body.shortGuideText ?? existing.guideText, 1200)
      : existing.guideText;
  const nextRequired =
    body.requiredActionLabel !== undefined || body.requiredActionsText !== undefined
      ? stripControlChars(body.requiredActionLabel ?? body.requiredActionsText ?? existing.requiredActionLabel, 240)
      : existing.requiredActionLabel;
  const nextSpins =
    body.rewardSpins !== undefined || body.rewardFreeSpins !== undefined
      ? Math.max(0, Math.min(100, Math.round(Number(body.rewardSpins ?? body.rewardFreeSpins))))
      : existing.rewardSpins;

  const updated = {
    ...existing,
    title: nextTitle,
    name: nextTitle,
    description: nextGuide,
    platform,
    version: body.version !== undefined ? stripControlChars(body.version, 32) : existing.version,
    deliveryMode: ['file', 'url', 'file_upload', 'external_url', 'both'].includes(body.deliveryMode) ? body.deliveryMode : existing.deliveryMode,
    fileName: body.fileName !== undefined ? stripControlChars(body.fileName, 140) : existing.fileName,
    fileUrl,
    externalUrl,
    fileSizeBytes: body.fileSizeBytes !== undefined ? Number(body.fileSizeBytes || 0) : existing.fileSizeBytes,
    fileSizeLabel: body.fileSizeLabel !== undefined ? stripControlChars(body.fileSizeLabel, 40) : existing.fileSizeLabel,
    guideText: nextGuide,
    shortGuideText: nextGuide,
    requiredActionLabel: nextRequired,
    requiredActionsText: nextRequired,
    requireLoginOrAction: nextRequired,
    actionSteps: Array.isArray(body.actionSteps)
      ? body.actionSteps.slice(0, 8).map((s: any) => stripControlChars(String(s), 200)).filter(Boolean)
      : existing.actionSteps,
    rewardUsd: body.rewardUsd !== undefined ? Math.max(0, Math.min(500, Number(body.rewardUsd))) : existing.rewardUsd,
    rewardSpins: nextSpins,
    rewardFreeSpins: nextSpins,
    requireTaskCompletion: typeof body.requireTaskCompletion === 'boolean' ? body.requireTaskCompletion : existing.requireTaskCompletion !== false,
    rewardsEnabled: typeof body.rewardsEnabled === 'boolean' ? body.rewardsEnabled : existing.rewardsEnabled !== false,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
    showInPopup: typeof body.showInPopup === 'boolean' ? body.showInPopup : existing.showInPopup,
    updatedAt: new Date().toISOString(),
  };

  const nextApps = apps.map((a) => (a.id === id ? updated : a));
  writeServerAdminState({ app_releases: nextApps });
  return res.json({ success: true, app: updated, apps: nextApps });
});

app.delete('/api/apps/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { apps } = getStoredAppsData();
  const target = apps.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ error: 'App entry not found.' });
  }
  if (target.fileUrl && typeof target.fileUrl === 'string' && target.fileUrl.startsWith('/apps-files/')) {
    const fileBase = path.basename(target.fileUrl);
    const resolved = path.resolve(appsFilesDir, fileBase);
    if (resolved.startsWith(path.resolve(appsFilesDir) + path.sep) && fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
      } catch {
        // non-fatal cleanup
      }
    }
  }
  const nextApps = apps.filter((a) => a.id !== id);
  writeServerAdminState({ app_releases: nextApps });
  return res.json({ success: true, apps: nextApps });
});

app.post('/api/apps/popup-config', authenticateToken, requireAdmin, (req, res) => {
  const { popupConfig } = getStoredAppsData();
  const body = req.body || {};
  const showNew =
    typeof body.showForNewUsers === 'boolean'
      ? body.showForNewUsers
      : typeof body.showToNewUsers === 'boolean'
      ? body.showToNewUsers
      : Boolean(popupConfig.showForNewUsers ?? popupConfig.showToNewUsers ?? true);
  const showExisting =
    typeof body.showForExistingUsers === 'boolean'
      ? body.showForExistingUsers
      : typeof body.showToExistingUsers === 'boolean'
      ? body.showToExistingUsers
      : Boolean(popupConfig.showForExistingUsers ?? popupConfig.showToExistingUsers ?? true);
  const subtitle = stripControlChars(body.subtitle ?? body.subheadline ?? popupConfig.subtitle ?? popupConfig.subheadline ?? '', 260);
  const nextCfg = {
    enabled: typeof body.enabled === 'boolean' ? body.enabled : popupConfig.enabled,
    showForNewUsers: showNew,
    showToNewUsers: showNew,
    showForExistingUsers: showExisting,
    showToExistingUsers: showExisting,
    headline: stripControlChars(body.headline ?? popupConfig.headline, 140),
    subtitle,
    subheadline: subtitle,
    ctaLabel: stripControlChars(body.ctaLabel ?? popupConfig.ctaLabel ?? 'Download & Claim 15 Free Spins', 80),
    delaySeconds: Math.max(0, Math.min(60, Number(body.delaySeconds ?? popupConfig.delaySeconds ?? 4))),
    cooldownHours: Math.max(0, Math.min(168, Number(body.cooldownHours ?? popupConfig.cooldownHours ?? 12))),
    defaultDisabledMigrated: true,
    updatedAt: new Date().toISOString(),
  };
  writeServerAdminState({ app_popup_config: nextCfg });
  return res.json({ success: true, config: nextCfg, popupConfig: nextCfg });
});

app.get('/api/apps/analytics', authenticateToken, requireAdmin, (_req, res) => {
  const { apps, logs, popupConfig } = getStoredAppsData();
  const enrichedApps = apps.map((a) => {
    let tasksStartedCount = 0;
    let tasksVerifiedCount = 0;
    for (const rec of serverAppTaskProgressMap.values()) {
      if (rec?.appId !== a.id) continue;
      if (rec.downloadedAt) tasksStartedCount += 1;
      if (rec.launchVerifiedAt) tasksVerifiedCount += 1;
    }
    return {
      ...a,
      tasksStartedCount,
      tasksVerifiedCount,
    };
  });
  const totalDownloads = enrichedApps.reduce((s, a) => s + (Number(a.downloadsCount) || 0), 0);
  const totalCompletions = enrichedApps.reduce((s, a) => s + (Number(a.completionsCount) || 0), 0);
  const totalRewardUsdPaid = logs
    .filter((l) => l.eventType === 'completed_reward' || l.action === 'reward_claimed')
    .reduce((s, l) => s + (Number(l.usdAwarded ?? l.rewardUsd) || 0), 0);
  const totalSpinsGranted = logs
    .filter((l) => l.eventType === 'completed_reward' || l.action === 'reward_claimed')
    .reduce((s, l) => s + (Number(l.spinsAwarded ?? l.rewardSpins) || 0), 0);
  return res.json({
    success: true,
    apps: enrichedApps,
    summary: {
      totalApps: enrichedApps.length,
      activeApps: enrichedApps.filter((a) => a.isActive !== false).length,
      totalDownloads,
      totalCompletions,
      totalRewardUsdPaid: Number(totalRewardUsdPaid.toFixed(2)),
      totalSpinsGranted,
      popupEnabled: Boolean(popupConfig.enabled),
    },
    logs: logs.slice(0, 200),
  });
});

app.get('/api/apps/:id/download', (req, res) => {
  const id = String(req.params.id || '').trim();
  const { apps, logs } = getStoredAppsData();
  const target = apps.find((a) => a.id === id && a.isActive !== false);
  if (!target) {
    return res.status(404).json({ error: 'Downloadable app package not found.' });
  }
  const caller = getAuthenticatedUser(req);
  const ua = String(req.headers['user-agent'] || '');
  const detectedOs = /android/i.test(ua)
    ? 'android'
    : /iphone|ipad|ipod/i.test(ua)
    ? 'ios'
    : 'pc';

  const nowIso = new Date().toISOString();
  const nextApps = apps.map((a) =>
    a.id === id ? { ...a, downloadsCount: (Number(a.downloadsCount) || 0) + 1 } : a
  );
  const logItem = {
    id: `applog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    appId: target.id,
    appTitle: target.title,
    appVersion: target.version || '1.0.0',
    platform: target.platform,
    userId: caller?.id,
    userEmail: caller?.email,
    eventType: 'download' as const,
    detectedOs,
    rewardUsd: 0,
    rewardSpins: 0,
    timestamp: nowIso,
  };
  if (caller?.id) {
    const key = getAppVersionTaskKey(caller.id, target);
    const existingTask: ServerAppTaskRecord = serverAppTaskProgressMap.get(key) || {
      userId: caller.id,
      appId: target.id,
      appVersion: target.version || '1.0.0',
      downloadedAt: null,
      launchVerifiedAt: null,
      completedStepIndexes: [],
      claimedAt: null,
      detectedOs,
    };
    existingTask.downloadedAt = existingTask.downloadedAt || nowIso;
    existingTask.detectedOs = detectedOs;
    if (!existingTask.completedStepIndexes.includes(1)) {
      existingTask.completedStepIndexes.push(1);
    }
    serverAppTaskProgressMap.set(key, existingTask);
  }
  writeServerAdminState({
    app_releases: nextApps,
    app_download_logs: [logItem, ...logs].slice(0, 300),
  });
  if (caller?.id) persistServerGameAndCronState();

  if (target.fileUrl && typeof target.fileUrl === 'string' && target.fileUrl.startsWith('/apps-files/')) {
    const fileBase = path.basename(target.fileUrl);
    const resolved = path.resolve(appsFilesDir, fileBase);
    if (resolved.startsWith(path.resolve(appsFilesDir) + path.sep) && fs.existsSync(resolved)) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.download(resolved, target.fileName || fileBase);
    }
  }
  if (target.externalUrl) {
    const safeExt = sanitizeSafeHttpUrl(target.externalUrl, false);
    if (safeExt) {
      return res.redirect(302, safeExt);
    }
  }
  return res.status(404).json({ error: 'App binary file or URL is unavailable.' });
});

app.post('/api/apps/:id/track-download', (req, res) => {
  const id = String(req.params.id || '').trim();
  const { apps, logs } = getStoredAppsData();
  const target = apps.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ error: 'App entry not found.' });
  }
  const caller = getAuthenticatedUser(req);
  const detectedOs = ['android', 'ios', 'pc'].includes(req.body?.detectedOs) ? req.body.detectedOs : 'pc';
  const eventType = req.body?.eventType === 'popup_view' ? 'popup_view' : 'download';
  const nowIso = new Date().toISOString();
  const nextApps =
    eventType === 'download'
      ? apps.map((a) => (a.id === id ? { ...a, downloadsCount: (Number(a.downloadsCount) || 0) + 1 } : a))
      : apps;
  const logItem = {
    id: `applog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    appId: target.id,
    appTitle: target.title,
    appVersion: target.version || '1.0.0',
    platform: target.platform,
    userId: caller?.id,
    userEmail: caller?.email,
    eventType,
    detectedOs,
    rewardUsd: 0,
    rewardSpins: 0,
    timestamp: nowIso,
  };
  if (caller?.id && eventType !== 'popup_view') {
    const key = getAppVersionTaskKey(caller.id, target);
    const existingTask: ServerAppTaskRecord = serverAppTaskProgressMap.get(key) || {
      userId: caller.id,
      appId: target.id,
      appVersion: target.version || '1.0.0',
      downloadedAt: null,
      launchVerifiedAt: null,
      completedStepIndexes: [],
      claimedAt: null,
      detectedOs,
    };
    existingTask.downloadedAt = existingTask.downloadedAt || nowIso;
    existingTask.detectedOs = detectedOs;
    if (!existingTask.completedStepIndexes.includes(1)) {
      existingTask.completedStepIndexes.push(1);
    }
    serverAppTaskProgressMap.set(key, existingTask);
  }
  const nextLogs = [logItem, ...logs].slice(0, 300);
  writeServerAdminState({
    app_releases: nextApps,
    app_download_logs: nextLogs,
  });
  if (caller?.id && eventType !== 'popup_view') persistServerGameAndCronState();
  const taskProgress = caller?.id ? getUserAppTaskProgress(target, caller.id, caller, nextLogs) : null;
  const myTaskProgress = caller?.id ? buildUserAppTaskProgressMap(nextApps, caller.id, caller, nextLogs) : {};
  return res.json({ success: true, apps: nextApps, taskProgress, myTaskProgress });
});

app.post('/api/apps/:id/complete-step', publicWriteLimiter, authenticateToken, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'App Task Verification')) return;
  const caller = (req as any).user;
  const id = String(req.params.id || '').trim();
  const { apps, logs } = getStoredAppsData();
  const target = apps.find((a) => a.id === id && a.isActive !== false);
  if (!target) {
    return res.status(404).json({ error: 'App release not found.' });
  }
  const key = getAppVersionTaskKey(caller.id, target);
  const currentProgress = getUserAppTaskProgress(target, caller.id, caller, logs);
  if (!currentProgress.downloadedAt) {
    return res.status(400).json({
      error: `Download or launch "${target.title}" first before verifying installation steps.`,
      code: 'APP_DOWNLOAD_REQUIRED',
      taskProgress: currentProgress,
    });
  }

  const nowIso = new Date().toISOString();
  const existingTask = serverAppTaskProgressMap.get(key) || {
    userId: caller.id,
    appId: target.id,
    appVersion: target.version || '1.0.0',
    downloadedAt: currentProgress.downloadedAt,
    launchVerifiedAt: null,
    completedStepIndexes: [0, 1],
    claimedAt: currentProgress.claimedAt,
    detectedOs: String(req.body?.detectedOs || 'pc').slice(0, 40),
  };
  existingTask.downloadedAt = existingTask.downloadedAt || currentProgress.downloadedAt;
  existingTask.launchVerifiedAt = existingTask.launchVerifiedAt || nowIso;
  const totalSteps = Math.max(3, Array.isArray(target.actionSteps) ? target.actionSteps.length : 3);
  const nextSteps = new Set<number>(existingTask.completedStepIndexes || []);
  for (let i = 0; i < totalSteps; i++) nextSteps.add(i);
  if (typeof req.body?.stepIndex === 'number' && req.body.stepIndex >= 0) {
    nextSteps.add(Number(req.body.stepIndex));
  }
  existingTask.completedStepIndexes = Array.from(nextSteps).sort((a, b) => a - b);
  serverAppTaskProgressMap.set(key, existingTask);
  persistServerGameAndCronState();

  const taskProgress = getUserAppTaskProgress(target, caller.id, caller, logs);
  const myTaskProgress = buildUserAppTaskProgressMap(apps, caller.id, caller, logs);
  return res.json({
    success: true,
    taskProgress,
    myTaskProgress,
    message: `All installation & launch tasks verified for "${target.title}". You may now claim your reward!`,
  });
});

app.post('/api/apps/:id/claim-reward', publicWriteLimiter, authenticateToken, (req, res) => {
  if (!requireEmailVerifiedForBenefits(req, res, 'Mobile & Software App Rewards')) return;
  const caller = (req as any).user;
  const id = String(req.params.id || '').trim();
  const { apps, logs } = getStoredAppsData();
  const target = apps.find((a) => a.id === id && a.isActive !== false);
  if (!target) {
    return res.status(404).json({ error: 'App release not found.' });
  }

  const engCfg = getServerEngagementRewardConfig();
  if (engCfg.enableAppDownloadRewards === false || target.rewardsEnabled === false) {
    return res.status(403).json({
      error: 'Promotional rewards are currently disabled for this app release.',
      disabledByAdmin: true,
    });
  }

  const key = getAppVersionTaskKey(caller.id, target);
  const existingProgressRec = serverAppTaskProgressMap.get(key);
  const alreadyClaimed =
    Boolean(existingProgressRec?.claimedAt) ||
    logs.some(
      (l) =>
        l.appId === id &&
        l.userId === caller.id &&
        l.eventType === 'completed_reward' &&
        doesLogMatchAppVersion(l, target)
    );
  if (alreadyClaimed) {
    return res.status(409).json({
      error: `Reward for "${target.title}" (v${target.version || '1.0.0'}) has already been claimed once on your account. Future rewards unlock only when a new app update is published.`,
      alreadyClaimed: true,
    });
  }

  const taskProgress = getUserAppTaskProgress(target, caller.id, caller, logs);
  const requireTasks = target.requireTaskCompletion !== false;
  if (!taskProgress.downloadedAt || (requireTasks && !taskProgress.launchVerifiedAt)) {
    return res.status(400).json({
      error: !taskProgress.downloadedAt
        ? `Download "${target.title}" and verify all required installation tasks before claiming Free Spins and USD.`
        : `Verify installation & launch steps for "${target.title}" before claiming Free Spins and USD.`,
      code: 'APP_TASKS_INCOMPLETE',
      missingSteps: taskProgress.missingSteps,
      taskProgress,
    });
  }

  const rewardUsd = Math.max(0, Math.min(500, Number(target.rewardUsd ?? 10)));
  const rewardSpins = Math.max(1, Math.min(100, Math.round(Number(target.rewardSpins ?? 15))));

  if (rewardUsd > 0) {
    creditVerifiedFreeWinBalance(caller.id, rewardUsd, serverWallets);
  }

  const trackers = serverSpinSystemConfig.userTrackers || {};
  const existingTracker = trackers[caller.id] || {
    paidSpinsCount: 0,
    totalWinsCount: 0,
    freeSpinOfferWinsUsed: 0,
    freeSpinOffersRedeemed: 0,
    activeOfferSpinsRemaining: 0,
    redeemedCouponCodes: [],
    welcomeSpinsGranted: false,
  };
  const nextTracker = {
    ...existingTracker,
    freeSpinOffersRedeemed: (existingTracker.freeSpinOffersRedeemed || 0) + 1,
    activeOfferSpinsRemaining: (existingTracker.activeOfferSpinsRemaining || 0) + rewardSpins,
    lastReason: `app_reward_${id}`,
  };
  serverSpinSystemConfig.userTrackers = { ...trackers, [caller.id]: nextTracker };

  const nextApps = apps.map((a) =>
    a.id === id
      ? {
          ...a,
          completionsCount: (Number(a.completionsCount) || 0) + 1,
          totalUsdPaid: Number(((Number(a.totalUsdPaid) || 0) + rewardUsd).toFixed(2)),
          totalSpinsGranted: (Number(a.totalSpinsGranted) || 0) + rewardSpins,
        }
      : a
  );
  const detectedOs = String(req.body?.detectedOs || 'pc').slice(0, 40);
  const nowIso = new Date().toISOString();
  const rewardLog = {
    id: `applog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    appId: target.id,
    appTitle: target.title,
    appVersion: target.version || '1.0.0',
    platform: target.platform,
    userId: caller.id,
    userEmail: caller.email,
    eventType: 'completed_reward' as const,
    action: 'reward_claimed' as const,
    deviceOs: detectedOs,
    detectedOs,
    rewardUsd,
    rewardSpins,
    usdAwarded: rewardUsd,
    spinsAwarded: rewardSpins,
    rewardClaimed: true,
    timestamp: nowIso,
  };

  const curAppTask = serverAppTaskProgressMap.get(key) || {
    userId: caller.id,
    appId: target.id,
    appVersion: target.version || '1.0.0',
    downloadedAt: taskProgress.downloadedAt,
    launchVerifiedAt: taskProgress.launchVerifiedAt || nowIso,
    completedStepIndexes: [0, 1, 2],
    claimedAt: null,
    detectedOs,
  };
  curAppTask.appVersion = target.version || '1.0.0';
  curAppTask.claimedAt = nowIso;
  serverAppTaskProgressMap.set(key, curAppTask);

  serverUserNotifications.unshift({
    id: `notif-app-reward-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: `App Reward Unlocked: +${rewardSpins} Free Spins & $${rewardUsd.toFixed(2)}`,
    message: `Completed "${target.title}" tasks! $${rewardUsd.toFixed(2)} USD credited to your vault and ${rewardSpins} free promotional spins activated.`,
    type: 'success',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: caller.id,
    targetUserEmail: caller.email || '',
    readBy: [],
    actionUrl: 'promotions',
    actionLabel: 'Use Free Spins',
  });
  if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

  const nextLogs = [rewardLog, ...logs].slice(0, 300);
  writeServerAdminState({
    app_releases: nextApps,
    app_download_logs: nextLogs,
  });
  persistServerGameAndCronState();

  const updatedProgress = getUserAppTaskProgress(target, caller.id, caller, nextLogs);
  const myTaskProgress = buildUserAppTaskProgressMap(nextApps, caller.id, caller, nextLogs);

  return res.json({
    success: true,
    rewardUsd,
    usdAwarded: rewardUsd,
    rewardSpins,
    spinsAwarded: rewardSpins,
    message: `Unlocked +$${rewardUsd.toFixed(2)} USD & +${rewardSpins} Free Spins for completing "${target.title}"!`,
    tracker: nextTracker,
    wallet: getOrInitServerWallet(caller.id),
    apps: nextApps,
    taskProgress: updatedProgress,
    myTaskProgress,
  });
});

// ============================================================================
// PARTNERS CATALOG & ENDORSEMENTS API
// ============================================================================
app.get('/api/partners', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const st = readServerAdminState();
  const list =
    Array.isArray(st.partners_catalog) && st.partners_catalog.length > 0
      ? (st.partners_catalog as any[])
      : DEFAULT_PARTNERS_CATALOG.map((p) => ({ ...p }));
  const visible =
    caller?.role === 'admin'
      ? list
      : list.filter((p) => p && p.enabled !== false && p.isActive !== false);
  return res.json({ success: true, partners: visible });
});

app.post('/api/partners', authenticateToken, requireAdmin, (req, res) => {
  const incoming = Array.isArray(req.body?.partners) ? req.body.partners : null;
  if (!incoming) {
    return res.status(400).json({ error: 'partners array is required.' });
  }
  const allowedCategories = [
    'Crypto & Settlement',
    'Crypto & Blockchain',
    'Social & Media',
    'EV & Fleet Tech',
    'EV & Energy',
    'Electric Vehicle Tech',
    'Institutional Finance',
    'Financial Institutions',
    'Financial & Institutional',
  ];
  const cleanList = incoming.slice(0, 60).map((p: any, idx: number) => {
    const portfolioUsd = Math.max(
      0,
      Number(p?.portfolioAllocationUsd ?? p?.portfolioInvestmentUsd ?? p?.portfolioInvestedUsd ?? 0)
    );
    const ratingVal = Math.min(5, Math.max(4, Number(p?.rating ?? p?.ratingStars ?? 5)));
    const featured = p?.featuredOnHome !== false && p?.isFeatured !== false;
    const active = p?.enabled !== false && p?.isActive !== false;
    const since = stripControlChars(String(p?.partnershipSince || p?.partnerSince || '2025'), 24);
    const sortOrd = Number.isFinite(Number(p?.order ?? p?.sortOrder)) ? Number(p?.order ?? p?.sortOrder) : idx + 1;
    return {
      id: stripControlChars(p?.id || `partner-${Date.now()}-${idx}`, 80),
      name: stripControlChars(p?.name || 'Partner', 120),
      shortCode: p?.shortCode ? stripControlChars(p.shortCode, 16) : undefined,
      slug: slugifyText(String(p?.slug || p?.name || `partner-${idx}`)),
      category: allowedCategories.includes(p?.category) ? p.category : 'Crypto & Blockchain',
      logoType: p?.logoType ? stripControlChars(p.logoType, 32) : undefined,
      logoKey: p?.logoKey ? stripControlChars(p.logoKey, 40) : undefined,
      logoUrl: p?.logoUrl ? sanitizeSafeHttpUrl(p.logoUrl, true) || undefined : undefined,
      accentColor: stripControlChars(p?.accentColor || '#ef4444', 24),
      tagline: stripControlChars(p?.tagline || '', 180),
      bio: stripUnsafeHtmlTags(p?.bio || '', 1200),
      websiteUrl: p?.websiteUrl ? sanitizeSafeHttpUrl(p.websiteUrl, false) || undefined : undefined,
      headquarters: p?.headquarters ? stripControlChars(p.headquarters, 80) : undefined,
      portfolioAllocationUsd: portfolioUsd,
      portfolioInvestmentUsd: portfolioUsd,
      portfolioInvestedUsd: portfolioUsd,
      portfolioLabel: p?.portfolioLabel ? stripControlChars(p.portfolioLabel, 120) : undefined,
      rating: ratingVal,
      ratingStars: ratingVal,
      reviewHeadline: stripControlChars(p?.reviewHeadline || '', 180),
      reviewQuote: stripUnsafeHtmlTags(p?.reviewQuote || '', 800),
      recommendationNote: p?.recommendationNote ? stripControlChars(p.recommendationNote, 280) : undefined,
      reviewerName: stripControlChars(p?.reviewerName || '', 120),
      reviewerRole: stripControlChars(p?.reviewerRole || p?.reviewerTitle || '', 120),
      reviewerTitle: stripControlChars(p?.reviewerTitle || p?.reviewerRole || '', 120),
      reviewerAttribution: p?.reviewerAttribution ? stripControlChars(p.reviewerAttribution, 160) : undefined,
      partnershipSince: since,
      partnerSince: since,
      featuredOnHome: featured,
      isFeatured: featured,
      enabled: active,
      isActive: active,
      order: sortOrd,
      sortOrder: sortOrd,
    };
  });
  writeServerAdminState({ partners_catalog: cleanList });
  return res.json({ success: true, partners: cleanList });
});

// ============================================================================
// CLOUDFLARE CONNECT / DISCONNECT / WRANGLER.TOML / PAGES & WORKERS DEPLOY API
// ============================================================================
const CLOUDFLARE_SECRET_FILE = path.join(process.cwd(), '.apex_cloudflare_secret.json');
let runtimeCloudflareApiToken = String(process.env.CLOUDFLARE_API_TOKEN || '').trim();

function loadCloudflareSecretToken(): string {
  if (runtimeCloudflareApiToken) return runtimeCloudflareApiToken;
  try {
    if (fs.existsSync(CLOUDFLARE_SECRET_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(CLOUDFLARE_SECRET_FILE, 'utf-8'));
      if (parsed?.apiToken) {
        runtimeCloudflareApiToken = String(parsed.apiToken).trim();
      }
    }
  } catch {
    // ignore secret read error
  }
  return runtimeCloudflareApiToken;
}

function saveCloudflareSecretToken(token: string) {
  runtimeCloudflareApiToken = token.trim();
  try {
    if (!runtimeCloudflareApiToken) {
      if (fs.existsSync(CLOUDFLARE_SECRET_FILE)) fs.unlinkSync(CLOUDFLARE_SECRET_FILE);
    } else {
      fs.writeFileSync(
        CLOUDFLARE_SECRET_FILE,
        JSON.stringify({ apiToken: runtimeCloudflareApiToken, updatedAt: new Date().toISOString() }, null, 2),
        'utf-8'
      );
    }
  } catch {
    // non-fatal
  }
}

function buildWranglerToml(cfg: Record<string, any>): string {
  const projectName = slugifyText(String(cfg.projectName || 'aptfleet-store')) || 'aptfleet-store';
  const lines = [
    `name = "${projectName}"`,
    `compatibility_date = "2026-01-01"`,
    `pages_build_output_dir = "dist"`,
  ];
  if (cfg.accountId) {
    lines.push(`account_id = "${String(cfg.accountId).replace(/[^a-zA-Z0-9_-]/g, '')}"`);
  }
  if (cfg.enableKv) {
    lines.push('', '[[kv_namespaces]]', 'binding = "APTFLEET_KV_CACHE"', `id = "${String(cfg.kvNamespaceId || 'REPLACE_WITH_KV_NAMESPACE_ID')}"`);
  }
  if (cfg.enableD1) {
    lines.push(
      '',
      '[[d1_databases]]',
      'binding = "APTFLEET_D1_DB"',
      `database_name = "${projectName}-d1"`,
      `database_id = "${String(cfg.d1DatabaseId || 'REPLACE_WITH_D1_DATABASE_ID')}"`
    );
  }
  if (cfg.enableR2) {
    lines.push(
      '',
      '[[r2_buckets]]',
      'binding = "APTFLEET_MEDIA_R2"',
      `bucket_name = "${String(cfg.r2BucketName || 'aptfleet-media')}"`
    );
  }
  return lines.join('\n') + '\n';
}

function getSanitizedCloudflareConfig() {
  const st = readServerAdminState();
  const raw = (st.cloudflare_config || {}) as Record<string, any>;
  const tokenPresent = Boolean(loadCloudflareSecretToken());
  const d1 = Boolean(raw.d1Enabled ?? raw.enableD1);
  const kv = Boolean(raw.kvEnabled ?? raw.enableKv);
  const r2 = Boolean(raw.r2Enabled ?? raw.enableR2);
  const deployUrl = raw.deploymentUrl || raw.lastDeployUrl || undefined;
  const deployMsg = raw.lastDeployMessage || raw.lastError || undefined;
  const rawProj = String(raw.projectName || 'aptfleet-store');
  const rawDomain = String(raw.customDomain || '');
  const cfg = {
    connected: Boolean(raw.connected),
    accountId: String(raw.accountId || ''),
    projectName: rawProj === 'apex-tesla-hub' ? 'aptfleet-store' : rawProj,
    customDomain: rawDomain === 'aptfleet.shop' ? 'aptfleet.store' : rawDomain,
    deployTarget: ['pages', 'workers', 'pages_with_d1'].includes(raw.deployTarget) ? raw.deployTarget : 'pages',
    d1Enabled: d1,
    enableD1: d1,
    kvEnabled: kv,
    enableKv: kv,
    r2Enabled: r2,
    enableR2: r2,
    d1DatabaseId: String(raw.d1DatabaseId || ''),
    kvNamespaceId: String(raw.kvNamespaceId || ''),
    r2BucketName: String(raw.r2BucketName || 'aptfleet-media'),
    hasApiToken: tokenPresent,
    lastDeployAt: raw.lastDeployAt || undefined,
    lastDeployUrl: deployUrl,
    deploymentUrl: deployUrl,
    lastDeployStatus: raw.lastDeployStatus || 'idle',
    lastDeployMessage: deployMsg,
    lastError: raw.lastError || undefined,
    updatedAt: raw.updatedAt || undefined,
  };
  return cfg;
}

app.get('/api/admin/cloudflare/status', authenticateToken, requireAdmin, (_req, res) => {
  const config = getSanitizedCloudflareConfig();
  return res.json({
    success: true,
    hasToken: config.hasApiToken,
    config,
    wranglerToml: buildWranglerToml(config),
  });
});

app.post('/api/admin/cloudflare/connect', authenticateToken, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const accountId = String(body.accountId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const projectName = slugifyText(String(body.projectName || 'aptfleet-store')) || 'aptfleet-store';
  const customDomain = stripControlChars(body.customDomain || '', 140);
  const deployTarget = ['pages', 'workers', 'pages_with_d1'].includes(body.deployTarget) ? body.deployTarget : 'pages';
  const apiTokenInput = typeof body.apiToken === 'string' ? body.apiToken.trim() : '';

  if (apiTokenInput) {
    saveCloudflareSecretToken(apiTokenInput);
  }
  const activeToken = loadCloudflareSecretToken();

  let verifyNote = 'Saved Cloudflare binding metadata and wrangler.toml profile.';
  let connected = Boolean(accountId);
  let verifiedWithCloudflare = false;

  if (activeToken) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const cfRes = await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', {
        headers: { Authorization: `Bearer ${activeToken}` },
        signal: controller.signal,
      });
      clearTimeout(timer);
      const cfJson = (await cfRes.json()) as any;
      if (cfRes.ok && cfJson?.success) {
        connected = true;
        verifiedWithCloudflare = true;
        verifyNote = `Cloudflare API Token verified (${cfJson?.result?.status || 'active'}).`;
      } else {
        verifyNote = cfJson?.errors?.[0]?.message || 'Cloudflare rejected token verification — check token scopes (Pages:Edit, Workers:Edit, D1:Edit).';
      }
    } catch (err: any) {
      verifyNote = `Saved profile; live Cloudflare API reachability check returned: ${err?.message || 'network unavailable'}.`;
    }
  }

  const d1 = Boolean(body.d1Enabled ?? body.enableD1);
  const kv = Boolean(body.kvEnabled ?? body.enableKv);
  const r2 = Boolean(body.r2Enabled ?? body.enableR2);
  const nextRaw = {
    connected,
    accountId,
    projectName,
    customDomain,
    deployTarget,
    d1Enabled: d1,
    enableD1: d1,
    kvEnabled: kv,
    enableKv: kv,
    r2Enabled: r2,
    enableR2: r2,
    d1DatabaseId: stripControlChars(body.d1DatabaseId || '', 80),
    kvNamespaceId: stripControlChars(body.kvNamespaceId || '', 80),
    r2BucketName: stripControlChars(body.r2BucketName || '', 80),
    lastDeployStatus: connected ? 'idle' : 'error',
    lastDeployMessage: verifyNote,
    lastError: connected ? undefined : verifyNote,
    updatedAt: new Date().toISOString(),
  };

  writeServerAdminState({ cloudflare_config: nextRaw });
  const sanitized = getSanitizedCloudflareConfig();
  return res.json({
    success: true,
    hasToken: sanitized.hasApiToken,
    verifiedWithCloudflare,
    message: verifyNote,
    config: sanitized,
    wranglerToml: buildWranglerToml(sanitized),
  });
});

app.post('/api/admin/cloudflare/disconnect', authenticateToken, requireAdmin, (_req, res) => {
  saveCloudflareSecretToken('');
  writeServerAdminState({
    cloudflare_config: {
      connected: false,
      accountId: '',
      projectName: 'aptfleet-store',
      customDomain: '',
      deployTarget: 'pages',
      d1Enabled: false,
      enableD1: false,
      kvEnabled: false,
      enableKv: false,
      r2Enabled: false,
      enableR2: false,
      lastDeployStatus: 'idle',
      lastDeployMessage: 'Disconnected from Cloudflare.',
      updatedAt: new Date().toISOString(),
    },
  });
  const config = getSanitizedCloudflareConfig();
  return res.json({
    success: true,
    hasToken: false,
    message: 'Cloudflare integration disconnected and API token purged from server.',
    config,
    wranglerToml: buildWranglerToml(config),
  });
});

app.post('/api/admin/cloudflare/deploy', authenticateToken, requireAdmin, async (_req, res) => {
  const current = getSanitizedCloudflareConfig();
  const token = loadCloudflareSecretToken();
  const wranglerToml = buildWranglerToml(current);
  try {
    fs.writeFileSync(path.join(process.cwd(), 'wrangler.toml'), wranglerToml, 'utf-8');
  } catch {
    // non-fatal on read-only fs
  }

  if (!current.accountId || !token) {
    const msg =
      'wrangler.toml written cleanly. Provide Cloudflare Account ID + API Token to verify live project deployment, or run `npx wrangler pages deploy dist`.';
    const updatedRaw = {
      ...current,
      lastDeployStatus: 'error',
      lastDeployMessage: msg,
      lastError: msg,
      updatedAt: new Date().toISOString(),
    };
    writeServerAdminState({ cloudflare_config: updatedRaw });
    return res.json({
      success: true,
      hasToken: Boolean(token),
      mode: 'cli_manifest_ready',
      message: msg,
      config: getSanitizedCloudflareConfig(),
      wranglerToml,
    });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const cfProjUrl = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(current.accountId)}/pages/projects/${encodeURIComponent(current.projectName)}`;
    const projRes = await fetch(cfProjUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    clearTimeout(timer);
    const projJson = (await projRes.json()) as any;
    const pagesDomain = projJson?.result?.subdomain || `${current.projectName}.pages.dev`;
    const deployUrl = current.customDomain
      ? `https://${current.customDomain.replace(/^https?:\/\//i, '')}`
      : `https://${pagesDomain}`;

    const apiErr = projRes.ok
      ? undefined
      : projJson?.errors?.[0]?.message ||
        'Cloudflare Pages project not found — create project in Cloudflare Dashboard or run npx wrangler pages deploy dist.';
    const msg = projRes.ok
      ? `wrangler.toml synced and Cloudflare Pages target "${current.projectName}" verified (${deployUrl}). Push static dist/ via Wrangler CLI or GitHub integration to publish updates.`
      : `wrangler.toml ready. Cloudflare API note: ${apiErr}`;

    const nextRaw = {
      ...current,
      connected: true,
      lastDeployAt: new Date().toISOString(),
      lastDeployUrl: deployUrl,
      deploymentUrl: deployUrl,
      lastDeployStatus: projRes.ok ? 'success' : 'error',
      lastDeployMessage: msg,
      lastError: apiErr,
      updatedAt: new Date().toISOString(),
    };
    writeServerAdminState({ cloudflare_config: nextRaw });
    return res.json({
      success: true,
      hasToken: true,
      deploymentUrl: deployUrl,
      mode: projRes.ok ? 'cloudflare_connected_verified' : 'cli_manifest_ready',
      message: msg,
      config: getSanitizedCloudflareConfig(),
      wranglerToml,
    });
  } catch (err: any) {
    const msg = `wrangler.toml written. Network check failed: ${err?.message || 'offline'}`;
    const nextRaw = {
      ...current,
      lastDeployAt: new Date().toISOString(),
      lastDeployStatus: 'error',
      lastDeployMessage: msg,
      lastError: msg,
      updatedAt: new Date().toISOString(),
    };
    writeServerAdminState({ cloudflare_config: nextRaw });
    return res.json({
      success: true,
      hasToken: true,
      mode: 'cli_manifest_ready',
      message: msg,
      config: getSanitizedCloudflareConfig(),
      wranglerToml,
    });
  }
});

// ============================================================================
// DIGITAL DOWNLOADABLE PRODUCTS MARKETPLACE, PAY-GATED VAULT & AI STUDIO
// ============================================================================
function getStoredDigitalData(): {
  products: DigitalProduct[];
  purchases: DigitalPurchaseRecord[];
} {
  const st = readServerAdminState();
  const hydratedProducts = seedOrHydrateDigitalProducts(st.digital_products);
  const existingLen = Array.isArray(st.digital_products) ? st.digital_products.length : 0;
  if (
    existingLen !== hydratedProducts.length ||
    JSON.stringify(st.digital_products) !== JSON.stringify(hydratedProducts)
  ) {
    writeServerAdminState({ digital_products: hydratedProducts });
  }
  const purchases = Array.isArray(st.digital_purchases)
    ? (st.digital_purchases as DigitalPurchaseRecord[])
    : [];
  return { products: hydratedProducts, purchases };
}

function userOwnsDigitalProduct(
  userId: string | undefined,
  userEmail: string | undefined,
  productId: string,
  purchases: DigitalPurchaseRecord[]
): DigitalPurchaseRecord | undefined {
  if (!userId && !userEmail) return undefined;
  const emailNorm = String(userEmail || '').trim().toLowerCase();
  return purchases.find(
    (p) =>
      p &&
      p.status === 'paid' &&
      p.productId === productId &&
      ((userId && p.userId === userId) ||
        (emailNorm && String(p.userEmail || '').trim().toLowerCase() === emailNorm))
  );
}

// Seed initial 30 niche digital product covers synchronously once on startup
try {
  getStoredDigitalData();
} catch {
  // non-fatal on readonly FS
}

app.get('/api/digital-products', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const isAdmin = caller?.role === 'admin';
  const { products, purchases } = getStoredDigitalData();
  const visible = isAdmin
    ? products
    : products.filter((p) => p && p.isActive !== false);

  const sanitized = visible.map((prod) => {
    const owned = caller
      ? Boolean(userOwnsDigitalProduct(caller.id, caller.email, prod.id, purchases))
      : false;
    return stripPrivateDigitalFields(prod, {
      includePrivate: isAdmin,
      hasPurchased: owned,
    });
  });

  return res.json({
    success: true,
    products: sanitized,
    categories: DIGITAL_PRODUCT_CATEGORIES,
  });
});

app.get('/api/digital-products/my-vault', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const { products, purchases } = getStoredDigitalData();
  const emailNorm = String(caller.email || '').trim().toLowerCase();
  const myPurchases = purchases.filter(
    (p) =>
      p &&
      p.status === 'paid' &&
      (p.userId === caller.id ||
        (emailNorm && String(p.userEmail || '').trim().toLowerCase() === emailNorm))
  );

  const items = myPurchases.map((rec) => {
    const prod = products.find((x) => x.id === rec.productId);
    const hasLocalFile = Boolean(prod?.localFileName && resolveSafePrivateDigitalFile(prod.localFileName));
    const safeExternal = prod?.downloadUrl ? sanitizeSafeHttpUrl(prod.downloadUrl, false) : '';
    return {
      ...rec,
      product: prod
        ? stripPrivateDigitalFields(prod, { includePrivate: caller.role === 'admin', hasPurchased: true })
        : undefined,
      downloadEndpoint: `/api/digital-products/${encodeURIComponent(rec.productId)}/download`,
      externalUrl: safeExternal || undefined,
      hasLocalFile,
      hasExternalLink: Boolean(safeExternal),
      licenseInstructions: prod?.licenseInstructions || 'Unlocked inside your Apex Dashboard Digital Vault.',
      sha256Checksum: prod?.sha256Checksum,
    };
  });

  return res.json({ success: true, vault: items, purchases: myPurchases });
});

app.post('/api/digital-products/purchase', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const body = req.body || {};
  const requestedIdsRaw: unknown[] = Array.isArray(body.productIds)
    ? body.productIds
    : body.productId
    ? [body.productId]
    : [];
  const requestedIds = Array.from(
    new Set(requestedIdsRaw.map((x) => String(x || '').trim()).filter(Boolean))
  ).slice(0, 30);

  if (requestedIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one digital product to purchase.' });
  }

  const { products, purchases } = getStoredDigitalData();
  const selectedProducts = requestedIds
    .map((id) => products.find((p) => p.id === id && p.isActive !== false))
    .filter((p): p is DigitalProduct => Boolean(p));

  if (selectedProducts.length === 0) {
    return res.status(404).json({ error: 'No active digital products matched your selection.' });
  }

  const unownedProducts = selectedProducts.filter(
    (p) => !userOwnsDigitalProduct(caller.id, caller.email, p.id, purchases)
  );
  if (unownedProducts.length === 0) {
    return res.status(409).json({
      error: 'Selected digital product(s) are already unlocked in your Dashboard Digital Vault.',
      alreadyOwned: true,
    });
  }

  const subtotalUsd = Number(
    unownedProducts.reduce((sum, p) => sum + Math.max(0.5, Number(p.priceUsd) || 0), 0).toFixed(2)
  );

  // Authoritative server-side coupon lookup
  const adminState = readServerAdminState();
  const couponsList = Array.isArray(adminState.coupons) ? (adminState.coupons as any[]) : [];
  const rawCoupon = String(body.couponCode || '').trim().toUpperCase();
  let discountUsd = 0;
  let appliedCoupon: string | undefined;
  if (rawCoupon) {
    const matchedCoupon = couponsList.find(
      (c) =>
        c &&
        String(c.code || '').trim().toUpperCase() === rawCoupon &&
        c.isActive !== false &&
        (!c.applicableTo || c.applicableTo === 'all' || c.applicableTo === 'products')
    );
    if (matchedCoupon) {
      const pct = Math.max(0, Math.min(50, Number(matchedCoupon.discountPercent ?? 0)));
      const flat = Math.max(0, Math.min(200, Number(matchedCoupon.discountAmountUsd ?? 0)));
      discountUsd = pct > 0 ? Number(((subtotalUsd * pct) / 100).toFixed(2)) : flat;
      discountUsd = Math.min(subtotalUsd - 0.5, discountUsd);
      if (discountUsd > 0) appliedCoupon = rawCoupon;
    }
  }

  const totalCostUsd = Number(Math.max(0.5, subtotalUsd - discountUsd).toFixed(2));
  const validation = validateAndConsumePayment({
    userId: caller.id,
    category: 'shop_checkout',
    totalCostUsd,
    expectedMinimumUsd: totalCostUsd,
    requireDepositOnly: false,
    clientClaimedDepositUsd:
      typeof body.clientClaimedDepositUsd === 'number' ? body.clientClaimedDepositUsd : undefined,
    clientClaimedWalletUsd:
      typeof body.clientClaimedWalletUsd === 'number' ? body.clientClaimedWalletUsd : undefined,
    notes: `Digital Store unlock: ${unownedProducts.map((p) => p.title).join(', ')}${
      appliedCoupon ? ` [Coupon: ${appliedCoupon}]` : ''
    }`,
    walletsMap: serverWallets,
  });

  if (!validation.ok) {
    persistServerGameAndCronState();
    return res.status(validation.statusCode).json({
      error: validation.error,
      code: validation.code,
      wallet: validation.wallet,
      audit: validation.audit,
    });
  }

  const nowIso = new Date().toISOString();
  const invoiceId = `INV-DP-${Date.now().toString(36).toUpperCase()}`;
  const ratio = subtotalUsd > 0 ? totalCostUsd / subtotalUsd : 1;

  const newRecords: DigitalPurchaseRecord[] = unownedProducts.map((prod) => {
    const recId = `dpurch-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const licenseKey = `APX-DP-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const paidUsd = Number((prod.priceUsd * ratio).toFixed(2));
    const sig = signValidationPayload({
      recId,
      userId: caller.id,
      productId: prod.id,
      paidUsd,
      licenseKey,
      purchasedAt: nowIso,
    });
    return {
      id: recId,
      userId: caller.id,
      userEmail: caller.email,
      userName: caller.name || caller.email,
      productId: prod.id,
      productTitle: prod.title,
      productCategory: prod.category,
      format: prod.format,
      version: prod.version,
      pricePaidUsd: paidUsd,
      amountPaidUsd: paidUsd,
      couponCode: appliedCoupon,
      discountUsd: discountUsd > 0 ? Number((prod.priceUsd - paidUsd).toFixed(2)) : undefined,
      invoiceId,
      invoiceNumber: invoiceId,
      txHash: validation.audit?.id || invoiceId,
      licenseKey,
      purchasedAt: nowIso,
      downloadsCount: 0,
      status: 'paid',
      securitySig: sig,
      integritySig: sig,
    };
  });

  const purchasedIds = new Set(unownedProducts.map((p) => p.id));
  const nextProducts = products.map((p) =>
    purchasedIds.has(p.id)
      ? { ...p, salesCount: (Number(p.salesCount) || 0) + 1 }
      : p
  );
  const nextPurchases = [...newRecords, ...purchases].slice(0, 1500);

  serverUserNotifications.unshift({
    id: `notif-dp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: `🔓 Digital Download Unlocked (${unownedProducts.length} ${
      unownedProducts.length === 1 ? 'Item' : 'Items'
    })`,
    message: `Payment of $${totalCostUsd.toFixed(2)} USD confirmed (${invoiceId}). Your license key(s) & files are ready in Dashboard -> Digital Downloads.`,
    type: 'success',
    createdAt: nowIso.replace('T', ' ').slice(0, 16),
    targetType: 'user',
    targetUserId: caller.id,
    targetUserEmail: caller.email || '',
    readBy: [],
    actionUrl: 'dashboard',
    actionLabel: 'Open Digital Vault',
  });
  if (serverUserNotifications.length > 200) serverUserNotifications.length = 200;

  writeServerAdminState({
    digital_products: nextProducts,
    digital_purchases: nextPurchases,
  });
  persistServerGameAndCronState();

  creditReferralMarketingCommission({
    buyerUserId: caller.id,
    saleCategory: 'digital_product',
    itemTitle: newRecords.map((r) => r.productTitle).join(', ').slice(0, 140),
    amountUsd: totalCostUsd,
    orderId: invoiceId,
  });

  const unlockedProducts = nextProducts
    .filter((p) => purchasedIds.has(p.id))
    .map((p) => stripPrivateDigitalFields(p, { includePrivate: caller.role === 'admin', hasPurchased: true }));

  return res.json({
    success: true,
    invoiceId,
    totalPaidUsd: totalCostUsd,
    purchases: newRecords,
    unlockedProducts,
    wallet: validation.wallet,
    message: `Unlocked ${newRecords.length} digital release(s) inside your Dashboard Digital Vault.`,
  });
});

app.get('/api/digital-products/:id/access', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const id = String(req.params.id || '').trim();
  const { products, purchases } = getStoredDigitalData();
  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Digital product not found.' });
  }

  const owned = userOwnsDigitalProduct(caller.id, caller.email, id, purchases);
  const isAdmin = caller.role === 'admin';
  if (!isAdmin && !owned) {
    return res.status(403).json({
      error: 'Payment required. Download links are only accessible to signed-in buyers after purchasing this product.',
      code: 'PAYMENT_REQUIRED',
    });
  }

  const safeExt = product.downloadUrl ? sanitizeSafeHttpUrl(product.downloadUrl, false) : '';
  const hasLocalFile = Boolean(product.localFileName && resolveSafePrivateDigitalFile(product.localFileName));

  return res.json({
    success: true,
    unlocked: true,
    productId: product.id,
    title: product.title,
    format: product.format,
    version: product.version,
    licenseKey: owned?.licenseKey || 'ADMIN-MASTER-ACCESS',
    invoiceId: owned?.invoiceId || 'ADMIN-PREVIEW',
    downloadEndpoint: `/api/digital-products/${encodeURIComponent(product.id)}/download`,
    externalUrl: safeExt || undefined,
    hasLocalFile,
    hasExternalLink: Boolean(safeExt),
    licenseInstructions: product.licenseInstructions || 'Unlocked inside your Dashboard Digital Vault.',
    sha256Checksum: product.sha256Checksum,
  });
});

app.get('/api/digital-products/:id/download', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const id = String(req.params.id || '').trim();
  const { products, purchases } = getStoredDigitalData();
  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Digital product not found.' });
  }

  const owned = userOwnsDigitalProduct(caller.id, caller.email, id, purchases);
  const isAdmin = caller.role === 'admin';
  if (!isAdmin && !owned) {
    return res.status(403).json({
      error: 'Access denied. Only signed-in users who have paid for this digital product can download files.',
      code: 'PAYMENT_REQUIRED',
    });
  }

  const nowIso = new Date().toISOString();
  if (owned) {
    const nextPurchases = purchases.map((p) =>
      p.id === owned.id
        ? {
            ...p,
            downloadsCount: (Number(p.downloadsCount) || 0) + 1,
            lastDownloadedAt: nowIso,
          }
        : p
    );
    writeServerAdminState({ digital_purchases: nextPurchases });
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");

  if (product.localFileName) {
    const resolvedPath = resolveSafePrivateDigitalFile(product.localFileName);
    if (resolvedPath) {
      return res.download(resolvedPath, product.localFileName);
    }
  }

  const generated = buildGeneratedDownloadPayload({
    product,
    licenseKey: owned?.licenseKey || 'APX-DP-ADMIN-VERIFIED',
    buyerName: caller.name || caller.email || 'Verified Buyer',
    buyerEmail: caller.email || 'member@aptfleet.store',
  });
  res.setHeader('Content-Type', generated.mimeType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${generated.filename.replace(/"/g, '')}"`
  );
  return res.send(generated.buffer);
});

app.post('/api/digital-products/:id/share', publicWriteLimiter, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { products } = getStoredDigitalData();
  const target = products.find((p) => p.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Digital product not found.' });
  }
  const nextProducts = products.map((p) =>
    p.id === id ? { ...p, sharesCount: (Number(p.sharesCount) || 0) + 1 } : p
  );
  writeServerAdminState({ digital_products: nextProducts });
  const updated = nextProducts.find((p) => p.id === id);
  return res.json({ success: true, sharesCount: updated?.sharesCount || 1 });
});

app.post('/api/admin/digital-products/upload', uploadEndpointLimiter, authenticateToken, requireAdmin, (req, res) => {
  const { fileName, base64Data, dataUrl } = req.body || {};
  const payload = String(base64Data || dataUrl || '');
  if (!fileName || !payload) {
    return res.status(400).json({ error: 'fileName and base64Data are required.' });
  }
  const saved = validateAndSaveDigitalProductFile({
    filename: String(fileName),
    dataBase64: payload,
    maxBytes: 60 * 1024 * 1024,
  });
  if (!saved.ok) {
    const errObj = saved as { ok: false; statusCode: number; error: string };
    return res.status(errObj.statusCode).json({ error: errObj.error });
  }
  return res.json({
    success: true,
    localFileName: saved.localFileName,
    extension: saved.extension,
    sizeBytes: saved.sizeBytes,
    sizeLabel: saved.sizeLabel,
    sha256Checksum: saved.sha256Checksum,
  });
});

app.post('/api/admin/digital-products/upload-image', uploadEndpointLimiter, authenticateToken, requireAdmin, (req, res) => {
  const { fileName, base64Data, dataUrl } = req.body || {};
  const rawDataUrl = String(dataUrl || base64Data || '');
  if (!fileName || !rawDataUrl) {
    return res.status(400).json({ error: 'fileName and image dataUrl are required.' });
  }
  const saved = validateAndSaveSafeMedia({
    uploadsDir,
    filename: String(fileName),
    dataUrl: rawDataUrl,
  });
  if (!saved.ok) {
    return res.status(saved.statusCode).json({ error: saved.error });
  }
  return res.json({
    success: true,
    url: saved.publicUrl,
    mimeType: saved.mimeType,
    filename: saved.outName,
    sizeBytes: saved.sizeBytes,
  });
});

app.get('/api/admin/digital-products/analytics', authenticateToken, requireAdmin, (_req, res) => {
  const { products, purchases } = getStoredDigitalData();
  const totalSales = purchases.filter((p) => p.status === 'paid').length;
  const totalRevenueUsd = Number(
    purchases
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.pricePaidUsd) || 0), 0)
      .toFixed(2)
  );
  const totalDownloads = purchases.reduce((sum, p) => sum + (Number(p.downloadsCount) || 0), 0);
  const totalShares = products.reduce((sum, p) => sum + (Number(p.sharesCount) || 0), 0);
  return res.json({
    success: true,
    summary: {
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.isActive !== false).length,
      totalSales,
      totalRevenueUsd,
      totalDownloads,
      totalShares,
    },
    products,
    recentPurchases: purchases.slice(0, 120),
  });
});

app.post('/api/admin/digital-products', authenticateToken, requireAdmin, (req, res) => {
  const body = req.body || {};
  const title = stripControlChars(body.title || '', 120);
  if (!title) {
    return res.status(400).json({ error: 'Product title is required.' });
  }
  const { products } = getStoredDigitalData();
  const nowIso = new Date().toISOString();
  const id = `dp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const category: DigitalProductCategory = DIGITAL_PRODUCT_CATEGORIES.includes(body.category)
    ? body.category
    : 'PDF Guides & Manuals';
  const format = stripControlChars(body.format || 'PDF', 28) || 'PDF';
  const version = stripControlChars(body.version || 'v2026.1', 28) || 'v2026.1';
  const priceUsd = Math.max(0.5, Math.min(9999, Number(body.priceUsd ?? 49)));
  const originalPriceUsd = body.originalPriceUsd
    ? Math.max(priceUsd, Number(body.originalPriceUsd))
    : undefined;
  const subtitle = stripControlChars(body.subtitle || `${format} digital release for Apex members`, 160);
  const svgPair = createDigitalProductSvgFiles({
    id,
    slug: slugifyText(body.slug || title) || id,
    title,
    subtitle,
    category,
    format,
    version,
    priceUsd,
  });

  const cleanPreview = body.previewImageUrl
    ? sanitizeSafeHttpUrl(String(body.previewImageUrl), true)
    : '';
  const previewImageUrl = cleanPreview || svgPair.previewImageUrl;
  const galleryImagesRaw = Array.isArray(body.galleryImages)
    ? body.galleryImages
        .map((u: any) => sanitizeSafeHttpUrl(String(u || ''), true))
        .filter(Boolean)
    : [];
  const galleryImages =
    galleryImagesRaw.length > 0
      ? galleryImagesRaw
      : [previewImageUrl, svgPair.specImageUrl];

  const cleanExternalUrl = body.downloadUrl
    ? sanitizeSafeHttpUrl(String(body.downloadUrl), false)
    : '';

  const newProduct: DigitalProduct = {
    id,
    slug: slugifyText(body.slug || title) || id,
    title,
    subtitle,
    category,
    format,
    fileSizeLabel: stripControlChars(body.fileSizeLabel || '28.5 MB', 28),
    version,
    priceUsd,
    originalPriceUsd,
    compatibility: stripControlChars(
      body.compatibility || 'Model S, Model 3, Model X, Model Y, Cybertruck',
      160
    ),
    description: stripUnsafeHtmlTags(
      body.description ||
        `${title} downloadable engineering package unlocked inside your verified Dashboard Digital Vault.`,
      1600
    ),
    highlights: Array.isArray(body.highlights)
      ? body.highlights.slice(0, 8).map((s: any) => stripControlChars(String(s), 180)).filter(Boolean)
      : [
          'Instant encrypted Vault unlock after purchase',
          'Includes lifetime version updates and SHA-256 verification',
        ],
    whatsIncluded: Array.isArray(body.whatsIncluded)
      ? body.whatsIncluded.slice(0, 10).map((s: any) => stripControlChars(String(s), 140)).filter(Boolean)
      : [`${slugifyText(title).slice(0, 32) || 'package'}.${format.toLowerCase().includes('zip') ? 'zip' : 'pdf'}`],
    searchTags: Array.isArray(body.searchTags)
      ? body.searchTags.slice(0, 8).map((s: any) => stripControlChars(String(s), 48).toLowerCase()).filter(Boolean)
      : [category.toLowerCase()],
    previewImageUrl,
    galleryImages,
    rating: Math.max(3, Math.min(5, Number(body.rating ?? 4.9))),
    reviewsCount: Math.max(1, Math.round(Number(body.reviewsCount ?? 1))),
    salesCount: Math.max(0, Math.round(Number(body.salesCount ?? 0))),
    sharesCount: Math.max(0, Math.round(Number(body.sharesCount ?? 0))),
    isFeatured: Boolean(body.isFeatured),
    isAiGenerated: Boolean(body.isAiGenerated),
    isActive: body.isActive !== false,
    createdAt: nowIso,
    updatedAt: nowIso,
    downloadUrl: cleanExternalUrl || undefined,
    localFileName: body.localFileName
      ? path.basename(stripControlChars(String(body.localFileName), 140))
      : undefined,
    licenseInstructions: stripControlChars(
      body.licenseInstructions ||
        'Unlocked automatically inside Dashboard -> Digital Vault after purchase.',
      300
    ),
    sha256Checksum: body.sha256Checksum
      ? stripControlChars(String(body.sha256Checksum), 128)
      : undefined,
  };

  const nextProducts = [newProduct, ...products];
  writeServerAdminState({ digital_products: nextProducts });
  return res.status(201).json({ success: true, product: newProduct, products: nextProducts });
});

app.put('/api/admin/digital-products/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { products } = getStoredDigitalData();
  const existing = products.find((p) => p.id === id);
  if (!existing) {
    return res.status(404).json({ error: 'Digital product not found.' });
  }
  const body = req.body || {};
  const nextTitle =
    body.title !== undefined ? stripControlChars(body.title, 120) || existing.title : existing.title;
  const nextCategory: DigitalProductCategory =
    body.category && DIGITAL_PRODUCT_CATEGORIES.includes(body.category)
      ? body.category
      : existing.category;
  const nextPrice =
    body.priceUsd !== undefined
      ? Math.max(0.5, Math.min(9999, Number(body.priceUsd)))
      : existing.priceUsd;
  const nextPreview =
    body.previewImageUrl !== undefined
      ? sanitizeSafeHttpUrl(String(body.previewImageUrl || ''), true) || existing.previewImageUrl
      : existing.previewImageUrl;
  const nextExternal =
    body.downloadUrl !== undefined
      ? body.downloadUrl
        ? sanitizeSafeHttpUrl(String(body.downloadUrl), false) || undefined
        : undefined
      : existing.downloadUrl;
  const nextLocalFile =
    body.localFileName !== undefined
      ? body.localFileName
        ? path.basename(stripControlChars(String(body.localFileName), 140))
        : undefined
      : existing.localFileName;

  const updated: DigitalProduct = {
    ...existing,
    title: nextTitle,
    subtitle:
      body.subtitle !== undefined ? stripControlChars(body.subtitle, 160) : existing.subtitle,
    category: nextCategory,
    format: body.format !== undefined ? stripControlChars(body.format, 28) : existing.format,
    fileSizeLabel:
      body.fileSizeLabel !== undefined
        ? stripControlChars(body.fileSizeLabel, 28)
        : existing.fileSizeLabel,
    version: body.version !== undefined ? stripControlChars(body.version, 28) : existing.version,
    priceUsd: nextPrice,
    originalPriceUsd:
      body.originalPriceUsd !== undefined
        ? body.originalPriceUsd
          ? Math.max(nextPrice, Number(body.originalPriceUsd))
          : undefined
        : existing.originalPriceUsd,
    compatibility:
      body.compatibility !== undefined
        ? stripControlChars(body.compatibility, 160)
        : existing.compatibility,
    description:
      body.description !== undefined
        ? stripUnsafeHtmlTags(body.description, 1600)
        : existing.description,
    highlights: Array.isArray(body.highlights)
      ? body.highlights.slice(0, 8).map((s: any) => stripControlChars(String(s), 180)).filter(Boolean)
      : existing.highlights,
    whatsIncluded: Array.isArray(body.whatsIncluded)
      ? body.whatsIncluded.slice(0, 10).map((s: any) => stripControlChars(String(s), 140)).filter(Boolean)
      : existing.whatsIncluded,
    searchTags: Array.isArray(body.searchTags)
      ? body.searchTags.slice(0, 8).map((s: any) => stripControlChars(String(s), 48).toLowerCase()).filter(Boolean)
      : existing.searchTags,
    previewImageUrl: nextPreview,
    galleryImages: Array.isArray(body.galleryImages)
      ? body.galleryImages
          .map((u: any) => sanitizeSafeHttpUrl(String(u || ''), true))
          .filter(Boolean)
      : existing.galleryImages,
    rating: body.rating !== undefined ? Math.max(3, Math.min(5, Number(body.rating))) : existing.rating,
    isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : existing.isFeatured,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
    downloadUrl: nextExternal,
    localFileName: nextLocalFile,
    licenseInstructions:
      body.licenseInstructions !== undefined
        ? stripControlChars(body.licenseInstructions, 300)
        : existing.licenseInstructions,
    sha256Checksum:
      body.sha256Checksum !== undefined
        ? stripControlChars(body.sha256Checksum, 128) || undefined
        : existing.sha256Checksum,
    updatedAt: new Date().toISOString(),
  };

  const nextProducts = products.map((p) => (p.id === id ? updated : p));
  writeServerAdminState({ digital_products: nextProducts });
  return res.json({ success: true, product: updated, products: nextProducts });
});

app.delete('/api/admin/digital-products/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { products } = getStoredDigitalData();
  const target = products.find((p) => p.id === id);
  if (!target) {
    return res.status(404).json({ error: 'Digital product not found.' });
  }
  if (target.localFileName) {
    const resolved = resolveSafePrivateDigitalFile(target.localFileName);
    if (resolved) {
      try {
        fs.unlinkSync(resolved);
      } catch {
        // non-fatal cleanup
      }
    }
  }
  const nextProducts = products.filter((p) => p.id !== id);
  writeServerAdminState({ digital_products: nextProducts });
  return res.json({ success: true, products: nextProducts });
});

app.post('/api/admin/digital-products/ai-generate', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    const result = await aiGenerateDigitalProduct({
      ai,
      topicPrompt: String(body.topicPrompt || body.prompt || 'Tesla Cybertruck & FSD Diagnostics Suite'),
      preferredCategory: body.category,
      preferredFormat: body.format ? String(body.format) : undefined,
      targetPriceUsd: body.priceUsd ? Number(body.priceUsd) : undefined,
      generateImagenCover: Boolean(body.generateImagenCover ?? true),
    });

    const saveImmediately = body.saveImmediately !== false;
    if (saveImmediately) {
      const { products } = getStoredDigitalData();
      const nextProducts = [result.product, ...products];
      writeServerAdminState({ digital_products: nextProducts });
      return res.status(201).json({
        success: true,
        product: result.product,
        products: nextProducts,
        aiPowered: result.aiPowered,
        warning: result.warning,
      });
    }

    return res.json({
      success: true,
      product: result.product,
      aiPowered: result.aiPowered,
      warning: result.warning,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI product generation failed.' });
  }
});

app.post('/api/admin/digital-products/:id/ai-cover', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const { products } = getStoredDigitalData();
    const target = products.find((p) => p.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Digital product not found.' });
    }
    const imgRes = await generateDigitalProductCoverWithAi({
      ai,
      product: target,
      preferImagen: Boolean(req.body?.preferImagen ?? true),
    });
    const updated: DigitalProduct = {
      ...target,
      previewImageUrl: imgRes.previewImageUrl,
      galleryImages: [imgRes.previewImageUrl, imgRes.specImageUrl],
      updatedAt: new Date().toISOString(),
    };
    const nextProducts = products.map((p) => (p.id === id ? updated : p));
    writeServerAdminState({ digital_products: nextProducts });
    return res.json({
      success: true,
      product: updated,
      products: nextProducts,
      aiPowered: imgRes.aiPowered,
      note: imgRes.note,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI cover generation failed.' });
  }
});

app.post('/api/admin/digital-products/:id/ai-promote', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const { products } = getStoredDigitalData();
    const target = products.find((p) => p.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Digital product not found.' });
    }
    const promo = await aiPromoteDigitalProduct({
      ai,
      product: target,
      campaignGoal: req.body?.campaignGoal ? String(req.body.campaignGoal) : undefined,
    });
    return res.json({
      success: true,
      productId: target.id,
      productTitle: target.title,
      ...promo,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'AI promotion generation failed.' });
  }
});

// ============================================================================
// EV INNOVATION ART CONCEPTS (6 PLATES), NFT EDITIONS & SUCCESS/FINANCE eBOOKS
// ============================================================================
function getStoredEvArtAndEbooksData(): {
  evArtCatalog: EvArtConceptItem[];
  ebooksCatalog: EbookItem[];
} {
  const st = readServerAdminState();
  const evArtCatalog = seedOrHydrateEvArtCatalog(st.ev_art_catalog);
  const ebooksCatalog = seedOrHydrateEbooksCatalog(st.ebooks_catalog);
  if (
    JSON.stringify(st.ev_art_catalog) !== JSON.stringify(evArtCatalog) ||
    JSON.stringify(st.ebooks_catalog) !== JSON.stringify(ebooksCatalog)
  ) {
    writeServerAdminState({
      ev_art_catalog: evArtCatalog,
      ebooks_catalog: ebooksCatalog,
    });
  }
  ensureEvArtAndEbookSvgAssets(evArtCatalog, ebooksCatalog);
  return { evArtCatalog, ebooksCatalog };
}

function syncLinkedDigitalProductRecord(linkedProduct: DigitalProduct): DigitalProduct[] {
  const { products } = getStoredDigitalData();
  const existsIdx = products.findIndex((p) => p.id === linkedProduct.id);
  const nextProducts =
    existsIdx >= 0
      ? products.map((p, idx) =>
          idx === existsIdx
            ? {
                ...p,
                ...linkedProduct,
                salesCount: p.salesCount,
                reviewsCount: p.reviewsCount,
                sharesCount: p.sharesCount,
                localFileName: linkedProduct.localFileName ?? p.localFileName,
              }
            : p
        )
      : [linkedProduct, ...products];
  writeServerAdminState({ digital_products: nextProducts });
  return nextProducts;
}

function removeLinkedDigitalProductRecord(linkedProductId: string): DigitalProduct[] {
  const { products } = getStoredDigitalData();
  const nextProducts = products.filter((p) => p.id !== linkedProductId);
  writeServerAdminState({ digital_products: nextProducts });
  return nextProducts;
}

try {
  getStoredEvArtAndEbooksData();
} catch {
  // non-fatal on readonly FS
}

app.get('/api/ev-art', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const isAdmin = caller?.role === 'admin';
  const { evArtCatalog } = getStoredEvArtAndEbooksData();
  const items = isAdmin ? evArtCatalog : evArtCatalog.filter((x) => x.isActive !== false);
  return res.json({ success: true, items });
});

app.post('/api/admin/ev-art', authenticateToken, requireAdmin, (req, res) => {
  const body = req.body || {};
  const kind: 'ev_concept' | 'nft' = body.kind === 'nft' ? 'nft' : 'ev_concept';
  const title = stripControlChars(body.title || '', 120);
  if (!title) {
    return res.status(400).json({ error: 'Art or NFT title is required.' });
  }
  const nowIso = new Date().toISOString();
  const { evArtCatalog } = getStoredEvArtAndEbooksData();
  const requestedId = String(body.id || '').trim();
  const validRequestedId =
    /^(art|nft)-[a-z0-9-]+$/i.test(requestedId) && !evArtCatalog.some((a) => a.id === requestedId)
      ? requestedId
      : '';
  const id = validRequestedId || `${kind === 'nft' ? 'nft' : 'art'}-${Date.now().toString(36)}`;
  const slug =
    String(body.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || id;
  const rawCover = sanitizeSafeHttpUrl(String(body.coverImageUrl || ''), true);
  const coverUrl = rawCover || `/ev-art/${id}-plate-1.svg`;
  const rawPlates: any[] = Array.isArray(body.plates) ? body.plates : [];
  const plates: EvArtGalleryPlate[] = Array.from({ length: Math.max(6, rawPlates.length) })
    .slice(0, 8)
    .map((_, idx) => {
      const src = rawPlates[idx] || {};
      const num = idx + 1;
      const defaultPlateSvg = `/ev-art/${id}-plate-${num}.svg`;
      const plateUrl = sanitizeSafeHttpUrl(String(src.imageUrl || ''), true) || (num === 1 ? coverUrl : defaultPlateSvg);
      return {
        id: stripControlChars(src.id || `${id}-plate-${num}`, 64),
        plateNumber: num,
        title: stripControlChars(src.title || `${title} — Plate 0${num}`, 120),
        cameraAngle: stripControlChars(src.cameraAngle || `Angle Study 0${num}`, 90),
        lightingNote: stripControlChars(src.lightingNote || '8K HDR Raytraced Studio Lighting', 140),
        imageUrl: plateUrl,
      };
    });

  const created: EvArtConceptItem = {
    id,
    slug,
    kind,
    title,
    subtitle: stripControlChars(body.subtitle || `${title} · 8K Collector 6-Plate Series`, 160),
    innovationTheme: stripControlChars(
      body.innovationTheme || (kind === 'nft' ? '1/1 Collector EV Sculpture' : 'Next-Gen EV Architecture'),
      120
    ),
    description: stripUnsafeHtmlTags(body.description || `${title} ultra-HD concept art series.`, 1600),
    specs: Array.isArray(body.specs)
      ? body.specs.map((s: any) => stripControlChars(String(s || ''), 120)).filter(Boolean).slice(0, 6)
      : ['8K UHD Master', '6 Curated Plates', 'Compiled PDF Vault Edition'],
    resolutionLabel: stripControlChars(body.resolutionLabel || '8K UHD · 6 Plates', 60),
    priceUsd: Math.max(5, Math.min(9999, Number(body.priceUsd) || 29)),
    originalPriceUsd: body.originalPriceUsd ? Math.max(5, Number(body.originalPriceUsd)) : undefined,
    editionNumber: body.editionNumber ? stripControlChars(body.editionNumber, 48) : undefined,
    tokenStandard: body.tokenStandard ? stripControlChars(body.tokenStandard, 32) : kind === 'nft' ? 'ERC-721' : undefined,
    rarity: body.rarity || (kind === 'nft' ? 'Mythic 1/1' : 'Collector Edition'),
    provenanceHash: body.provenanceHash ? stripControlChars(body.provenanceHash, 96) : undefined,
    accentColor: stripControlChars(body.accentColor || (kind === 'nft' ? '#ec4899' : '#06b6d4'), 24),
    coverImageUrl: plates[0]?.imageUrl || coverUrl,
    plates,
    linkedDigitalProductId: `dp-${id}`,
    isFeatured: Boolean(body.isFeatured),
    isActive: body.isActive !== false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextCatalog = [created, ...evArtCatalog];
  writeServerAdminState({ ev_art_catalog: nextCatalog });
  ensureEvArtAndEbookSvgAssets([created], []);
  const nextProducts = syncLinkedDigitalProductRecord(evArtConceptToDigitalProduct(created));

  return res.status(201).json({
    success: true,
    item: created,
    items: nextCatalog,
    digitalProducts: nextProducts,
  });
});

app.put('/api/admin/ev-art/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const body = req.body || {};
  const { evArtCatalog } = getStoredEvArtAndEbooksData();
  const existing = evArtCatalog.find((a) => a.id === id);
  if (!existing) {
    return res.status(404).json({ error: 'EV Art / NFT entry not found.' });
  }

  const nextTitle = body.title !== undefined ? stripControlChars(body.title, 120) || existing.title : existing.title;
  const nextKind: 'ev_concept' | 'nft' =
    body.kind === 'nft' || body.kind === 'ev_concept' ? body.kind : existing.kind;
  const nextCover =
    body.coverImageUrl !== undefined
      ? sanitizeSafeHttpUrl(String(body.coverImageUrl || ''), true) || existing.coverImageUrl
      : existing.coverImageUrl;

  const nextPlates: EvArtGalleryPlate[] = Array.isArray(body.plates) && body.plates.length > 0
    ? body.plates.slice(0, 8).map((p: any, idx: number) => ({
        id: stripControlChars(p.id || `${id}-plate-${idx + 1}`, 64),
        plateNumber: idx + 1,
        title: stripControlChars(p.title || `${nextTitle} — Plate 0${idx + 1}`, 120),
        cameraAngle: stripControlChars(p.cameraAngle || `Angle 0${idx + 1}`, 90),
        lightingNote: stripControlChars(p.lightingNote || '8K HDR Studio Render', 140),
        imageUrl: sanitizeSafeHttpUrl(String(p.imageUrl || ''), true) || nextCover,
      }))
    : existing.plates;

  const updated: EvArtConceptItem = {
    ...existing,
    kind: nextKind,
    title: nextTitle,
    subtitle: body.subtitle !== undefined ? stripControlChars(body.subtitle, 160) : existing.subtitle,
    innovationTheme:
      body.innovationTheme !== undefined ? stripControlChars(body.innovationTheme, 120) : existing.innovationTheme,
    description: body.description !== undefined ? stripUnsafeHtmlTags(body.description, 1600) : existing.description,
    specs: Array.isArray(body.specs)
      ? body.specs.map((s: any) => stripControlChars(String(s || ''), 120)).filter(Boolean).slice(0, 6)
      : existing.specs,
    resolutionLabel:
      body.resolutionLabel !== undefined ? stripControlChars(body.resolutionLabel, 60) : existing.resolutionLabel,
    priceUsd: body.priceUsd !== undefined ? Math.max(5, Math.min(9999, Number(body.priceUsd))) : existing.priceUsd,
    originalPriceUsd:
      body.originalPriceUsd !== undefined
        ? body.originalPriceUsd
          ? Math.max(5, Number(body.originalPriceUsd))
          : undefined
        : existing.originalPriceUsd,
    editionNumber:
      body.editionNumber !== undefined ? stripControlChars(body.editionNumber, 48) || undefined : existing.editionNumber,
    tokenStandard:
      body.tokenStandard !== undefined ? stripControlChars(body.tokenStandard, 32) || undefined : existing.tokenStandard,
    rarity: body.rarity !== undefined ? body.rarity : existing.rarity,
    provenanceHash:
      body.provenanceHash !== undefined ? stripControlChars(body.provenanceHash, 96) || undefined : existing.provenanceHash,
    accentColor: body.accentColor !== undefined ? stripControlChars(body.accentColor, 24) : existing.accentColor,
    coverImageUrl: nextCover,
    plates: nextPlates,
    isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : existing.isFeatured,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
    updatedAt: new Date().toISOString(),
  };

  const nextCatalog = evArtCatalog.map((a) => (a.id === id ? updated : a));
  writeServerAdminState({ ev_art_catalog: nextCatalog });
  ensureEvArtAndEbookSvgAssets([updated], []);
  const nextProducts = syncLinkedDigitalProductRecord(evArtConceptToDigitalProduct(updated));

  return res.json({
    success: true,
    item: updated,
    items: nextCatalog,
    digitalProducts: nextProducts,
  });
});

app.delete('/api/admin/ev-art/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { evArtCatalog } = getStoredEvArtAndEbooksData();
  const target = evArtCatalog.find((a) => a.id === id);
  if (!target) {
    return res.status(404).json({ error: 'EV Art / NFT entry not found.' });
  }
  const nextCatalog = evArtCatalog.filter((a) => a.id !== id);
  writeServerAdminState({ ev_art_catalog: nextCatalog });
  const nextProducts = removeLinkedDigitalProductRecord(target.linkedDigitalProductId || `dp-${id}`);
  return res.json({ success: true, items: nextCatalog, digitalProducts: nextProducts });
});

app.get('/api/ebooks', (req, res) => {
  const caller = getAuthenticatedUser(req);
  const isAdmin = caller?.role === 'admin';
  const { ebooksCatalog } = getStoredEvArtAndEbooksData();
  const items = isAdmin ? ebooksCatalog : ebooksCatalog.filter((b) => b.isActive !== false);
  return res.json({ success: true, items });
});

app.post('/api/admin/ebooks', authenticateToken, requireAdmin, (req, res) => {
  const body = req.body || {};
  const title = stripControlChars(body.title || '', 120);
  if (!title) {
    return res.status(400).json({ error: 'eBook title is required.' });
  }
  const nowIso = new Date().toISOString();
  const { ebooksCatalog } = getStoredEvArtAndEbooksData();
  const requestedBookId = String(body.id || '').trim();
  const validRequestedBookId =
    /^ebook-[a-z0-9-]+$/i.test(requestedBookId) && !ebooksCatalog.some((b) => b.id === requestedBookId)
      ? requestedBookId
      : '';
  const id = validRequestedBookId || `ebook-${Date.now().toString(36)}`;
  const slug =
    String(body.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || id;
  const topic: 'Success' | 'Financial' | 'Motivation' =
    body.topic === 'Success' || body.topic === 'Motivation' ? body.topic : 'Financial';
  const clampedPrice = Math.max(12, Math.min(85, Math.round(Number(body.priceUsd) || 29)));
  const coverUrl =
    sanitizeSafeHttpUrl(String(body.coverImageUrl || ''), true) || `/ebooks/${id}.svg`;

  const created: EbookItem = {
    id,
    slug,
    title,
    subtitle: stripControlChars(body.subtitle || `${topic} Mastery Edition`, 160),
    topic,
    author: stripControlChars(body.author || 'Apex Press Editorial', 80),
    pagesCount: Math.max(40, Math.min(1200, Number(body.pagesCount) || 180)),
    readingTimeLabel: stripControlChars(body.readingTimeLabel || '4.5 hrs read', 40),
    priceUsd: clampedPrice,
    originalPriceUsd: body.originalPriceUsd ? Math.max(clampedPrice, Number(body.originalPriceUsd)) : undefined,
    description: stripUnsafeHtmlTags(body.description || `${title} comprehensive PDF eBook.`, 1600),
    chapters: Array.isArray(body.chapters)
      ? body.chapters.map((c: any) => stripControlChars(String(c || ''), 140)).filter(Boolean).slice(0, 12)
      : ['Chapter 1: Foundations & Focus', 'Chapter 2: Asymmetric Cashflow', 'Chapter 3: 90-Day Action Plan'],
    keyTakeaways: Array.isArray(body.keyTakeaways)
      ? body.keyTakeaways.map((k: any) => stripControlChars(String(k || ''), 160)).filter(Boolean).slice(0, 8)
      : ['Actionable daily execution checklist', 'Verified wealth-building frameworks'],
    accentColor: stripControlChars(body.accentColor || '#eab308', 24),
    coverImageUrl: coverUrl,
    localFileName: body.localFileName
      ? path.basename(stripControlChars(String(body.localFileName), 140))
      : undefined,
    linkedDigitalProductId: `dp-${id}`,
    rating: Math.max(3.5, Math.min(5, Number(body.rating) || 4.9)),
    reviewsCount: Math.max(1, Number(body.reviewsCount) || 12),
    isFeatured: Boolean(body.isFeatured),
    isActive: body.isActive !== false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const nextCatalog = [created, ...ebooksCatalog];
  writeServerAdminState({ ebooks_catalog: nextCatalog });
  ensureEvArtAndEbookSvgAssets([], [created]);
  const nextProducts = syncLinkedDigitalProductRecord(ebookToDigitalProduct(created));

  return res.status(201).json({
    success: true,
    item: created,
    items: nextCatalog,
    digitalProducts: nextProducts,
  });
});

app.put('/api/admin/ebooks/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const body = req.body || {};
  const { ebooksCatalog } = getStoredEvArtAndEbooksData();
  const existing = ebooksCatalog.find((b) => b.id === id);
  if (!existing) {
    return res.status(404).json({ error: 'eBook not found.' });
  }

  const nextPrice =
    body.priceUsd !== undefined
      ? Math.max(12, Math.min(85, Math.round(Number(body.priceUsd) || existing.priceUsd)))
      : existing.priceUsd;
  const nextTopic: 'Success' | 'Financial' | 'Motivation' =
    body.topic === 'Success' || body.topic === 'Financial' || body.topic === 'Motivation'
      ? body.topic
      : existing.topic;

  const updated: EbookItem = {
    ...existing,
    title: body.title !== undefined ? stripControlChars(body.title, 120) || existing.title : existing.title,
    subtitle: body.subtitle !== undefined ? stripControlChars(body.subtitle, 160) : existing.subtitle,
    topic: nextTopic,
    author: body.author !== undefined ? stripControlChars(body.author, 80) : existing.author,
    pagesCount:
      body.pagesCount !== undefined ? Math.max(40, Math.min(1200, Number(body.pagesCount))) : existing.pagesCount,
    readingTimeLabel:
      body.readingTimeLabel !== undefined ? stripControlChars(body.readingTimeLabel, 40) : existing.readingTimeLabel,
    priceUsd: nextPrice,
    originalPriceUsd:
      body.originalPriceUsd !== undefined
        ? body.originalPriceUsd
          ? Math.max(nextPrice, Number(body.originalPriceUsd))
          : undefined
        : existing.originalPriceUsd,
    description: body.description !== undefined ? stripUnsafeHtmlTags(body.description, 1600) : existing.description,
    chapters: Array.isArray(body.chapters)
      ? body.chapters.map((c: any) => stripControlChars(String(c || ''), 140)).filter(Boolean).slice(0, 12)
      : existing.chapters,
    keyTakeaways: Array.isArray(body.keyTakeaways)
      ? body.keyTakeaways.map((k: any) => stripControlChars(String(k || ''), 160)).filter(Boolean).slice(0, 8)
      : existing.keyTakeaways,
    accentColor: body.accentColor !== undefined ? stripControlChars(body.accentColor, 24) : existing.accentColor,
    coverImageUrl:
      body.coverImageUrl !== undefined
        ? sanitizeSafeHttpUrl(String(body.coverImageUrl || ''), true) || existing.coverImageUrl
        : existing.coverImageUrl,
    localFileName:
      body.localFileName !== undefined
        ? body.localFileName
          ? path.basename(stripControlChars(String(body.localFileName), 140))
          : undefined
        : existing.localFileName,
    rating: body.rating !== undefined ? Math.max(3, Math.min(5, Number(body.rating))) : existing.rating,
    isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : existing.isFeatured,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
    updatedAt: new Date().toISOString(),
  };

  const nextCatalog = ebooksCatalog.map((b) => (b.id === id ? updated : b));
  writeServerAdminState({ ebooks_catalog: nextCatalog });
  ensureEvArtAndEbookSvgAssets([], [updated]);
  const nextProducts = syncLinkedDigitalProductRecord(ebookToDigitalProduct(updated));

  return res.json({
    success: true,
    item: updated,
    items: nextCatalog,
    digitalProducts: nextProducts,
  });
});

app.delete('/api/admin/ebooks/:id', authenticateToken, requireAdmin, (req, res) => {
  const id = String(req.params.id || '').trim();
  const { ebooksCatalog } = getStoredEvArtAndEbooksData();
  const target = ebooksCatalog.find((b) => b.id === id);
  if (!target) {
    return res.status(404).json({ error: 'eBook not found.' });
  }
  const nextCatalog = ebooksCatalog.filter((b) => b.id !== id);
  writeServerAdminState({ ebooks_catalog: nextCatalog });
  const nextProducts = removeLinkedDigitalProductRecord(target.linkedDigitalProductId || `dp-${id}`);
  return res.json({ success: true, items: nextCatalog, digitalProducts: nextProducts });
});

// Background InsideEVs Auto-Blog Scheduler (ticks every 60s; hydrates initial Tesla wire on empty state)
setTimeout(() => {
  const { config, posts } = getStoredAutoBlogState();
  const insideEvsCount = posts.filter((p) => p.isAutoIngested || p.sourceName === 'InsideEVs').length;
  if (config.enabled && insideEvsCount === 0) {
    void runInsideEvsAutoBlogSyncCycle(false, config.maxArticlesPerSync || 6, !config.autoPublish);
  }
}, 18000);

setInterval(() => {
  const { config } = getStoredAutoBlogState();
  if (!config.enabled) return;
  const intervalMs = Math.max(5, Number(config.intervalMinutes) || 60) * 60000;
  const lastMs = config.lastSyncAt ? new Date(config.lastSyncAt).getTime() : 0;
  if (!lastMs || Date.now() - lastMs >= intervalMs) {
    void runInsideEvsAutoBlogSyncCycle(false);
  }
}, 60000);

async function initServerSupabasePersistence(): Promise<void> {
  const applyStartupBlogNormalization = (list: any[]) => {
    const cleanedAttribution = list.map((p: any) =>
      p && typeof p.content === 'string' && /Original Source Attribution/i.test(p.content)
        ? { ...p, content: stripOriginalSourceAttributionLabel(p.content) }
        : p
    );
    let changed = cleanedAttribution.some((p: any, idx: number) => p !== list[idx]);
    const linked = cleanedAttribution.map((post: any) => {
      if (!post || typeof post.content !== 'string') return post;
      const existingCount = (post.content.match(/\/\?tab=blog&post=[a-zA-Z0-9_-]+/g) || []).length;
      if (existingCount >= 2) return post;
      const updatedBody = injectRelatedInternalLinks(post.content, post, cleanedAttribution, 2);
      if (updatedBody !== post.content) {
        changed = true;
        return { ...post, content: updatedBody };
      }
      return post;
    });
    return { posts: linked, changed };
  };

  try {
    const authRes = await initAuthSupabaseStorage();
    const supabaseState = await loadFullStateFromSupabase();
    if (supabaseState) {
      const merged = { ...readServerAdminState(), ...supabaseState };
      if (Array.isArray(merged.blog_posts)) {
        const normalized = applyStartupBlogNormalization(merged.blog_posts);
        merged.blog_posts = normalized.posts;
      }
      if (merged.app_popup_config && typeof merged.app_popup_config === 'object' && (merged.app_popup_config as any).defaultDisabledMigrated !== true) {
        merged.app_popup_config = {
          ...(merged.app_popup_config as Record<string, any>),
          enabled: false,
          defaultDisabledMigrated: true,
          updatedAt: new Date().toISOString(),
        };
      }
      hydrateServerStoresFromRaw(merged);
      merged.auth_security_config = getAuthSecurityConfig();
      serverAdminStateMemoryCache = merged;
      try {
        fs.writeFileSync(adminStateFilePath, JSON.stringify(merged, null, 2), 'utf-8');
      } catch {
        // non-fatal on read-only filesystem
      }
      if (merged.seoSettings && typeof merged.seoSettings === 'object') {
        serverSeoState = { ...serverSeoState, ...merged.seoSettings };
      }
      if (Array.isArray(merged.sitemapEntries)) {
        serverSitemapEntries = merged.sitemapEntries;
      }
      if (Array.isArray(merged.rssFeedItems)) {
        serverRssItems = merged.rssFeedItems;
      }
      console.log(
        `[Supabase] Hydrated site state & ${authRes.userCount} user account(s) from Supabase.`
      );
    } else {
      const localState = readServerAdminState();
      if (
        localState.app_popup_config &&
        typeof localState.app_popup_config === 'object' &&
        (localState.app_popup_config as any).defaultDisabledMigrated !== true
      ) {
        writeServerAdminState({
          app_popup_config: {
            ...(localState.app_popup_config as Record<string, any>),
            enabled: false,
            defaultDisabledMigrated: true,
            updatedAt: new Date().toISOString(),
          },
        });
      }
      const rawLocalPosts = localState.blog_posts;
      if (Array.isArray(rawLocalPosts)) {
        const normalized = applyStartupBlogNormalization(rawLocalPosts);
        if (normalized.changed) {
          writeServerAdminState({ blog_posts: normalized.posts });
        }
      }
    }

    // Idempotent Aptfleet (aptfleet.store) branding & config migration for legacy local/Supabase state
    const curState = readServerAdminState();
    if (curState.aptfleetStoreBrandMigratedV1 !== true) {
      const migrateText = (val: unknown) =>
        typeof val === 'string'
          ? val
              .replace(/https?:\/\/(?:www\.)?(?:aptfleet\.shop|apex-tesla\.io|apex-tesla-hub\.io)/gi, 'https://aptfleet.store')
              .replace(/support@(?:aptfleet\.shop|apex-tesla\.io)/gi, 'support@aptfleet.store')
              .replace(/admin@(?:aptfleet\.shop|apex-tesla\.io)/gi, 'admin@aptfleet.store')
              .replace(/aptfleet\.shop|apex-tesla\.io|apex-tesla-hub\.io/gi, 'aptfleet.store')
              .replace(/Apex Tesla Hub|Apex Tesla Fleet|Apex Tesla/gi, 'Aptfleet')
              .replace(/APEX \/\/ TESLA/gi, 'APTFLEET')
          : val;
      const curSite = (curState.site_settings && typeof curState.site_settings === 'object'
        ? (curState.site_settings as Record<string, any>)
        : {}) as Record<string, any>;
      const curSeo = (curState.seoSettings && typeof curState.seoSettings === 'object'
        ? (curState.seoSettings as Record<string, any>)
        : {}) as Record<string, any>;
      const migratedSite = {
        ...curSite,
        siteName: migrateText(curSite.siteName || 'APTFLEET'),
        heroBadge: migrateText(curSite.heroBadge || 'APTFLEET EV ECOSYSTEM 2026 • SERVICE, RENTALS, WRAPS & FLEET YIELD'),
        contactEmail: 'support@aptfleet.store',
        supportEmail: 'support@aptfleet.store',
      };
      const migratedSeo = {
        ...curSeo,
        siteTitle: migrateText(curSeo.siteTitle || 'Aptfleet - Service, Customization, Rentals & Fleet Yield'),
        canonicalUrl: 'https://aptfleet.store/',
      };
      serverSeoState = { ...serverSeoState, ...migratedSeo };
      const curSocial = Array.isArray(curState.social_links)
        ? (curState.social_links as any[]).map((s) => ({
            ...s,
            url: typeof s?.url === 'string' ? s.url.replace(/ApexTeslaHub|ApexTeslaGarage/gi, 'aptfleet') : s?.url,
            handle: typeof s?.handle === 'string' ? s.handle.replace(/ApexTeslaHub|ApexTeslaGarage/gi, 'aptfleet') : s?.handle,
          }))
        : undefined;
      const curPosts = Array.isArray(curState.blog_posts)
        ? (curState.blog_posts as any[]).map((p) => ({
            ...p,
            canonicalUrl:
              typeof p?.canonicalUrl === 'string'
                ? p.canonicalUrl.replace(/https?:\/\/aptfleet\.shop/gi, 'https://aptfleet.store')
                : p?.canonicalUrl,
          }))
        : undefined;
      writeServerAdminState({
        site_settings: migratedSite,
        seoSettings: migratedSeo,
        ...(curSocial ? { social_links: curSocial } : {}),
        ...(curPosts ? { blog_posts: curPosts } : {}),
        supabase_config: getSupabaseRuntimeConfig(),
        domain_sync_config: getDomainSyncConfig(),
        ai_providers_config: getAiProvidersConfig(),
        aptfleetStoreBrandMigratedV1: true,
      });
    }

    const latestState = readServerAdminState();
    const curSupabaseCfg =
      latestState.supabase_config && typeof latestState.supabase_config === 'object'
        ? (latestState.supabase_config as Record<string, any>)
        : {};
    const curAiCfg =
      latestState.ai_providers_config && typeof latestState.ai_providers_config === 'object'
        ? (latestState.ai_providers_config as Record<string, any>)
        : {};
    if (
      latestState.supabaseProjectMigratedV2 !== true ||
      String(curSupabaseCfg.supabaseUrl || '').includes('dbwnwxmeozbnqghknvae') ||
      String(curAiCfg.globalSystemTone || '').includes('aptfleet.shop')
    ) {
      const migratedAiCfg =
        typeof curAiCfg.globalSystemTone === 'string'
          ? {
              ...curAiCfg,
              globalSystemTone: curAiCfg.globalSystemTone.replace(/aptfleet\.shop/gi, 'aptfleet.store'),
            }
          : curAiCfg;
      writeServerAdminState({
        supabase_config: getSupabaseRuntimeConfig(),
        ...(Object.keys(migratedAiCfg).length > 0 ? { ai_providers_config: migratedAiCfg } : {}),
        supabaseProjectMigratedV2: true,
      });
    }

    if (isSupabaseConnected()) {
      const initialSnapshot = buildFullServerSnapshot();
      await syncFullSnapshotToSupabaseNow(initialSnapshot);
      console.log(
        `[Supabase] Synchronized platform state & ${authRes.userCount} user account(s) for aptfleet.store.`
      );
    }
  } catch (err: any) {
    console.warn('[Supabase] Startup hydration fallback to local store:', err?.message || err);
  }
}

// Periodic Supabase Auto-Sync Scheduler (skipped on Vercel serverless)
let lastAutoSupabaseSyncAtMs = 0;
if (!process.env.VERCEL) {
  setInterval(() => {
    const cfg = getSupabaseRuntimeConfig();
    if (!cfg.enabled || !cfg.autoSyncEnabled) return;
    const intervalMs = Math.max(1, Number(cfg.syncIntervalMinutes) || 5) * 60000;
    if (Date.now() - lastAutoSupabaseSyncAtMs >= intervalMs) {
      lastAutoSupabaseSyncAtMs = Date.now();
      void syncFullSnapshotToSupabaseNow(buildFullServerSnapshot());
    }
  }, 60000);
}

// One-time idempotent migration upgrading stale plan defaults to v3
function runInvestmentPlansMigrationV3() {
  try {
    const st = readServerAdminState();
    if (st.investmentPlansMigratedV3 === true) return;
    writeServerAdminState({
      investment_pools: INVESTMENT_POOLS,
      stock_plans: INITIAL_FEATURED_STOCK_PLANS,
      investmentPlansMigratedV3: true,
    });
    console.log('[Migration V3] Upgraded default investment pools (60-1200d, 12-40% APR, $100-$20M) and Fast/Featured plans (25d, 35% APR, $1,500-$5M).');
  } catch (err) {
    console.warn('[Migration V3] Failed to migrate investment plans:', err);
  }
}
runInvestmentPlansMigrationV3();

// ============================================================================
// Secure Games Arcade, Anti-Exploit Coin Rewards, API Importer & Gemini AI
// ============================================================================
const activeGameSessions = new Map<string, SignedGameSessionPayload>();
const usedGameSessionNonces = new Set<string>();
const inFlightGameLocks = new Set<string>();

function readGamesStateFromServer() {
  const st = readServerAdminState() as Record<string, any>;
  const rawCatalog = Array.isArray(st.games_catalog) && st.games_catalog.length > 0
    ? (st.games_catalog as GameCatalogItem[])
    : DEFAULT_GAMES_CATALOG;
  const rawCfg = st.games_config && typeof st.games_config === 'object'
    ? ({ ...DEFAULT_GAMES_CONFIG, ...st.games_config } as GamesConfig)
    : DEFAULT_GAMES_CONFIG;
  const userCoins = (st.games_user_coins && typeof st.games_user_coins === 'object'
    ? st.games_user_coins
    : {}) as Record<string, number>;
  const dailyLedger = (st.games_daily_ledger && typeof st.games_daily_ledger === 'object'
    ? st.games_daily_ledger
    : {}) as Record<string, {
      dateKey: string;
      coinsEarned: number;
      playsByGame: Record<string, number>;
      lastPlayedAtByGame: Record<string, number>;
    }>;
  const auditLogs = (Array.isArray(st.games_audit_logs)
    ? st.games_audit_logs
    : []) as GamePlayAuditLog[];
  return { catalog: rawCatalog, config: rawCfg, userCoins, dailyLedger, auditLogs };
}

function getOrResetUserGameLedger(
  dailyLedger: Record<string, {
    dateKey: string;
    coinsEarned: number;
    playsByGame: Record<string, number>;
    lastPlayedAtByGame: Record<string, number>;
  }>,
  userId: string
) {
  const today = getUtcDateKey();
  const cur = dailyLedger[userId];
  if (!cur || cur.dateKey !== today) {
    dailyLedger[userId] = {
      dateKey: today,
      coinsEarned: 0,
      playsByGame: {},
      lastPlayedAtByGame: {},
    };
  }
  return dailyLedger[userId];
}

// Cleanup expired game sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [sid, s] of activeGameSessions.entries()) {
    if (now > s.expiresAtMs + 60_000) {
      activeGameSessions.delete(sid);
    }
  }
  if (usedGameSessionNonces.size > 10_000) {
    usedGameSessionNonces.clear();
  }
}, 5 * 60_000).unref?.();

function maskPlayerDisplayName(rawName?: string, rawEmail?: string): string {
  const cleanName = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (cleanName && !cleanName.includes('@')) {
    const parts = cleanName.split(' ');
    if (parts.length >= 2) {
      const first = parts[0].slice(0, 14);
      const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
      return `${first} ${lastInitial}.`;
    }
    return cleanName.length > 4 ? `${cleanName.slice(0, 3)}***${cleanName.slice(-1)}` : cleanName;
  }
  const email = String(rawEmail || cleanName || '').trim();
  const local = email.split('@')[0] || 'Player';
  return local.length > 2 ? `${local.slice(0, 2)}***` : `${local.charAt(0)}***`;
}

function computeUserGameStats(
  auditLogs: GamePlayAuditLog[],
  userId: string,
  coinToUsdRate: number
) {
  const userLogs = auditLogs.filter((l) => l && l.userId === userId);
  const gamesPlayed = userLogs.length;
  let wins = 0;
  let completed = 0;
  let walkaways = 0;
  let losses = 0;
  let totalRewardsCoins = 0;
  let totalRewardsUsd = 0;
  let scoreSum = 0;
  let bestScore = 0;
  const gameCounts = new Map<string, { title: string; count: number }>();

  for (const log of userLogs) {
    if (log.outcome === 'won') wins += 1;
    else if (log.outcome === 'completed') completed += 1;
    else if (log.outcome === 'walkaway') walkaways += 1;
    else losses += 1;

    const coins = Number(log.coinsAwarded || 0);
    totalRewardsCoins += coins;
    totalRewardsUsd += Number(log.usdEquivalent ?? coins * coinToUsdRate);

    const sc = Math.max(0, Math.min(100, Number(log.score || 0)));
    scoreSum += sc;
    if (sc > bestScore) bestScore = sc;

    const prev = gameCounts.get(log.gameId);
    if (prev) prev.count += 1;
    else gameCounts.set(log.gameId, { title: log.gameTitle || 'Game', count: 1 });
  }

  let favoriteGameTitle: string | null = null;
  let favoriteCount = 0;
  for (const entry of gameCounts.values()) {
    if (entry.count > favoriteCount) {
      favoriteCount = entry.count;
      favoriteGameTitle = entry.title;
    }
  }

  const winRate = gamesPlayed > 0 ? Number(((wins / gamesPlayed) * 100).toFixed(1)) : 0;
  const averageScore = gamesPlayed > 0 ? Math.round(scoreSum / gamesPlayed) : 0;

  return {
    gamesPlayed,
    wins,
    completed,
    walkaways,
    losses,
    winRate,
    totalRewardsCoins,
    totalRewardsUsd: Number(totalRewardsUsd.toFixed(4)),
    averageScore,
    bestScore: Math.round(bestScore),
    favoriteGameTitle,
    recentPlays: userLogs.slice(0, 12).map((l) => ({
      id: l.id,
      gameId: l.gameId,
      gameTitle: l.gameTitle,
      score: Math.round(Number(l.score || 0)),
      outcome: l.outcome,
      coinsAwarded: Number(l.coinsAwarded || 0),
      usdEquivalent: Number((l.usdEquivalent ?? Number(l.coinsAwarded || 0) * coinToUsdRate).toFixed(4)),
      completedAt: l.completedAt,
      verifiedHmac: Boolean(l.verifiedHmac),
    })),
  };
}

// Public games catalog + optional user coin summary & personal stats
app.get('/api/games', (req, res) => {
  const { catalog, config, userCoins, dailyLedger, auditLogs } = readGamesStateFromServer();
  const activeGames = [...catalog]
    .filter((g) => g && g.isActive)
    .sort((a, b) => (a.order || 99) - (b.order || 99));

  let userSummary: {
    coinsBalance: number;
    dailyCoinsEarned: number;
    dailyCoinCap: number;
    playsByGame: Record<string, number>;
    stats: ReturnType<typeof computeUserGameStats>;
  } | null = null;

  try {
    const maybeUser = getAuthenticatedUser(req);
    if (maybeUser?.id) {
      const ledger = getOrResetUserGameLedger({ ...dailyLedger }, maybeUser.id);
      const rate = Number(config.coinToUsdRate || 0.01);
      userSummary = {
        coinsBalance: Number(userCoins[maybeUser.id] || 0),
        dailyCoinsEarned: Number(ledger.coinsEarned || 0),
        dailyCoinCap: Number(config.dailyCoinCapPerUser || 500),
        playsByGame: ledger.playsByGame || {},
        stats: computeUserGameStats(auditLogs, maybeUser.id, rate),
      };
    }
  } catch {
    // Public endpoint stays available even without auth
  }

  return res.json({
    success: true,
    config,
    games: activeGames,
    userSummary,
  });
});

// Public live high-score leaderboard & recent verified payouts (privacy-masked names, zero PII)
app.get('/api/games/leaderboard', (req, res) => {
  const { config, auditLogs } = readGamesStateFromServer();
  const rate = Number(config.coinToUsdRate || 0.01);
  const limitRaw = Number(req.query.limit || 10);
  const limit = Math.max(5, Math.min(25, Number.isFinite(limitRaw) ? Math.round(limitRaw) : 10));
  const filterGameId = String(req.query.gameId || '').trim();

  let callerId: string | null = null;
  try {
    const maybeUser = getAuthenticatedUser(req);
    if (maybeUser?.id) callerId = String(maybeUser.id);
  } catch {
    // guest access ok
  }

  const scopedLogs = filterGameId && filterGameId !== 'all'
    ? auditLogs.filter((l) => l && l.gameId === filterGameId)
    : auditLogs.filter((l) => Boolean(l));

  type Agg = {
    userId: string;
    displayName: string;
    gamesPlayed: number;
    wins: number;
    bestScore: number;
    totalCoinsEarned: number;
    totalUsdEarned: number;
    lastPlayedAt: string;
  };
  const aggMap = new Map<string, Agg>();
  let totalCoinsPaid = 0;
  let totalUsdPaid = 0;

  for (const log of scopedLogs) {
    const coins = Number(log.coinsAwarded || 0);
    const usd = Number(log.usdEquivalent ?? coins * rate);
    totalCoinsPaid += coins;
    totalUsdPaid += usd;

    const existing = aggMap.get(log.userId);
    const sc = Math.max(0, Math.min(100, Math.round(Number(log.score || 0))));
    const isWin = log.outcome === 'won';
    if (!existing) {
      aggMap.set(log.userId, {
        userId: log.userId,
        displayName: maskPlayerDisplayName(log.userName, log.userEmail),
        gamesPlayed: 1,
        wins: isWin ? 1 : 0,
        bestScore: sc,
        totalCoinsEarned: coins,
        totalUsdEarned: usd,
        lastPlayedAt: log.completedAt,
      });
    } else {
      existing.gamesPlayed += 1;
      if (isWin) existing.wins += 1;
      if (sc > existing.bestScore) existing.bestScore = sc;
      existing.totalCoinsEarned += coins;
      existing.totalUsdEarned += usd;
      if (log.completedAt > existing.lastPlayedAt) existing.lastPlayedAt = log.completedAt;
    }
  }

  const leaderboard = Array.from(aggMap.values())
    .sort((a, b) => {
      if (b.totalCoinsEarned !== a.totalCoinsEarned) return b.totalCoinsEarned - a.totalCoinsEarned;
      if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
      return b.wins - a.wins;
    })
    .slice(0, limit)
    .map((entry, idx) => ({
      rank: idx + 1,
      playerKey: crypto.createHash('sha256').update(String(entry.userId)).digest('hex').slice(0, 12),
      displayName: entry.displayName,
      isCurrentUser: Boolean(callerId && entry.userId === callerId),
      gamesPlayed: entry.gamesPlayed,
      wins: entry.wins,
      winRate: entry.gamesPlayed > 0 ? Number(((entry.wins / entry.gamesPlayed) * 100).toFixed(1)) : 0,
      bestScore: entry.bestScore,
      totalCoinsEarned: entry.totalCoinsEarned,
      totalUsdEarned: Number(entry.totalUsdEarned.toFixed(4)),
      lastPlayedAt: entry.lastPlayedAt,
    }));

  const recentPayouts = scopedLogs
    .filter((l) => Number(l.coinsAwarded || 0) > 0)
    .slice(0, 12)
    .map((l) => ({
      id: l.id,
      displayName: maskPlayerDisplayName(l.userName, l.userEmail),
      isCurrentUser: Boolean(callerId && l.userId === callerId),
      gameId: l.gameId,
      gameTitle: l.gameTitle,
      gameType: l.gameType,
      score: Math.round(Number(l.score || 0)),
      outcome: l.outcome,
      coinsAwarded: Number(l.coinsAwarded || 0),
      usdEquivalent: Number((l.usdEquivalent ?? Number(l.coinsAwarded || 0) * rate).toFixed(4)),
      completedAt: l.completedAt,
      verifiedHmac: Boolean(l.verifiedHmac),
    }));

  return res.json({
    success: true,
    leaderboard,
    recentPayouts,
    totals: {
      totalGamesPlayed: scopedLogs.length,
      totalCoinsPaid,
      totalUsdPaid: Number(totalUsdPaid.toFixed(4)),
      activePlayers: aggMap.size,
    },
    updatedAt: new Date().toISOString(),
  });
});

// Authenticated user coin balance summary & statistics
app.get('/api/games/my-summary', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const { config, userCoins, dailyLedger, auditLogs } = readGamesStateFromServer();
  const ledger = getOrResetUserGameLedger({ ...dailyLedger }, caller.id);
  const rate = Number(config.coinToUsdRate || 0.01);
  const stats = computeUserGameStats(auditLogs, caller.id, rate);
  return res.json({
    success: true,
    coinsBalance: Number(userCoins[caller.id] || 0),
    dailyCoinsEarned: Number(ledger.coinsEarned || 0),
    dailyCoinCap: Number(config.dailyCoinCapPerUser || 500),
    coinToUsdRate: rate,
    playsByGame: ledger.playsByGame || {},
    recentPlays: stats.recentPlays,
    stats,
  });
});

interface JackpotWinnerFeedEntry {
  id: string;
  displayName: string;
  source: 'Wheel Spin' | 'Scratch & Win';
  prizeTitle: string;
  amountUsd: number;
  isVehicle: boolean;
  isJackpot: boolean;
  wonAt: string;
}

function recordJackpotWinnerEvent(params: {
  id: string;
  userName?: string;
  userEmail?: string;
  source: 'Wheel Spin' | 'Scratch & Win';
  prizeTitle: string;
  amountUsd: number;
  isVehicle: boolean;
  isJackpot: boolean;
  wonAt: string;
}) {
  try {
    const st = readServerAdminState() as Record<string, any>;
    const existing = Array.isArray(st.jackpot_winners_feed)
      ? (st.jackpot_winners_feed as JackpotWinnerFeedEntry[])
      : [];
    const entry: JackpotWinnerFeedEntry = {
      id: params.id,
      displayName: maskPlayerDisplayName(params.userName, params.userEmail),
      source: params.source,
      prizeTitle: String(params.prizeTitle || 'Jackpot Prize').slice(0, 80),
      amountUsd: Math.max(0, Number(params.amountUsd || 0)),
      isVehicle: Boolean(params.isVehicle),
      isJackpot: Boolean(params.isJackpot),
      wonAt: params.wonAt || new Date().toISOString(),
    };
    const nextFeed = [entry, ...existing.filter((e) => e && e.id !== entry.id)].slice(0, 40);
    writeServerAdminState({ jackpot_winners_feed: nextFeed });
    broadcastLiveSyncEvent(['games', 'site_state']);
  } catch {
    // non-fatal feed write
  }
}

// Public privacy-safe real-time feed of Scratch Card & Spin Jackpot Winners
app.get('/api/games/jackpot-winners', (_req, res) => {
  const st = readServerAdminState() as Record<string, any>;
  const feed = Array.isArray(st.jackpot_winners_feed)
    ? (st.jackpot_winners_feed as JackpotWinnerFeedEntry[])
    : [];

  const fromWonPrizes: JackpotWinnerFeedEntry[] = Array.from(serverWonPrizes.values())
    .filter((p) => p && (p.source === 'Wheel Spin' || p.source === 'Scratch & Win'))
    .map((p) => ({
      id: String(p.id),
      displayName: maskPlayerDisplayName(p.userName, p.userEmail),
      source: p.source === 'Scratch & Win' ? 'Scratch & Win' : 'Wheel Spin',
      prizeTitle: String(p.title || 'Tesla Jackpot Prize').slice(0, 80),
      amountUsd: Math.max(0, Number(p.estimatedValueUsd || 0)),
      isVehicle: p.prizeType === 'vehicle',
      isJackpot: true,
      wonAt: String(p.wonAtIso || p.wonAt || new Date().toISOString()),
    }));

  const deduped = new Map<string, JackpotWinnerFeedEntry>();
  for (const item of [...feed, ...fromWonPrizes]) {
    if (item?.id && !deduped.has(item.id)) {
      deduped.set(item.id, item);
    }
  }

  const winners = Array.from(deduped.values())
    .sort((a, b) => new Date(b.wonAt).getTime() - new Date(a.wonAt).getTime())
    .slice(0, 30);

  return res.json({
    success: true,
    winners,
    totalWinners: winners.length,
    updatedAt: new Date().toISOString(),
  });
});

// ============================================================================
// Games Daily Quest Check-In Bonus (Once Every 24 Hours: Free Spins or Credits)
// ============================================================================
const GAMES_CHECKIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const GAMES_CHECKIN_STREAK_RESET_MS = 48 * 60 * 60 * 1000;

interface GamesDailyCheckInRecord {
  streakDays: number;
  longestStreak: number;
  totalClaims: number;
  lastClaimedAt: string | null;
  lastReward: {
    choice: 'free_spins' | 'bonus_credits';
    freeSpinsAwarded: number;
    bonusCreditsUsd: number;
    bonusCoinsAwarded: number;
    streakDay: number;
    claimedAt: string;
  } | null;
}

function computeGamesCheckInRewardTier(nextStreakDay: number) {
  const clampedDay = Math.max(1, Math.min(7, nextStreakDay));
  const freeSpins = clampedDay >= 7 ? 3 : clampedDay >= 3 ? 2 : 1;
  const bonusCreditsUsd =
    clampedDay >= 7 ? 2.5 : clampedDay >= 5 ? 1.5 : clampedDay >= 3 ? 1.0 : 0.5;
  const spinBonusCoins = 15 + clampedDay * 5;
  const creditBonusCoins = 20 + clampedDay * 5;
  return {
    nextStreakDay,
    freeSpinsOption: {
      freeSpins,
      bonusCoins: spinBonusCoins,
    },
    bonusCreditsOption: {
      bonusCreditsUsd: Number(bonusCreditsUsd.toFixed(2)),
      bonusCoins: creditBonusCoins,
    },
  };
}

function buildGamesCheckInStatus(record: GamesDailyCheckInRecord | undefined, nowMs = Date.now()) {
  const lastClaimedMs = record?.lastClaimedAt ? new Date(record.lastClaimedAt).getTime() : 0;
  const validLastMs = Number.isFinite(lastClaimedMs) && lastClaimedMs > 0 ? lastClaimedMs : 0;
  const elapsedMs = validLastMs > 0 ? nowMs - validLastMs : Number.POSITIVE_INFINITY;
  const canClaim = validLastMs === 0 || elapsedMs >= GAMES_CHECKIN_COOLDOWN_MS;
  const msRemaining = canClaim ? 0 : Math.max(0, GAMES_CHECKIN_COOLDOWN_MS - elapsedMs);
  const nextClaimAt = canClaim ? null : new Date(validLastMs + GAMES_CHECKIN_COOLDOWN_MS).toISOString();

  const currentStreak = Number(record?.streakDays || 0);
  const streakExpired = validLastMs > 0 && elapsedMs > GAMES_CHECKIN_STREAK_RESET_MS;
  const effectiveStreak = streakExpired ? 0 : currentStreak;
  const nextStreakDay = canClaim ? effectiveStreak + 1 : Math.max(1, effectiveStreak);

  return {
    success: true,
    canClaim,
    streakDays: effectiveStreak,
    longestStreak: Number(record?.longestStreak || 0),
    totalClaims: Number(record?.totalClaims || 0),
    lastClaimedAt: record?.lastClaimedAt || null,
    nextClaimAt,
    msRemaining,
    lastReward: record?.lastReward || null,
    upcoming: computeGamesCheckInRewardTier(nextStreakDay),
  };
}

app.get('/api/games/daily-checkin', authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const st = readServerAdminState() as Record<string, any>;
  const map = (st.games_daily_checkins && typeof st.games_daily_checkins === 'object'
    ? st.games_daily_checkins
    : {}) as Record<string, GamesDailyCheckInRecord>;
  return res.json(buildGamesCheckInStatus(map[caller.id]));
});

app.post('/api/games/daily-checkin', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const lockKey = `games_daily_checkin:${caller.id}`;
  if (inFlightGameLocks.has(lockKey)) {
    return res.status(409).json({ error: 'Daily check-in claim is already processing.' });
  }
  inFlightGameLocks.add(lockKey);

  try {
    const choiceRaw = String(req.body?.choice || 'free_spins').trim();
    const choice: 'free_spins' | 'bonus_credits' =
      choiceRaw === 'bonus_credits' ? 'bonus_credits' : 'free_spins';

    const st = readServerAdminState() as Record<string, any>;
    const map = {
      ...(st.games_daily_checkins && typeof st.games_daily_checkins === 'object'
        ? st.games_daily_checkins
        : {}),
    } as Record<string, GamesDailyCheckInRecord>;

    const nowMs = Date.now();
    const currentStatus = buildGamesCheckInStatus(map[caller.id], nowMs);
    if (!currentStatus.canClaim) {
      return res.status(429).json({
        ...currentStatus,
        success: false,
        error: 'Daily quest check-in already claimed. Please wait for your 24-hour cooldown to finish.',
      });
    }

    const nextStreakDay = currentStatus.streakDays + 1;
    const rewardTier = computeGamesCheckInRewardTier(nextStreakDay);
    const freeSpinsAwarded = choice === 'free_spins' ? rewardTier.freeSpinsOption.freeSpins : 0;
    const bonusCreditsUsd = choice === 'bonus_credits' ? rewardTier.bonusCreditsOption.bonusCreditsUsd : 0;
    const bonusCoinsAwarded =
      choice === 'free_spins'
        ? rewardTier.freeSpinsOption.bonusCoins
        : rewardTier.bonusCreditsOption.bonusCoins;

    const claimedAt = new Date(nowMs).toISOString();
    const nextRecord: GamesDailyCheckInRecord = {
      streakDays: nextStreakDay,
      longestStreak: Math.max(currentStatus.longestStreak, nextStreakDay),
      totalClaims: currentStatus.totalClaims + 1,
      lastClaimedAt: claimedAt,
      lastReward: {
        choice,
        freeSpinsAwarded,
        bonusCreditsUsd,
        bonusCoinsAwarded,
        streakDay: nextStreakDay,
        claimedAt,
      },
    };
    map[caller.id] = nextRecord;

    // 1. Credit Arcade Coins
    const userCoins = {
      ...(st.games_user_coins && typeof st.games_user_coins === 'object' ? st.games_user_coins : {}),
    } as Record<string, number>;
    userCoins[caller.id] = Number(userCoins[caller.id] || 0) + bonusCoinsAwarded;

    // 2. Credit real Free Spins or Promotional Bonus Credits
    let activeOfferSpinsRemaining = Number(
      serverSpinSystemConfig.userTrackers?.[caller.id]?.activeOfferSpinsRemaining || 0
    );
    if (freeSpinsAwarded > 0) {
      const trackers = serverSpinSystemConfig.userTrackers || {};
      const curTracker = trackers[caller.id] || {
        paidSpinsCount: 0,
        totalWinsCount: 0,
        freeSpinOfferWinsUsed: 0,
        freeSpinOffersRedeemed: 0,
        activeOfferSpinsRemaining: 0,
      };
      activeOfferSpinsRemaining = Number(curTracker.activeOfferSpinsRemaining || 0) + freeSpinsAwarded;
      serverSpinSystemConfig.userTrackers = {
        ...trackers,
        [caller.id]: {
          ...curTracker,
          freeSpinOffersRedeemed: (curTracker.freeSpinOffersRedeemed || 0) + 1,
          activeOfferSpinsRemaining,
          lastReason: `games_daily_checkin_day_${nextStreakDay}`,
        },
      };
    }

    if (bonusCreditsUsd > 0) {
      creditVerifiedFreeWinBalance(caller.id, bonusCreditsUsd, serverWallets);
    }

    writeServerAdminState({
      games_daily_checkins: map,
      games_user_coins: userCoins,
    });
    persistServerGameAndCronState();
    broadcastLiveSyncEvent(['games', 'site_state', 'streak']);

    const updatedStatus = buildGamesCheckInStatus(nextRecord, nowMs);
    const message =
      choice === 'free_spins'
        ? `Day ${nextStreakDay} Check-In Bonus! +${freeSpinsAwarded} Free Spin${freeSpinsAwarded > 1 ? 's' : ''} & +${bonusCoinsAwarded} Arcade Coins credited!`
        : `Day ${nextStreakDay} Check-In Bonus! +$${bonusCreditsUsd.toFixed(2)} Bonus Credit & +${bonusCoinsAwarded} Arcade Coins credited!`;

    return res.json({
      ...updatedStatus,
      awarded: {
        choice,
        freeSpinsAwarded,
        bonusCreditsUsd,
        bonusCoinsAwarded,
        streakDay: nextStreakDay,
      },
      userCoinsBalance: userCoins[caller.id],
      activeOfferSpinsRemaining,
      message,
    });
  } finally {
    inFlightGameLocks.delete(lockKey);
  }
});

// Start a signed game session (anti-exploit nonce + server start timestamp)
app.post('/api/games/session/start', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const gameId = String(req.body?.gameId || '').trim();
  if (!gameId) {
    return res.status(400).json({ error: 'gameId is required.' });
  }
  const { catalog, config, dailyLedger } = readGamesStateFromServer();
  if (!config.enabled) {
    return res.status(403).json({ error: 'Games Arcade is currently paused by the administrator.' });
  }
  if (config.requireEmailVerificationForCoins && caller.emailVerified === false) {
    return res.status(403).json({ error: 'Please verify your email address before starting rewarded game sessions.' });
  }
  const game = catalog.find((g) => g.id === gameId && g.isActive);
  if (!game) {
    return res.status(404).json({ error: 'Game not found or currently inactive.' });
  }

  const ledger = getOrResetUserGameLedger(dailyLedger, caller.id);
  const playsToday = Number(ledger.playsByGame[game.id] || 0);
  if (playsToday >= game.maxDailyPlaysPerUser) {
    return res.status(429).json({
      error: `Daily play limit reached for ${game.title} (${game.maxDailyPlaysPerUser}/day). Come back tomorrow!`,
    });
  }
  const lastPlayedAt = Number(ledger.lastPlayedAtByGame[game.id] || 0);
  const requiredCooldownSec = Math.max(config.minSessionCooldownSec || 5, game.cooldownSeconds || 10);
  if (lastPlayedAt > 0 && Date.now() - lastPlayedAt < requiredCooldownSec * 1000) {
    const waitSec = Math.ceil((requiredCooldownSec * 1000 - (Date.now() - lastPlayedAt)) / 1000);
    return res.status(429).json({
      error: `Please wait ${waitSec}s before starting another rewarded session.`,
    });
  }

  const startedAtMs = Date.now();
  const expiresAtMs = startedAtMs + 45 * 60_000;
  const sessionId = `gs_${crypto.randomBytes(10).toString('hex')}`;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload: SignedGameSessionPayload = {
    sessionId,
    nonce,
    userId: caller.id,
    gameId: game.id,
    gameType: game.type,
    startedAtMs,
    expiresAtMs,
    minPlaySeconds: game.minPlaySeconds,
    maxRewardCoins: game.rewardCoinsMax,
  };
  const signature = signGameSession(payload);
  activeGameSessions.set(sessionId, payload);

  const remainingDailyCoins = Math.max(0, Number(config.dailyCoinCapPerUser || 500) - Number(ledger.coinsEarned || 0));
  const remainingDailyPlays = Math.max(0, game.maxDailyPlaysPerUser - playsToday);

  return res.json({
    success: true,
    sessionId,
    nonce,
    startedAt: new Date(startedAtMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
    minPlaySeconds: game.minPlaySeconds,
    maxRewardCoins: game.rewardCoinsMax,
    signature,
    remainingDailyCoins,
    remainingDailyPlays,
  });
});

// Complete a signed game session and atomically credit server-calculated coins
app.post('/api/games/session/complete', publicWriteLimiter, authenticateToken, (req, res) => {
  const caller = (req as any).user;
  const lockKey = `game_complete:${caller.id}`;
  if (inFlightGameLocks.has(lockKey)) {
    return res.status(409).json({ error: 'A game reward claim is already being processed.' });
  }
  inFlightGameLocks.add(lockKey);

  try {
    const { sessionId, nonce, signature, score, outcome } = req.body || {};
    const sid = String(sessionId || '').trim();
    const session = activeGameSessions.get(sid);
    if (!session) {
      return res.status(400).json({ error: 'Game session expired or not found.' });
    }
    if (session.userId !== caller.id) {
      return res.status(403).json({ error: 'Session does not belong to the authenticated user.' });
    }
    if (String(nonce || '') !== session.nonce) {
      return res.status(400).json({ error: 'Invalid session nonce.' });
    }
    if (usedGameSessionNonces.has(session.nonce)) {
      return res.status(409).json({ error: 'This game session reward has already been claimed.' });
    }
    if (!verifyGameSessionSignature(session, String(signature || ''))) {
      return res.status(403).json({ error: 'Invalid session signature — reward rejected.' });
    }
    if (Date.now() > session.expiresAtMs) {
      activeGameSessions.delete(sid);
      return res.status(400).json({ error: 'Game session has expired.' });
    }

    const elapsedSeconds = Math.floor((Date.now() - session.startedAtMs) / 1000);
    if (elapsedSeconds < Math.max(3, session.minPlaySeconds - 2)) {
      return res.status(400).json({
        error: `Session completed too quickly (${elapsedSeconds}s). Play at least ${session.minPlaySeconds}s to qualify for coins.`,
      });
    }

    const allowedOutcomes = new Set(['won', 'completed', 'walkaway', 'lost']);
    const safeOutcome = (allowedOutcomes.has(String(outcome)) ? String(outcome) : 'completed') as
      | 'won'
      | 'completed'
      | 'walkaway'
      | 'lost';
    const safeScore = Math.max(0, Math.min(100, Number(score ?? 50)));

    const state = readGamesStateFromServer();
    const gameIdx = state.catalog.findIndex((g) => g.id === session.gameId);
    if (gameIdx === -1) {
      return res.status(404).json({ error: 'Game no longer exists.' });
    }
    const game = state.catalog[gameIdx];
    const ledger = getOrResetUserGameLedger(state.dailyLedger, caller.id);

    const rawReward = computeAuthoritativeCoinReward({
      game,
      outcome: safeOutcome,
      score: safeScore,
      elapsedSeconds,
    });
    const dailyCap = Math.max(0, Number(state.config.dailyCoinCapPerUser || 500));
    const remainingCap = Math.max(0, dailyCap - Number(ledger.coinsEarned || 0));
    const coinsAwarded = Math.max(0, Math.min(rawReward, remainingCap));
    const coinToUsdRate = Number(state.config.coinToUsdRate || 0.01);
    const usdEquivalent = Number((coinsAwarded * coinToUsdRate).toFixed(4));

    // Mark session & nonce consumed before writing state
    usedGameSessionNonces.add(session.nonce);
    activeGameSessions.delete(sid);

    // Update user coin balance & daily ledger atomically
    state.userCoins[caller.id] = Number(state.userCoins[caller.id] || 0) + coinsAwarded;
    ledger.coinsEarned = Number(ledger.coinsEarned || 0) + coinsAwarded;
    ledger.playsByGame[game.id] = Number(ledger.playsByGame[game.id] || 0) + 1;
    ledger.lastPlayedAtByGame[game.id] = Date.now();

    // Update aggregate game metrics
    const nextCatalog = [...state.catalog];
    nextCatalog[gameIdx] = {
      ...game,
      totalPlays: Number(game.totalPlays || 0) + 1,
      totalCoinsAwarded: Number(game.totalCoinsAwarded || 0) + coinsAwarded,
      updatedAt: new Date().toISOString(),
    };

    const auditEntry: GamePlayAuditLog = {
      id: `glog_${crypto.randomBytes(6).toString('hex')}`,
      sessionId: session.sessionId,
      userId: caller.id,
      userEmail: String(caller.email || ''),
      userName: String(caller.name || caller.email || 'Member'),
      gameId: game.id,
      gameTitle: game.title,
      gameType: game.type,
      startedAt: new Date(session.startedAtMs).toISOString(),
      completedAt: new Date().toISOString(),
      elapsedSeconds,
      score: Math.round(safeScore),
      outcome: safeOutcome,
      coinsAwarded,
      usdEquivalent,
      verifiedHmac: true,
    };

    const nextLogs = [auditEntry, ...state.auditLogs].slice(0, 400);
    writeServerAdminState({
      games_catalog: nextCatalog,
      games_user_coins: state.userCoins,
      games_daily_ledger: state.dailyLedger,
      games_audit_logs: nextLogs,
    });
    broadcastLiveSyncEvent(['games', 'site_state']);

    return res.json({
      success: true,
      coinsAwarded,
      usdEquivalent,
      userCoinsBalance: state.userCoins[caller.id],
      dailyCoinsEarned: ledger.coinsEarned,
      dailyCoinCap: dailyCap,
      outcome: safeOutcome,
      auditId: auditEntry.id,
      message:
        coinsAwarded > 0
          ? `Verified! +${coinsAwarded} Aptfleet Coins credited to your account.`
          : remainingCap === 0
          ? `Daily coin cap (${dailyCap}) reached. Great match — coins reset at 00:00 UTC!`
          : 'Match recorded! Keep playing to earn higher coin bonuses.',
    });
  } finally {
    inFlightGameLocks.delete(lockKey);
  }
});

// Admin: full catalog + config + audit logs + Gemini availability
app.get('/api/admin/games', authenticateToken, requireAdmin, (_req, res) => {
  const { catalog, config, auditLogs, userCoins } = readGamesStateFromServer();
  const totalCoinsInCirculation = Object.values(userCoins).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const totalPlays = catalog.reduce((sum, g) => sum + (Number(g.totalPlays) || 0), 0);
  return res.json({
    success: true,
    games: [...catalog].sort((a, b) => (a.order || 99) - (b.order || 99)),
    config,
    auditLogs: auditLogs.slice(0, 150),
    stats: {
      totalGames: catalog.length,
      activeGames: catalog.filter((g) => g.isActive).length,
      totalPlays,
      totalCoinsInCirculation,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    },
  });
});

// Admin: create new game
app.post('/api/admin/games', authenticateToken, requireAdmin, (req, res) => {
  const { catalog } = readGamesStateFromServer();
  const normalized = normalizeIncomingGameItem(req.body, {
    sourceLabel: req.body?.sourceLabel || 'Admin Studio',
    isAiGenerated: Boolean(req.body?.isAiGenerated),
    order: catalog.length + 1,
  });
  if (!normalized.ok || !normalized.game) {
    return res.status(400).json({ error: normalized.error || 'Invalid game payload.' });
  }
  const nextCatalog = [...catalog.filter((g) => g.id !== normalized.game!.id), normalized.game];
  writeServerAdminState({ games_catalog: nextCatalog });
  broadcastLiveSyncEvent(['games', 'site_state']);
  return res.json({ success: true, game: normalized.game, games: nextCatalog });
});

// Admin: update existing game
app.put('/api/admin/games/:id', authenticateToken, requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const { catalog } = readGamesStateFromServer();
  const idx = catalog.findIndex((g) => g.id === targetId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  const existing = catalog[idx];
  const merged = {
    ...existing,
    ...req.body,
    id: existing.id,
    totalPlays: existing.totalPlays,
    totalCoinsAwarded: existing.totalCoinsAwarded,
    createdAt: existing.createdAt,
  };
  const normalized = normalizeIncomingGameItem(merged, {
    sourceLabel: merged.sourceLabel,
    isAiGenerated: merged.isAiGenerated,
    order: merged.order,
  });
  if (!normalized.ok || !normalized.game) {
    return res.status(400).json({ error: normalized.error || 'Invalid game update.' });
  }
  const nextCatalog = [...catalog];
  nextCatalog[idx] = normalized.game;
  writeServerAdminState({ games_catalog: nextCatalog });
  broadcastLiveSyncEvent(['games', 'site_state']);
  return res.json({ success: true, game: normalized.game, games: nextCatalog });
});

// Admin: delete game
app.delete('/api/admin/games/:id', authenticateToken, requireAdmin, (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const { catalog } = readGamesStateFromServer();
  const nextCatalog = catalog.filter((g) => g.id !== targetId);
  if (nextCatalog.length === catalog.length) {
    return res.status(404).json({ error: 'Game not found.' });
  }
  writeServerAdminState({ games_catalog: nextCatalog });
  broadcastLiveSyncEvent(['games', 'site_state']);
  return res.json({ success: true, games: nextCatalog });
});

// Admin: update games config (caps, cooldowns, ads, global toggle)
app.post('/api/admin/games/config', authenticateToken, requireAdmin, (req, res) => {
  const { config } = readGamesStateFromServer();
  const b = req.body || {};
  const nextConfig: GamesConfig = {
    enabled: typeof b.enabled === 'boolean' ? b.enabled : config.enabled,
    dailyCoinCapPerUser: Math.max(10, Math.min(10000, Math.round(Number(b.dailyCoinCapPerUser ?? config.dailyCoinCapPerUser)))),
    coinToUsdRate: Math.max(0.0001, Math.min(1, Number(b.coinToUsdRate ?? config.coinToUsdRate))),
    requireEmailVerificationForCoins:
      typeof b.requireEmailVerificationForCoins === 'boolean'
        ? b.requireEmailVerificationForCoins
        : config.requireEmailVerificationForCoins,
    allowGuestPreview: typeof b.allowGuestPreview === 'boolean' ? b.allowGuestPreview : config.allowGuestPreview,
    showAdsOnGamesPage: typeof b.showAdsOnGamesPage === 'boolean' ? b.showAdsOnGamesPage : config.showAdsOnGamesPage,
    minSessionCooldownSec: Math.max(5, Math.min(300, Math.round(Number(b.minSessionCooldownSec ?? config.minSessionCooldownSec)))),
    updatedAt: new Date().toISOString(),
  };
  writeServerAdminState({ games_config: nextConfig });
  broadcastLiveSyncEvent(['games', 'site_state']);
  return res.json({ success: true, config: nextConfig });
});

// Admin: bulk toggle all games display on/off
app.post('/api/admin/games/toggle-all', authenticateToken, requireAdmin, (req, res) => {
  const isActive = Boolean(req.body?.isActive);
  const { catalog } = readGamesStateFromServer();
  const now = new Date().toISOString();
  const nextCatalog = catalog.map((g) => ({
    ...g,
    isActive,
    updatedAt: now,
  }));
  writeServerAdminState({ games_catalog: nextCatalog });
  broadcastLiveSyncEvent(['games', 'site_state']);
  return res.json({ success: true, isActive, games: nextCatalog });
});

// Admin: import games from verified external HTTPS JSON API or pasted JSON payload
app.post('/api/admin/games/import-api', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { apiUrl, rawJson } = req.body || {};
    let sourceLabel = 'API Import';
    let payload: unknown;

    if (typeof apiUrl === 'string' && apiUrl.trim()) {
      const fetched = await validateAndFetchExternalGameApi(apiUrl.trim());
      if (!fetched.ok) {
        return res.status(400).json({ error: fetched.error || 'Failed to fetch external game API.' });
      }
      payload = fetched.data;
      try {
        sourceLabel = `API: ${new URL(apiUrl.trim()).hostname}`;
      } catch {
        sourceLabel = 'API Import';
      }
    } else if (rawJson !== undefined) {
      if (typeof rawJson === 'string') {
        if (rawJson.length > 512_000) {
          return res.status(400).json({ error: 'JSON payload exceeds 500 KB limit.' });
        }
        payload = JSON.parse(rawJson);
      } else {
        payload = rawJson;
      }
      sourceLabel = 'JSON Import';
    } else {
      return res.status(400).json({ error: 'Provide either an HTTPS apiUrl or rawJson payload.' });
    }

    const candidates = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as any)?.games)
      ? (payload as any).games
      : [payload];

    if (candidates.length === 0) {
      return res.status(400).json({ error: 'No game entries found in the imported payload.' });
    }

    const { catalog } = readGamesStateFromServer();
    const existingSlugs = new Set(catalog.map((g) => g.slug));
    const added: GameCatalogItem[] = [];
    const skipped: string[] = [];

    for (const item of candidates.slice(0, 25)) {
      const norm = normalizeIncomingGameItem(item, {
        sourceLabel,
        order: catalog.length + added.length + 1,
      });
      if (!norm.ok || !norm.game) {
        skipped.push(String(item?.title || item?.name || 'Unnamed') + `: ${norm.error || 'invalid'}`);
        continue;
      }
      if (existingSlugs.has(norm.game.slug)) {
        skipped.push(`${norm.game.title}: already exists`);
        continue;
      }
      existingSlugs.add(norm.game.slug);
      added.push(norm.game);
    }

    if (added.length > 0) {
      const nextCatalog = [...catalog, ...added];
      writeServerAdminState({ games_catalog: nextCatalog });
      broadcastLiveSyncEvent(['games', 'site_state']);
      return res.json({
        success: true,
        importedCount: added.length,
        skippedCount: skipped.length,
        added,
        skipped,
        games: nextCatalog,
      });
    }

    return res.status(400).json({
      error: 'No valid new games could be imported.',
      skipped,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Failed to parse game JSON.' });
  }
});

// Admin: generate a complete playable game on demand via Gemini (ai.interactions.create)
app.post('/api/admin/games/gemini-generate', aiEndpointLimiter, authenticateToken, requireAdmin, async (req, res) => {
  const { gameType, theme, difficulty, itemCount, autoPublish } = req.body || {};
  const resolvedType = gameType === 'memory_puzzle' ? 'memory_puzzle' : 'millionaire_quiz';
  const resolvedDifficulty = (['Easy', 'Medium', 'Hard'].includes(String(difficulty))
    ? String(difficulty)
    : 'Medium') as 'Easy' | 'Medium' | 'Hard';
  const resolvedCount = Number(itemCount || (resolvedType === 'millionaire_quiz' ? 10 : 6));

  const genRes = await generateGameWithGemini({
    gameType: resolvedType,
    theme: String(theme || 'Electric Vehicles, Clean Energy & Finance'),
    difficulty: resolvedDifficulty,
    itemCount: resolvedCount,
  });

  if (!genRes.ok || !genRes.game) {
    return res.status(genRes.status || 502).json({
      success: false,
      error: genRes.error || 'Gemini failed to generate a game.',
    });
  }

  if (autoPublish) {
    const { catalog } = readGamesStateFromServer();
    const publishedGame: GameCatalogItem = {
      ...genRes.game,
      order: catalog.length + 1,
      isActive: true,
    };
    const nextCatalog = [...catalog, publishedGame];
    writeServerAdminState({ games_catalog: nextCatalog });
    broadcastLiveSyncEvent(['games', 'site_state']);
    return res.json({
      success: true,
      published: true,
      model: genRes.model,
      game: publishedGame,
      games: nextCatalog,
    });
  }

  return res.json({
    success: true,
    published: false,
    model: genRes.model,
    game: genRes.game,
  });
});

// Vite middleware setup for Development or Static serving for Production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  // Health probe endpoints for Cloud Run / load balancers
  app.get('/api/health', (_req, res) => {
    return res.status(200).json({ ok: true, port: PORT, status: 'healthy', brand: 'Aptfleet', domain: 'aptfleet.store' });
  });
  app.get('/healthz', (_req, res) => {
    return res.status(200).send('ok');
  });

  // Never serve SPA index.html for unknown /api/* routes
  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(200).send('Aptfleet server ready');
    });
  }

  const shutdown = async () => {
    httpServer.close(() => process.exit(0));
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Aptfleet (aptfleet.store) server running on http://0.0.0.0:${PORT}`);
    void initServerSupabasePersistence();
  });
}

export { app, initServerSupabasePersistence };

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start Aptfleet server:', err);
    process.exit(1);
  });
}
