import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Download,
  Printer,
  Terminal,
  Key,
  Mail,
  Database,
  ShieldCheck,
  Rocket,
  Wrench,
  Layers,
  Users,
  Activity,
  FolderTree,
  ArrowRight,
  RotateCcw,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  X,
  Lock,
  Globe,
  Bot,
  Flame,
} from 'lucide-react';
import { getMemorySessionToken } from '../lib/sessionMemory';

interface SmtpChannelInfo {
  label?: string;
  host: string;
  port: number;
  hasCredentials?: boolean;
  configured?: boolean;
  fromEmail?: string;
}

interface AdminReadmePageProps {
  onNavigateTab?: (tab: string, emailSubTab?: string) => void;
  smtpChannelsStatus?: {
    usersOtpSmtp?: SmtpChannelInfo;
    marketingContinuousSmtp?: SmtpChannelInfo;
  } | null;
  mongoDbStatus?: {
    configured?: boolean;
    connected?: boolean;
    supabaseUrl?: string;
    dbName?: string;
    mode?: string;
    latencyMs?: number | null;
  } | null;
  firebaseHostingConnected?: boolean;
  firebaseHostingProjectId?: string;
  onShowToast?: (message: string, type?: 'success' | 'error') => void;
}

type DocSectionId =
  | 'all'
  | 'overview'
  | 'setup'
  | 'env'
  | 'smtp'
  | 'database'
  | 'ai_domain'
  | 'firebase'
  | 'rbac'
  | 'operations'
  | 'api'
  | 'deploy'
  | 'security'
  | 'troubleshooting';

interface EnvVarDoc {
  name: string;
  group:
    | 'Security & Access'
    | 'Runtime & Server'
    | 'Supabase DB & Storage'
    | 'Multi-AI Providers'
    | 'Namecheap & Cloudflare'
    | 'Fallback SMTP';
  requirement: 'Required (Prod)' | 'Recommended (Prod)' | 'Optional';
  defaultVal: string;
  description: string;
}

const ENV_VARS: EnvVarDoc[] = [
  {
    name: 'ADMIN_ACCESS_PASSCODE',
    group: 'Security & Access',
    requirement: 'Recommended (Prod)',
    defaultVal: '(empty)',
    description: 'Dedicated passcode for signing into or claiming root Super-Admin access at /admin.',
  },
  {
    name: 'APEX_LEDGER_SECRET',
    group: 'Security & Access',
    requirement: 'Required (Prod)',
    defaultVal: 'Dev fallback',
    description: 'HMAC secret used by server.ts for signing ledger integrity records. Generate with openssl rand -hex 32.',
  },
  {
    name: 'LEDGER_HMAC_SECRET',
    group: 'Security & Access',
    requirement: 'Required (Prod)',
    defaultVal: 'Dev fallback',
    description: 'Distinct HMAC secret used by transactionValidator.ts to verify deposit records and prevent tampering.',
  },
  {
    name: 'ADMIN_ALERT_EMAIL',
    group: 'Security & Access',
    requirement: 'Optional',
    defaultVal: 'admin@aptfleet.store',
    description: 'Destination inbox for automated broadcast failure and SMTP incident alerts.',
  },
  {
    name: 'PORT',
    group: 'Runtime & Server',
    requirement: 'Optional',
    defaultVal: '3000',
    description: 'HTTP port Express binds to on 0.0.0.0.',
  },
  {
    name: 'NODE_ENV',
    group: 'Runtime & Server',
    requirement: 'Optional',
    defaultVal: 'development',
    description: 'Set to production when serving the compiled /dist bundle via npm run start.',
  },
  {
    name: 'DISABLE_HMR',
    group: 'Runtime & Server',
    requirement: 'Optional',
    defaultVal: 'false',
    description: 'Set to true in managed containers to disable Vite WebSocket HMR and file watching.',
  },
  {
    name: 'SUPABASE_URL',
    group: 'Supabase DB & Storage',
    requirement: 'Required (Prod)',
    defaultVal: 'https://bvzgmajasahgrytqaepi.supabase.co',
    description: 'Supabase REST, Auth & Storage endpoint used by @supabase/server and @supabase/supabase-js.',
  },
  {
    name: 'SUPABASE_PUBLISHABLE_KEY',
    group: 'Supabase DB & Storage',
    requirement: 'Required (Prod)',
    defaultVal: 'sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF',
    description: 'Supabase public publishable key (sb_publishable_...) safe for client authentication contexts.',
  },
  {
    name: 'SUPABASE_SECRET_KEY',
    group: 'Supabase DB & Storage',
    requirement: 'Required (Prod)',
    defaultVal: '(empty)',
    description: 'Server-only Supabase secret key (sb_secret_... or SUPABASE_SERVICE_ROLE_KEY alias). Strictly read from process.env; never exposed to browsers.',
  },
  {
    name: 'SUPABASE_JWKS_URL',
    group: 'Supabase DB & Storage',
    requirement: 'Recommended (Prod)',
    defaultVal: '<SUPABASE_URL>/auth/v1/.well-known/jwks.json',
    description: 'JWKS endpoint verified via jose for validating Supabase JWT bearer tokens.',
  },
  {
    name: 'VITE_SUPABASE_URL',
    group: 'Supabase DB & Storage',
    requirement: 'Optional',
    defaultVal: 'https://bvzgmajasahgrytqaepi.supabase.co',
    description: 'Public Supabase URL exposed to the Vite SPA bundle (non-secret client config).',
  },
  {
    name: 'VITE_SUPABASE_ANON_KEY',
    group: 'Supabase DB & Storage',
    requirement: 'Optional',
    defaultVal: '(publishable fallback)',
    description: 'Public Supabase anon/publishable key for client auth contexts (never place service/secret keys in VITE_* vars).',
  },
  {
    name: 'GEMINI_API_KEY',
    group: 'Multi-AI Providers',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Server-side Google Gemini API key powering the concierge chatbot, AI banners, and editorial tools.',
  },
  {
    name: 'ANTHROPIC_API_KEY',
    group: 'Multi-AI Providers',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Server-side Anthropic Claude Messages API key for primary or automatic fallback AI routing.',
  },
  {
    name: 'OPENAI_API_KEY',
    group: 'Multi-AI Providers',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Server-side OpenAI API key for GPT-4o / GPT-4o-mini / o3-mini AI orchestration.',
  },
  {
    name: 'CLOUDFLARE_ACCOUNT_ID',
    group: 'Namecheap & Cloudflare',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Cloudflare Account ID used by Cloudflare Connect for Pages, Workers, D1, KV, and R2 inspection/deploys.',
  },
  {
    name: 'CLOUDFLARE_API_TOKEN',
    group: 'Namecheap & Cloudflare',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Write-only scoped Cloudflare API Token (stored server-side only; never sent to browsers).',
  },
  {
    name: 'ALLOWED_ORIGINS',
    group: 'Namecheap & Cloudflare',
    requirement: 'Recommended (Prod)',
    defaultVal: 'https://aptfleet.store,https://www.aptfleet.store',
    description: 'Comma-separated HTTPS origins permitted across Cloud Run & Firebase Hosting rewrites (honors x-fh-requested-host).',
  },
  {
    name: 'FIREBASE_TOKEN',
    group: 'Namecheap & Cloudflare',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Optional CI/CLI token used when triggering automated firebase deploy --only hosting runs from Admin -> Firebase Deploy.',
  },
  {
    name: 'SMTP_HOST',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'Baseline fallback SMTP host (e.g., smtp.sendgrid.net, smtp.mailgun.org) when no runtime App SMTP is active.',
  },
  {
    name: 'SMTP_PORT',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: '587',
    description: 'SMTP relay port (465 for implicit TLS/SSL, 587 for STARTTLS).',
  },
  {
    name: 'SMTP_SECURE',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: 'false (true on 465)',
    description: 'Set to true for implicit SSL/TLS (465), false for STARTTLS (587).',
  },
  {
    name: 'SMTP_USER',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'SMTP username or provider API key identifier.',
  },
  {
    name: 'SMTP_PASS',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: '(empty)',
    description: 'SMTP password or app-specific password. Keep private in .env or secret manager.',
  },
  {
    name: 'SMTP_FROM',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: 'support@aptfleet.store',
    description: 'Default sender identity, e.g. "Aptfleet Support" <support@aptfleet.store>.',
  },
  {
    name: 'SMTP_ALLOW_SELF_SIGNED',
    group: 'Fallback SMTP',
    requirement: 'Optional',
    defaultVal: 'false',
    description: 'Keep false in production. TLS certificate verification is enforced unless set to true for staging relays.',
  },
];

const SAMPLE_ENV_TEMPLATE = `# Runtime
NODE_ENV=production
PORT=3000
ALLOWED_ORIGINS=https://aptfleet.store,https://www.aptfleet.store,https://optimal-bongo-ncf5x.web.app

# Security & Ledger Signing (generate with: openssl rand -hex 32)
ADMIN_ACCESS_PASSCODE=replace-with-strong-passcode
ADMIN_ALERT_EMAIL=admin@aptfleet.store
APEX_LEDGER_SECRET=replace-with-64-char-hex-secret
LEDGER_HMAC_SECRET=replace-with-different-64-char-hex-secret

# Supabase Database, Auth JWKS & Storage
SUPABASE_URL=https://bvzgmajasahgrytqaepi.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF
SUPABASE_SECRET_KEY=replace-with-supabase-secret-key
SUPABASE_JWKS_URL=https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json
VITE_SUPABASE_URL=https://bvzgmajasahgrytqaepi.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF

# Server-Side Multi-AI Providers
GEMINI_API_KEY=replace-with-gemini-api-key
ANTHROPIC_API_KEY=replace-with-anthropic-api-key
OPENAI_API_KEY=replace-with-openai-api-key

# Default Fallback SMTP (TLS verified by default)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM="Aptfleet Support" <support@aptfleet.store>
SMTP_ALLOW_SELF_SIGNED=false`;

const NGINX_SSE_SNIPPET = `location /api/live-sync/stream {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 3600s;
}`;

const SMOKE_CHECK_SNIPPET = `# 1. Verify root & www HTTPS endpoints return HTTP 200
curl -s -o /dev/null -w "%{http_code}\\n" https://aptfleet.store/
curl -s -o /dev/null -w "%{http_code}\\n" https://www.aptfleet.store/

# 2. Verify health & live-sync endpoints return JSON
curl -s https://aptfleet.store/api/health
curl -s https://aptfleet.store/api/live-sync/version

# 3. Confirm protected routes reject unauthenticated access (expect 401)
curl -s -o /dev/null -w "%{http_code}\\n" https://aptfleet.store/api/admin/database/status
curl -s -o /dev/null -w "%{http_code}\\n" -X POST https://aptfleet.store/api/withdrawals/requests`;

const SECURITY_CHECKLIST_ITEMS = [
  { id: 'hmac_secrets', label: 'Set unique 64-char hex APEX_LEDGER_SECRET & LEDGER_HMAC_SECRET in production env' },
  { id: 'supabase_keys', label: 'Configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY & SUPABASE_JWKS_URL in .env' },
  { id: 'supabase_schema', label: 'Apply generated supabase/schema.sql (12 aptfleet_* tables + RLS policies) in Supabase SQL Editor' },
  { id: 'firebase_rewrites', label: 'Sync firebase.json & .firebaserc (Cloud Run /api/** rewrite before ** SPA fallback) and verify /dist build' },
  { id: 'namecheap_cleanup', label: 'Remove conflicting Namecheap Parking Page / URL Redirect records on @ and www, then verify TXT + A/CNAME + SSL' },
  { id: 'admin_passcode', label: 'Configure strong ADMIN_ACCESS_PASSCODE and remove unused test admin accounts' },
  { id: 'smtp_tls', label: 'Keep SMTP_ALLOW_SELF_SIGNED unset or false to enforce TLS certificate verification' },
  { id: 'smtp_dns', label: 'Verify SPF, DKIM, and DMARC records on aptfleet.store for support@aptfleet.store & admin@aptfleet.store' },
  { id: 'smtp_test', label: 'Run live Test SMTP Connection on Users Management SMTP for OTP & withdrawal delivery' },
  { id: 'https_hsts', label: 'Enable HTTPS/TLS Full (Strict) termination on aptfleet.store & www.aptfleet.store and disable SSE proxy buffering' },
  { id: 'ai_quotas', label: 'Restrict GEMINI_API_KEY, ANTHROPIC_API_KEY & OPENAI_API_KEY billing quotas and verify daily limits' },
  { id: 'git_ignore', label: 'Verify .env and .apex_admin_state.json are excluded from Git commits and public backups' },
  { id: 'key_rotation', label: 'Schedule periodic rotation for admin passcodes, SMTP passwords, Cloudflare tokens, and AI keys' },
];

const PRIVILEGE_SCOPES = [
  { id: 'super_admin', label: 'Super-Admin', desc: 'Unrestricted access to Supabase DB/ZIP, AI & Domain Sync, feature toggles, and security policies.' },
  { id: 'manage_admins', label: 'Admin Team & Privileges', desc: 'Create/upgrade administrators, edit permissions, and revoke access.' },
  { id: 'manage_users', label: 'Users, Profiles & KYC', desc: 'Review user KYC, adjust vault balances, suspend/flag accounts, and view analytics.' },
  { id: 'manage_investments', label: 'Investments & Cron', desc: 'Manage staking pools, TSLA/APTF stock plans, ROI cron engine, and early maturity.' },
  { id: 'manage_withdrawals', label: 'Deposits & Withdrawals', desc: 'Approve manual deposits, review withdrawal payouts, and manage deposit policies.' },
  { id: 'manage_cars_store', label: 'Car Sales & Orders', desc: 'Manage vehicle inventory, MSRP, shipping rates, refund policy, won prizes, and coupons.' },
  { id: 'manage_site_cms', label: 'Site CMS & SEO', desc: 'Edit site settings, custom pages, nav menus, products, SEO/FAQs, webmaster & certificates.' },
  { id: 'manage_marketing', label: 'Promos, Mail & Blog', desc: 'Manage spin wheel, scratch cards, promo pop-up, AI banners, ad slots, blog, rewards & SMTP.' },
  { id: 'manage_fleet_ops', label: 'Fleet Bays & Ops AI', desc: 'Oversee service bays, Mobile Ranger dispatch, and AI Ops copilot.' },
];

const CANONICAL_PAGE_MAP = [
  { area: 'Database Setup, 12-Table Readiness, Sync Logs, CRUD & ZIP', tab: 'supabase_db', label: 'Database & ZIP' },
  { area: 'AI Providers & Domain Verification (Namecheap + Firebase TXT + SSL)', tab: 'ai_domain_sync', label: 'AI & Domain' },
  { area: 'Firebase Hosting Connect, Auto-Sync files, /dist Build & Deploy', tab: 'firebase_connect', label: 'Firebase Deploy' },
  { area: 'Branding, Logos, Meta Tags & FAQs', tab: 'seo_faq_cms', label: 'SEO & FAQs CMS' },
  { area: 'Google Analytics (G-/GT-/UA-) & Search Verification', tab: 'webmaster_verify', label: 'Webmaster Tools' },
  { area: 'Pay-Gated Digital Products, Private Uploads & AI Studio', tab: 'digital_products', label: 'Digital Products' },
  { area: 'Apps, APK / iOS / PC Uploads, Smart OS Popup & 15-Spin Rewards', tab: 'apps_manager', label: 'Apps & Software' },
  { area: 'Strategic Partners Slider, Reviews & Portfolio USD', tab: 'partners_cms', label: 'Partners CMS' },
  { area: 'Cloudflare API Connect, Edge Pages/Workers & wrangler.toml', tab: 'cloudflare_connect', label: 'Cloudflare Connect' },
  { area: 'Editorial Blog, Auto-Newsroom & 2-Link SEO Linking', tab: 'blog_rewards_cms', label: 'Blog CMS' },
  { area: 'AI Social Auto-Share & Anti-Duplicate Ledger', tab: 'social_auto_share', label: 'Social Auto-Share' },
  { area: 'Dwell Time & Social Share Reward Tiers', tab: 'engagement_rewards', label: 'Engagement Rewards' },
  { area: 'Spin Wheel Slices, Odds & Cost / Spin', tab: 'spins_cms', label: 'Spins & Rewards' },
  { area: 'Welcome Spin Auto Pop-Up Copy & Timing', tab: 'promo_popup_cms', label: 'Auto Promo Pop-Up' },
  { area: 'Per-User Verification Overrides & 20m OTP Policy', tab: 'users_mgmt', label: 'Users Mgmt' },
  { area: 'Master On/Off & Image Lightbox Switches', tab: 'feature_switches', label: 'Feature Toggles' },
  { area: 'Users Mgmt SMTP (support@aptfleet.store) & Bulk Broadcast Pool', tab: 'email_marketing', subTab: 'smtp', label: 'SMTP Config' },
  { area: 'Manual Deposit Approvals & Ledger Audits', tab: 'deposits_mgmt', label: 'Deposits Mgmt' },
  { area: 'Withdrawal Approvals & Atomic Refunds', tab: 'withdrawals_mgmt', label: 'Withdrawals Mgmt' },
  { area: 'Pages, Menus, Products & DB Exports', tab: 'site_editor', label: 'Site Editor CMS' },
];

const API_GROUPS = [
  {
    group: 'Supabase DB, Backups & ZIP',
    auth: 'Admin (super_admin)',
    routes: 'GET /api/admin/database/{status,logs,schema,export,storage-backups}, POST /api/admin/database/{config,sync,logs/clear,validate-migrations,verify-buckets,validate-rls}, GET/POST /api/admin/database/records/:table, DELETE /api/admin/database/records/:table/:id, GET /api/admin/project/export-zip',
  },
  {
    group: 'Multi-AI & Domain Verification',
    auth: 'Admin (super_admin)',
    routes: 'GET/POST /api/admin/ai-providers, POST /api/admin/ai-providers/test, GET /api/admin/domain/status, POST /api/admin/domain/{config,verify}',
  },
  {
    group: 'Firebase Connect, Auto-Sync & Deploy',
    auth: 'Admin (super_admin)',
    routes: 'GET /api/admin/firebase/status, POST /api/admin/firebase/{connect,config,sync,verify-sync,deploy,disconnect}',
  },
  {
    group: 'Auth, OTP & Overrides',
    auth: 'Public / Session / Admin',
    routes: 'POST /api/auth/{register,login,verify-email,resend-verification,forgot-password,reset-password,logout,admin/claim,admin/override-verification}, GET/POST /api/auth/security-policy, GET /api/auth/me',
  },
  {
    group: 'Digital Products Vault',
    auth: 'Public (Sanitized) / Paid / Admin',
    routes: 'GET /api/digital-products, GET /api/digital-products/my-vault, POST /api/digital-products/purchase, GET /api/digital-products/:id/{access,download}, POST /api/digital-products/:id/share, POST /api/admin/digital-products/{upload,upload-image,ai-generate}, GET /api/admin/digital-products/analytics, POST/PUT/DELETE /api/admin/digital-products(/:id)',
  },
  {
    group: 'Apps & Software Manager',
    auth: 'Public / User / Admin',
    routes: 'GET /api/apps, POST /api/apps/upload, POST/PUT/DELETE /api/apps(/:id), GET/POST /api/apps/popup-config, POST /api/apps/:id/{track-download,claim-reward}, GET /api/apps/analytics',
  },
  {
    group: 'Partners & Cloudflare',
    auth: 'Public / Admin',
    routes: 'GET/POST /api/partners, GET /api/cloudflare/status, POST /api/cloudflare/{connect,disconnect,config,deploy,wrangler-preview}',
  },
  {
    group: 'Real-Time Live Sync',
    auth: 'Public (non-PII)',
    routes: 'GET /api/health, GET /api/live-sync/version, GET /api/live-sync/stream (SSE)',
  },
  {
    group: 'Admin State & Docs',
    auth: 'Filtered / Admin',
    routes: 'GET /api/public/state, GET/POST /api/admin/state, GET /api/admin/readme',
  },
  {
    group: 'Deposits & Ledger',
    auth: 'User / Admin',
    routes: 'POST /api/deposits/requests, GET /api/deposits/requests/mine, GET /api/deposits/requests, POST /api/deposits/requests/:id/review, POST /api/deposits/record',
  },
  {
    group: 'Withdrawals (Verified Gate)',
    auth: 'User / Admin',
    routes: 'GET /api/withdrawals/requests/mine, POST /api/withdrawals/requests, GET /api/withdrawals/requests, POST /api/withdrawals/requests/:id/review',
  },
  {
    group: 'Wallet & Audits',
    auth: 'Self / Admin',
    routes: 'GET /api/wallet/:userId, POST /api/wallet/:userId/{consume,credit,adjust}, GET /api/security/transaction-audits',
  },
  {
    group: 'Investments & Cron',
    auth: 'Public / User / Admin',
    routes: 'GET /api/investments, POST /api/investments/{sync,:id/unstake,:id/claim,:id/force-mature}, GET /api/cron/status, POST /api/cron/trigger',
  },
  {
    group: 'Stocks, Streaks & Blog SEO',
    auth: 'User / Admin',
    routes: 'GET /api/stocks/holding, POST /api/stocks/{buy,sell}, GET/POST /api/streak/{config,checkin}, POST /api/engagement/claim, POST /api/blog/seo-internal-links',
  },
  {
    group: 'Promotions',
    auth: 'User / Admin',
    routes: 'GET/POST /api/promotions/spin-config, POST /api/promotions/{spin,scratch,activate-coupon,claim-welcome-spins}',
  },
  {
    group: 'Vehicles, Orders & Prizes',
    auth: 'Public / User / Admin',
    routes: 'GET/POST/PUT/DELETE /api/cars, GET/POST /api/orders, GET/POST/PUT/DELETE /api/won-prizes, POST /api/won-prizes/{:id/approve-shipment,pay-fees}, GET /api/tracking/:trackingNumber',
  },
  {
    group: 'Two-Channel Mailer',
    auth: 'Admin',
    routes: 'GET /api/mailer/{channels-status,state,logs}, POST /api/mailer/{test,send-campaign,asset-alert}, POST /api/mailer/broadcast/{start,pause,resume,cancel,rotate-smtp}',
  },
  {
    group: 'AI Social Auto-Share',
    auth: 'Admin',
    routes: 'GET/POST /api/social-auto-share/state, POST /api/social-auto-share/{config,ai-draft,run,share-one}, POST /api/social-auto-share/records/:id/mark-published, DELETE /api/social-auto-share/records/:id',
  },
  {
    group: 'Media, SEO & Verifications',
    auth: 'User / Admin',
    routes: 'POST /api/media/upload, GET /api/media/list, DELETE /api/media/delete, POST /api/seo/sync, GET/POST /api/verifications',
  },
];

const TROUBLESHOOTING_ITEMS = [
  {
    symptom: 'Supabase displays local_json_fallback mode',
    cause: 'SUPABASE_SECRET_KEY is unset in server env, or the 12 aptfleet_* tables have not yet been initialized.',
    resolution: 'Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, and SUPABASE_JWKS_URL in .env, run the SQL schema from Supabase & ZIP, and click Sync Now.',
  },
  {
    symptom: 'Verification OTP, newsletter, or withdrawal emails not arriving',
    cause: 'Users Management SMTP lacks live password, port/TLS setting mismatch, or aptfleet.store lacks SPF/DKIM.',
    resolution: 'Open Email Marketing -> SMTP Config (support@aptfleet.store), verify host/port/user/password, click Test SMTP, and inspect the Unified Dispatch Log.',
  },
  {
    symptom: 'AI provider test fails or falls back to deterministic copy',
    cause: 'GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY is unset or hit daily rate limits.',
    resolution: 'Add the provider key to server .env, adjust daily quotas or select an active fallback provider in Admin -> AI & Domain.',
  },
  {
    symptom: 'Domain verification warns on Parking Page IP or missing Firebase TXT',
    cause: 'Default Namecheap Parking Page A/Redirect records on @ or www are conflicting with 199.36.158.100 or Firebase Hosting TXT verification.',
    resolution: 'Open Namecheap -> Domain List -> Manage next to aptfleet.store -> Advanced DNS, delete Parking Page / URL Redirect records, publish A (199.36.158.100), CNAME (www), and Firebase TXT, then click Verify Live DNS & SSL.',
  },
  {
    symptom: 'Firebase Deploy shows CLI login or token required',
    cause: 'Local container does not have a logged-in firebase CLI session or FIREBASE_TOKEN configured.',
    resolution: 'Connect & auto-sync firebase.json/.firebaserc in Admin -> Firebase Deploy, build /dist cleanly, then set FIREBASE_TOKEN in server env or run firebase deploy --only hosting from your workstation.',
  },
  {
    symptom: 'SMTP SELF_SIGNED_CERT_IN_CHAIN error',
    cause: 'Private or staging mail relay presents a self-signed TLS certificate.',
    resolution: 'Install a valid CA certificate (recommended). For staging/private relays only, set SMTP_ALLOW_SELF_SIGNED=true and restart the server.',
  },
  {
    symptom: 'Bulk broadcast paused on paused_conditions',
    cause: 'Enabled Bulk SMTP relays hit per-cycle/daily limits or lack credentials while live mode is required.',
    resolution: 'Check unmet condition alerts inside Email Marketing, enable/add Bulk relays, or wait for cooldown auto-resume.',
  },
  {
    symptom: 'Live updates feel delayed across browsers',
    cause: 'Reverse proxy or CDN is buffering the /api/live-sync/stream SSE connection.',
    resolution: 'Disable proxy buffering (proxy_buffering off;) for /api/live-sync/stream. Clients still reconcile automatically every 12 seconds via /api/live-sync/version.',
  },
  {
    symptom: 'TypeScript or Vite build fails after changes',
    cause: 'Missing import, syntax typo, or strict type mismatch.',
    resolution: 'Run npm run lint (tsc --noEmit) to view exact file/line diagnostics, fix issues, then run npm run build.',
  },
];

const NAV_SECTIONS: { id: DocSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'All Sections', icon: BookOpen },
  { id: 'overview', label: 'Overview & Structure', icon: FolderTree },
  { id: 'setup', label: 'Setup & Scripts', icon: Terminal },
  { id: 'env', label: 'Env Variables', icon: Key },
  { id: 'smtp', label: 'Two-Channel SMTP', icon: Mail },
  { id: 'database', label: 'Database Setup & ZIP', icon: Database },
  { id: 'ai_domain', label: 'AI & Domain Verify', icon: Globe },
  { id: 'firebase', label: 'Firebase Deploy', icon: Flame },
  { id: 'rbac', label: 'Admin & RBAC', icon: Users },
  { id: 'operations', label: 'Operations Runbook', icon: Layers },
  { id: 'api', label: 'API & Live Sync', icon: Activity },
  { id: 'deploy', label: 'Deployment Guide', icon: Rocket },
  { id: 'security', label: 'Security Checklist', icon: ShieldCheck },
  { id: 'troubleshooting', label: 'Troubleshooting', icon: Wrench },
];

const CHECKLIST_STORAGE_KEY = 'aptfleet_admin_readme_checklist_v2';

export const AdminReadmePage: React.FC<AdminReadmePageProps> = ({
  onNavigateTab,
  smtpChannelsStatus,
  mongoDbStatus: supabaseStatus,
  firebaseHostingConnected = false,
  firebaseHostingProjectId = 'optimal-bongo-ncf5x',
  onShowToast,
}) => {
  const [viewMode, setViewMode] = useState<'guide' | 'raw'>('guide');
  const [activeSection, setActiveSection] = useState<DocSectionId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [rawMarkdown, setRawMarkdown] = useState<string>('');
  const [rawMeta, setRawMeta] = useState<{ bytes?: number; updatedAt?: string } | null>(null);
  const [loadingRaw, setLoadingRaw] = useState(false);
  const [rawError, setRawError] = useState<string | null>(null);

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedItems]);

  const fetchRawReadme = useCallback(async (force = false): Promise<string | null> => {
    if (rawMarkdown && !force) return rawMarkdown;
    setLoadingRaw(true);
    setRawError(null);
    try {
      const token = getMemorySessionToken();
      const res = await fetch('/api/admin/readme', {
        method: 'GET',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `Unable to load README.md (HTTP ${res.status})`);
      }
      const data = await res.json();
      const content = String(data?.content || '');
      setRawMarkdown(content);
      setRawMeta({ bytes: data?.bytes, updatedAt: data?.updatedAt });
      return content;
    } catch (err: any) {
      setRawError(err?.message || 'Failed to fetch README.md from server.');
      return null;
    } finally {
      setLoadingRaw(false);
    }
  }, [rawMarkdown]);

  useEffect(() => {
    if (viewMode === 'raw' && !rawMarkdown && !loadingRaw) {
      void fetchRawReadme(false);
    }
  }, [viewMode, rawMarkdown, loadingRaw, fetchRawReadme]);

  const handleCopy = async (id: string, text: string, label = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onShowToast?.(label, 'success');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      onShowToast?.('Clipboard copy failed in this browser context.', 'error');
    }
  };

  const handleDownloadReadme = async () => {
    const content = (await fetchRawReadme(false)) || `# Aptfleet (aptfleet.store) — README\n\nOpen /README.md in the project root folder for the full Markdown source.\n`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'README.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onShowToast?.('Downloaded README.md documentation file.', 'success');
  };

  const q = searchQuery.trim().toLowerCase();

  const matchesSection = (id: Exclude<DocSectionId, 'all'>, keywords: string) => {
    if (activeSection !== 'all' && activeSection !== id) return false;
    if (!q) return true;
    return keywords.toLowerCase().includes(q);
  };

  const filteredEnvVars = useMemo(() => {
    if (!q) return ENV_VARS;
    return ENV_VARS.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.group.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.requirement.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredTroubleshooting = useMemo(() => {
    if (!q) return TROUBLESHOOTING_ITEMS;
    return TROUBLESHOOTING_ITEMS.filter(
      (t) =>
        t.symptom.toLowerCase().includes(q) ||
        t.cause.toLowerCase().includes(q) ||
        t.resolution.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredApiGroups = useMemo(() => {
    if (!q) return API_GROUPS;
    return API_GROUPS.filter(
      (g) =>
        g.group.toLowerCase().includes(q) ||
        g.routes.toLowerCase().includes(q) ||
        g.auth.toLowerCase().includes(q)
    );
  }, [q]);

  const checklistCompleted = useMemo(
    () => SECURITY_CHECKLIST_ITEMS.filter((i) => checkedItems[i.id]).length,
    [checkedItems]
  );
  const checklistPct = Math.round((checklistCompleted / SECURITY_CHECKLIST_ITEMS.length) * 100);

  const usersSmtpLive = Boolean(
    smtpChannelsStatus?.usersOtpSmtp?.hasCredentials ?? smtpChannelsStatus?.usersOtpSmtp?.configured
  );
  const bulkSmtpLive = Boolean(
    smtpChannelsStatus?.marketingContinuousSmtp?.hasCredentials ??
      smtpChannelsStatus?.marketingContinuousSmtp?.configured
  );

  const showOverview = matchesSection(
    'overview',
    'overview architecture tech stack folder structure aptfleet react vite tailwind express supabase jose jszip nodemailer genai claude openai port 3000 server.ts'
  );
  const showSetup = matchesSection(
    'setup',
    'setup install prerequisites node 22 npm run dev build start lint preview clean openssl rand hex secret local quickstart supabase sql'
  );
  const showEnv =
    (activeSection === 'all' || activeSection === 'env') &&
    (!q || filteredEnvVars.length > 0 || 'env environment variables dotenv template .env.example supabase gemini anthropic openai namecheap'.includes(q));
  const showSmtp = matchesSection(
    'smtp',
    'smtp email two-channel isolation support@aptfleet.store admin@aptfleet.store users management otp verification password reset welcome newsletter deposit withdrawal roi maturity shipment alert bulk marketing broadcast pool rotation cooldown tls spf dkim dmarc'
  );
  const showDatabase = matchesSection(
    'database',
    'supabase database storage buckets auto sync table crud explorer sql schema json export project zip archive bundler v2.4.0 local json fallback cloudflare'
  );
  const showAiDomain = matchesSection(
    'ai_domain',
    'ai providers gemini claude anthropic openai gpt namecheap dns verification ssl tls https aptfleet.store www.aptfleet.store a record cname mx spf dmarc firebase txt'
  );
  const showFirebase = matchesSection(
    'firebase',
    'firebase hosting connect auto sync deploy firebase.json .firebaserc cloud run aptfleet-api us-central1 dist optimal-bongo-ncf5x'
  );
  const showRbac = matchesSection(
    'rbac',
    'admin access login passcode claim rbac roles privileges isolation switch to user super_admin manage_admins manage_users manage_investments manage_withdrawals manage_cars_store manage_site_cms manage_marketing manage_fleet_ops lockout session timeout idle'
  );
  const showOperations = matchesSection(
    'operations',
    'operations runbook deposits usdt btc xrp doge trx tron wire cashapp zelle gateways approve reject atomic refund cron roi maturity canonical page map seo webmaster google analytics blog internal linking 2 links engagement spins 10 free 15 spins apk ios exe popup partners verification 20m otp override feature toggles pulse badges'
  );
  const showApi =
    (activeSection === 'all' || activeSection === 'api') &&
    (!q ||
      filteredApiGroups.length > 0 ||
      'api rest endpoints live sync sse server-sent events broadcastchannel polling version stream export-zip ai-providers domain firebase'.includes(q));
  const showDeploy = matchesSection(
    'deploy',
    'deploy deployment production docker cloud run vps nginx reverse proxy buffering sse https tls full strict smoke test curl port 3000 aptfleet.store www.aptfleet.store firebase hosting'
  );
  const showSecurity = matchesSection(
    'security',
    'security hardening checklist scrypt hmac token session rate limit xss sqli escapehtml sanitizeurl tls supabase rls jwks pre-launch compliance rotation'
  );
  const showTroubleshooting =
    (activeSection === 'all' || activeSection === 'troubleshooting') &&
    (!q || filteredTroubleshooting.length > 0 || 'troubleshooting error fix supabase otp self_signed_cert paused_conditions namecheap dns ai port 3000 firebase'.includes(q));

  const anyVisible =
    showOverview ||
    showSetup ||
    showEnv ||
    showSmtp ||
    showDatabase ||
    showAiDomain ||
    showFirebase ||
    showRbac ||
    showOperations ||
    showApi ||
    showDeploy ||
    showSecurity ||
    showTroubleshooting;

  const CodeBlock: React.FC<{ id: string; code: string; label?: string }> = ({ id, code, label }) => (
    <div className="rounded-2xl bg-black/80 border border-zinc-800 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-900/90 border-b border-zinc-800 text-[10px] font-mono text-zinc-400">
        <span className="uppercase tracking-wider">{label || 'Command'}</span>
        <button
          type="button"
          onClick={() => void handleCopy(id, code, `${label || 'Snippet'} copied to clipboard.`)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition cursor-pointer"
        >
          {copiedId === id ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 text-[11px] sm:text-xs font-mono text-zinc-200 overflow-x-auto leading-relaxed whitespace-pre">
        {code}
      </pre>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top Documentation Header */}
      <div className="p-4 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading font-black text-lg sm:text-xl text-white">
                  Aptfleet Operations Guide &amp; README
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 font-mono text-[10px] text-cyan-300">
                  v2.4.0 · aptfleet.store
                </span>
              </div>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Complete setup, environment variables, Supabase DB &amp; Storage, Project ZIP bundling, Multi-AI orchestration, Namecheap DNS/SSL sync, two-channel SMTP (<code className="text-zinc-300">support@aptfleet.store</code>), and security hardening synced with <code className="text-zinc-300">/README.md</code>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex rounded-xl bg-zinc-900 border border-zinc-800 p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('guide')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'guide'
                    ? 'bg-cyan-500 text-black font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Interactive</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('raw')}
                className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  viewMode === 'raw'
                    ? 'bg-cyan-500 text-black font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Raw MD</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleDownloadReadme()}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Download .md</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Live Environment Readiness Strip (non-secret indicators) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5 pt-2 border-t border-zinc-800/80 text-xs">
          <button
            type="button"
            onClick={() => onNavigateTab?.('email_marketing', 'smtp')}
            className="p-3 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-cyan-500/40 text-left flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">Users Mgmt SMTP</span>
              <span className="font-mono text-[11px] text-white truncate block">
                {smtpChannelsStatus?.usersOtpSmtp?.host && smtpChannelsStatus.usersOtpSmtp.host !== 'unconfigured'
                  ? `${smtpChannelsStatus.usersOtpSmtp.host}:${smtpChannelsStatus.usersOtpSmtp.port}`
                  : 'support@aptfleet.store (Setup)'}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 ${
                usersSmtpLive
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {usersSmtpLive ? 'LIVE' : 'SETUP'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.('email_marketing', 'smtp')}
            className="p-3 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 text-left flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">Bulk Marketing Pool</span>
              <span className="font-mono text-[11px] text-white truncate block">
                {smtpChannelsStatus?.marketingContinuousSmtp?.host &&
                smtpChannelsStatus.marketingContinuousSmtp.host !== 'unconfigured'
                  ? `${smtpChannelsStatus.marketingContinuousSmtp.host}:${smtpChannelsStatus.marketingContinuousSmtp.port}`
                  : 'Optional Pool'}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 ${
                bulkSmtpLive
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400'
              }`}
            >
              {bulkSmtpLive ? 'LIVE' : 'IDLE'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.('ai_domain_sync')}
            className="p-3 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-purple-500/40 text-left flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">Domain Verification</span>
              <span className="font-mono text-[11px] text-white truncate block">
                aptfleet.store · Namecheap
              </span>
            </div>
            <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 bg-cyan-500/15 border-cyan-500/40 text-cyan-300">
              DNS/SSL
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.('firebase_connect')}
            className="p-3 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-orange-500/40 text-left flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">Firebase Hosting</span>
              <span className="font-mono text-[11px] text-white truncate block">
                {firebaseHostingProjectId} · Auto-Sync
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 ${
                firebaseHostingConnected
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-orange-500/15 border-orange-500/40 text-orange-300'
              }`}
            >
              {firebaseHostingConnected ? 'CONNECTED' : 'SETUP'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab?.('supabase_db')}
            className="p-3 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 text-left flex items-center justify-between gap-2 transition cursor-pointer"
          >
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase text-zinc-400 block">Database Setup</span>
              <span className="font-mono text-[11px] text-white truncate block">
                {supabaseStatus?.connected
                  ? `Supabase Live (${supabaseStatus.latencyMs ?? 0}ms)`
                  : 'Local JSON Fallback'}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border shrink-0 ${
                supabaseStatus?.connected
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              }`}
            >
              {supabaseStatus?.connected ? 'SUPABASE' : 'JSON'}
            </span>
          </button>
        </div>

        {/* Search Input (Interactive mode) */}
        {viewMode === 'guide' && (
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documentation, env variables (e.g. SUPABASE_URL, GEMINI_API_KEY, SMTP_HOST), API routes, or error fixes..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-cyan-500/60 focus:outline-none text-xs sm:text-sm text-white placeholder:text-zinc-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* RAW MARKDOWN MODE */}
      {viewMode === 'raw' ? (
        <div className="p-4 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div className="text-xs text-zinc-400 font-mono">
              <span className="text-white font-bold">README.md</span>
              {rawMeta?.bytes ? ` • ${(rawMeta.bytes / 1024).toFixed(1)} KB` : ''}
              {rawMeta?.updatedAt ? ` • Updated ${new Date(rawMeta.updatedAt).toLocaleString()}` : ''}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void fetchRawReadme(true)}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRaw ? 'animate-spin' : ''}`} />
                <span>Reload</span>
              </button>
              <button
                type="button"
                disabled={!rawMarkdown}
                onClick={() => void handleCopy('raw_readme', rawMarkdown, 'Full README.md copied to clipboard.')}
                className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === 'raw_readme' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'raw_readme' ? 'Copied!' : 'Copy All'}</span>
              </button>
            </div>
          </div>

          {loadingRaw ? (
            <div className="p-10 text-center text-xs text-zinc-400 font-mono">Loading /README.md from server...</div>
          ) : rawError ? (
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{rawError}</span>
            </div>
          ) : (
            <pre className="p-4 rounded-2xl bg-black/80 border border-zinc-800 text-[11px] sm:text-xs font-mono text-zinc-200 overflow-x-auto max-h-[70vh] overflow-y-auto leading-relaxed whitespace-pre-wrap break-words">
              {rawMarkdown}
            </pre>
          )}
        </div>
      ) : (
        /* INTERACTIVE GUIDE MODE */
        <div className="flex flex-col lg:flex-row gap-5 sm:gap-6 items-start">
          {/* Mobile Horizontal Section Rail */}
          <div className="w-full lg:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {NAV_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-black font-bold'
                      : 'bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Sticky Sidebar TOC */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-6 p-3 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-1 shadow-xl">
            <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
              Documentation Sections
            </div>
            {NAV_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-cyan-400' : 'text-zinc-500'}`} />
                  <span className="truncate">{sec.label}</span>
                </button>
              );
            })}
            <div className="mt-3 pt-3 border-t border-zinc-800 px-3 pb-1 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                <span>Launch Checklist</span>
                <span className="text-emerald-400 font-bold">{checklistPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className={`h-full bg-emerald-500 transition-all duration-300 ${
                    [
                      'w-0',
                      'w-[9%]',
                      'w-[18%]',
                      'w-[27%]',
                      'w-[36%]',
                      'w-[45%]',
                      'w-[55%]',
                      'w-[64%]',
                      'w-[73%]',
                      'w-[82%]',
                      'w-[91%]',
                      'w-full',
                    ][Math.min(11, Math.max(0, checklistCompleted))]
                  }`}
                />
              </div>
            </div>
          </aside>

          {/* Main Content Column */}
          <div className="flex-1 min-w-0 w-full space-y-5 sm:space-y-6">
            {!anyVisible && (
              <div className="p-10 rounded-3xl bg-zinc-950 border border-zinc-800 text-center space-y-3">
                <Search className="w-8 h-8 text-zinc-600 mx-auto" />
                <p className="text-sm text-zinc-300 font-semibold">
                  No documentation matches &ldquo;{searchQuery}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveSection('all');
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {/* 1. OVERVIEW & ARCHITECTURE */}
            {showOverview && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <FolderTree className="w-5 h-5 text-cyan-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    1. Overview, Stack &amp; Folder Structure
                  </h4>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  <strong>Aptfleet</strong> (<code className="text-cyan-300">https://aptfleet.store</code>, v2.4.0) runs as a unified full-stack TypeScript application powered by{' '}
                  <code className="text-cyan-300">server.ts</code> on port <code className="text-cyan-300">3000</code>. In development it mounts Vite 8 middleware alongside Express 4 APIs; in production it serves the compiled{' '}
                  <code className="text-zinc-200">/dist</code> bundle, REST endpoints, SSE live-sync streams, and uploaded media.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {[
                    { k: 'Frontend', v: 'React 19, TypeScript, Vite 8, Tailwind CSS v4, Recharts, Motion, jsPDF' },
                    { k: 'Backend', v: 'Node.js >=22, Express 4 (server.ts), TSX (dev) / Node native TS (prod)' },
                    { k: 'Supabase DB & Storage', v: '@supabase/server + @supabase/supabase-js + jose JWKS (12 aptfleet_* tables + buckets)' },
                    { k: 'Multi-AI Engine', v: 'Gemini (@google/genai), Anthropic Claude & OpenAI GPT with per-feature switches' },
                    { k: 'Email Engine', v: 'Nodemailer v10 — isolated Users Mgmt SMTP (support@aptfleet.store) vs Bulk Pool' },
                    { k: 'Domain & ZIP Bundler', v: 'Dual-host Namecheap DNS/SSL verifier (aptfleet.store & www) & full project ZIP bundler' },
                  ].map((item) => (
                    <div key={item.k} className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold block">{item.k}</span>
                      <span className="text-zinc-300 leading-snug block">{item.v}</span>
                    </div>
                  ))}
                </div>

                <CodeBlock
                  id="folder_tree"
                  label="Repository Layout"
                  code={`├── README.md                     # Primary Aptfleet project & operations documentation
├── firebase.json                 # Auto-synced Firebase Hosting & Cloud Run (/api/**) rewrites
├── .firebaserc                   # Auto-synced Firebase project alias (optimal-bongo-ncf5x)
├── index.html                    # Auto-synced SEO, canonical & OpenGraph metadata
├── .apex_admin_state.json        # Atomic file persistence across all admin & public pages
├── .env.example                  # Environment variable template (no secrets)
├── server.ts                     # Unified Express API, cron engine & SSE live sync
├── public/                       # Static assets, certificates & /uploads media
└── src/
    ├── context/                  # AppContext (SSE live sync), Language, Theme
    ├── components/               # Storefront UI, AdminDatabaseSupabaseManager, AdminAiAndDomainManager, AdminFirebaseHostingManager
    ├── lib/                      # supabase, firebase, sanitizeUrl, invoicePdf, sessionMemory
    └── server/                   # supabase, firebaseHosting, aiOrchestrator, domainSync, projectZipBundler, auth, mailer, security`}
                />
              </section>
            )}

            {/* 2. LOCAL SETUP & SCRIPTS */}
            {showSetup && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <Terminal className="w-5 h-5 text-emerald-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    2. Prerequisites, Local Setup &amp; Scripts
                  </h4>
                </div>
                <p className="text-xs text-zinc-400">
                  Requires <strong className="text-white">Node.js &gt;= 22.0.0</strong> and npm &gt;= 10. Copy{' '}
                  <code className="text-zinc-200">.env.example</code> to <code className="text-zinc-200">.env</code> and provision your Supabase schema before production rollout.
                </p>

                <CodeBlock
                  id="setup_cmds"
                  label="Quickstart Setup"
                  code={`# 1. Install dependencies
npm install

# 2. Copy environment template (never commit .env)
cp .env.example .env

# 3. Generate unique 64-char HMAC secrets & admin passcode
openssl rand -hex 32
openssl rand -hex 32
openssl rand -base64 24

# 4. Run full-stack dev server on http://localhost:3000
npm run dev`}
                />

                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-xs min-w-[520px]">
                    <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800">
                      <tr>
                        <th className="p-3">Script</th>
                        <th className="p-3">Command</th>
                        <th className="p-3">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {[
                        ['npm run dev', 'tsx server.ts', 'Unified Express + Vite dev server on port 3000'],
                        ['npm run lint', 'tsc --noEmit', 'Strict TypeScript check across client and server'],
                        ['npm run build', 'vite build', 'Compile optimized production frontend bundle into /dist'],
                        ['npm run start', 'node server.ts', 'Run production server serving /dist and /api/*'],
                        ['npm run preview', 'vite preview', 'Preview built static frontend bundle locally'],
                        ['npm run clean', 'rm -rf dist server.js', 'Remove compiled build artifacts'],
                      ].map(([script, cmd, purpose]) => (
                        <tr key={script} className="hover:bg-zinc-900/40">
                          <td className="p-3 font-mono font-bold text-emerald-300 whitespace-nowrap">{script}</td>
                          <td className="p-3 font-mono text-zinc-300 whitespace-nowrap">{cmd}</td>
                          <td className="p-3 text-zinc-400">{purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 3. ENVIRONMENT VARIABLES */}
            {showEnv && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Key className="w-5 h-5 text-amber-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      3. Environment Variables Reference
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {filteredEnvVars.length} of {ENV_VARS.length} variables • Server-side only
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    All secrets (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `SMTP_PASS`, `CLOUDFLARE_API_TOKEN`) remain strictly server-side in <code className="font-mono">.env</code> or your secret manager. Never prefix secrets with <code className="font-mono">VITE_</code>.
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-xs min-w-[680px]">
                    <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800">
                      <tr>
                        <th className="p-3">Variable</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Default</th>
                        <th className="p-3">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {filteredEnvVars.map((env) => (
                        <tr key={env.name} className="hover:bg-zinc-900/40">
                          <td className="p-3 font-mono font-bold text-white whitespace-nowrap">{env.name}</td>
                          <td className="p-3 text-zinc-400 whitespace-nowrap">{env.group}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${
                                env.requirement === 'Required (Prod)'
                                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                  : env.requirement === 'Recommended (Prod)'
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {env.requirement}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-zinc-400 whitespace-nowrap">{env.defaultVal}</td>
                          <td className="p-3 text-zinc-300 leading-snug">{env.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <CodeBlock id="env_template" label="Sample .env Template (Placeholders Only)" code={SAMPLE_ENV_TEMPLATE} />
              </section>
            )}

            {/* 4. TWO-CHANNEL SMTP */}
            {showSmtp && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-5 h-5 text-cyan-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      4. Two-Channel Isolated SMTP Architecture
                    </h4>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('email_marketing', 'smtp')}
                      className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-[11px] font-bold flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>Open SMTP Config</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-cyan-950/15 border border-cyan-500/35 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-bold text-sm text-white">Users Management SMTP</span>
                      <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-mono text-[9px] font-bold">
                        support@aptfleet.store
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-zinc-300 list-disc pl-4 leading-relaxed">
                      <li>6-digit Email Verification OTPs (signup, login, resend)</li>
                      <li>Password Reset 6-digit OTPs &amp; Registration Welcomes</li>
                      <li>Member &amp; subscriber newsletters (<code className="text-cyan-300">all_users</code>, <code className="text-cyan-300">plaid_members</code>, <code className="text-cyan-300">newsletter_subscribers</code>)</li>
                      <li>Deposit confirmation receipts &amp; withdrawal review alerts</li>
                      <li>Automated ROI investment maturity settlements &amp; shipment tracking updates</li>
                      <li>Admin delivery failure alerts routed to <code className="text-cyan-300">admin@aptfleet.store</code></li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-950/15 border border-amber-500/35 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-bold text-sm text-white">Bulk Marketing Broadcast Pool</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[9px] font-bold">
                        marketing_continuous
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-zinc-300 list-disc pl-4 leading-relaxed">
                      <li>External &amp; imported lead campaigns (<code className="text-amber-300">non_broadcasted_imported</code>, <code className="text-amber-300">all_imported</code>, <code className="text-amber-300">external_leads</code>)</li>
                      <li>Multi-relay round-robin rotation &amp; per-cycle send caps</li>
                      <li>Daily quota enforcement per SMTP relay</li>
                      <li>Automatic failover on 421/429/45x rate-limit responses</li>
                      <li>Full-pool cooldown windows &amp; auto-resume</li>
                      <li>Never blocks or degrades signed-up member OTP/transactional mail</li>
                    </ul>
                  </div>
                </div>
              </section>
            )}

            {/* 5. SUPABASE DATABASE, STORAGE & PROJECT ZIP EXPORT */}
            {showDatabase && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Database className="w-5 h-5 text-emerald-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      5. Supabase Database, Storage &amp; Project ZIP Export
                    </h4>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('supabase_db')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>Open Supabase &amp; ZIP Panel</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-emerald-950/15 border border-emerald-500/30 space-y-2">
                    <span className="font-heading font-bold text-sm text-emerald-300 block">
                      Supabase PostgreSQL + JWKS Auth (@supabase/server)
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      <strong>12 Normalized Tables:</strong> <code className="text-zinc-200">aptfleet_site_state</code>, <code className="text-zinc-200">aptfleet_users</code>, <code className="text-zinc-200">aptfleet_sessions</code>, <code className="text-zinc-200">aptfleet_deposit_requests</code>, <code className="text-zinc-200">aptfleet_deposit_records</code>, <code className="text-zinc-200">aptfleet_transaction_audits</code>, <code className="text-zinc-200">aptfleet_investments</code>, <code className="text-zinc-200">aptfleet_investment_activities</code>, <code className="text-zinc-200">aptfleet_blog_posts</code>, <code className="text-zinc-200">aptfleet_won_prizes</code>, <code className="text-zinc-200">aptfleet_newsletter_subscribers</code>, and <code className="text-zinc-200">aptfleet_ai_logs</code>.
                    </p>
                    <p className="text-zinc-400 leading-relaxed">
                      <strong>Live Monitor &amp; CRUD:</strong> Inspect latency, sync logs, auto-sync intervals, and add/edit/delete records inside <strong>Supabase &amp; ZIP</strong>. Falls back cleanly to <code className="text-zinc-200">.apex_admin_state.json</code> when offline.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-cyan-950/15 border border-cyan-500/30 space-y-2">
                    <span className="font-heading font-bold text-sm text-cyan-300 block">
                      Storage Backups, SQL/JSON Export &amp; Project ZIP (v2.4.0)
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      <strong>Supabase Storage:</strong> Uploaded assets and database snapshots sync to <code className="text-zinc-200">aptfleet-media</code> and <code className="text-zinc-200">aptfleet-backups</code> buckets when <code className="text-zinc-200">SUPABASE_SECRET_KEY</code> is set.
                    </p>
                    <p className="text-zinc-400 leading-relaxed">
                      <strong>One-Click Archives:</strong> Download sanitized database exports (<code className="text-zinc-200">.json</code> or <code className="text-zinc-200">.sql</code>) or bundle the entire codebase + <code className="text-zinc-200">README.md</code> + <code className="text-zinc-200">supabase/schema.sql</code> + redacted DB snapshot into a downloadable ZIP archive (secrets excluded).
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 6. MULTI-AI ORCHESTRATOR & NAMECHEAP DOMAIN SYNC */}
            {showAiDomain && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Bot className="w-5 h-5 text-purple-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      6. Multi-AI Orchestrator &amp; Namecheap Domain Sync (aptfleet.store)
                    </h4>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('ai_domain_sync')}
                      className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 text-[11px] font-bold flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>Open AI &amp; Domain Sync</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <span className="font-heading font-bold text-sm text-purple-300 block">
                      Multi-AI Providers (Gemini, Claude &amp; OpenAI)
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      Configure active &amp; fallback AI providers, select default models, tune global brand tone, adjust daily limits, toggle individual AI capabilities (Chatbot, Diagnostics, Promo Banners, Copywriter, Auto-Blog, Engagement, Digital Vault Studio), and inspect live AI inference logs.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <span className="font-heading font-bold text-sm text-cyan-300 block">
                      Namecheap DNS, Firebase TXT &amp; Dual-Host HTTPS/SSL Sync
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      Remove conflicting Namecheap default Parking Page / URL Redirect records on <code className="text-zinc-200">@</code> and <code className="text-zinc-200">www</code>, publish <code className="text-zinc-200">A (199.36.158.100)</code>, <code className="text-zinc-200">CNAME (www)</code>, <code className="text-zinc-200">MX</code>, <code className="text-zinc-200">SPF</code>, <code className="text-zinc-200">_dmarc</code>, and Firebase verification <code className="text-zinc-200">TXT</code> records, then verify live DNS conflicts, TLS port 443 certificates, and HTTPS reachability across both <code className="text-zinc-200">aptfleet.store</code> and <code className="text-zinc-200">www.aptfleet.store</code>. Saving automatically updates <code className="text-zinc-200">index.html</code> canonical meta, <code className="text-zinc-200">firebase.json</code>, and <code className="text-zinc-200">.apex_admin_state.json</code>.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 6b. FIREBASE CONNECT, AUTO-SYNC & DEPLOY */}
            {showFirebase && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Flame className="w-5 h-5 text-orange-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      Firebase Connect, Auto-Sync &amp; Hosting Deploy ({firebaseHostingProjectId})
                    </h4>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('firebase_connect')}
                      className="px-3 py-1.5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-200 text-[11px] font-bold flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>Open Firebase Deploy Panel</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <span className="font-heading font-bold text-sm text-orange-300 block">
                      Persistent Auto-Sync Across Config &amp; SEO Files
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      Connecting or updating Firebase Hosting settings or Domain Verification automatically writes <code className="text-zinc-200">/firebase.json</code> (Cloud Run <code className="text-zinc-200">aptfleet-api</code> rewrites for <code className="text-zinc-200">/api/**</code> before <code className="text-zinc-200">**</code> SPA fallback), <code className="text-zinc-200">/.firebaserc</code>, <code className="text-zinc-200">/index.html</code> canonical tags, and <code className="text-zinc-200">/.apex_admin_state.json</code> while broadcasting SSE updates to every open page.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
                    <span className="font-heading font-bold text-sm text-emerald-300 block">
                      One-Click Build /dist &amp; Deploy Hosting
                    </span>
                    <p className="text-zinc-300 leading-relaxed">
                      Trigger <code className="text-zinc-200">npm run build</code> to verify <code className="text-zinc-200">/dist</code> readiness or run <code className="text-zinc-200">firebase deploy --only hosting --project {firebaseHostingProjectId}</code> directly from <strong>Firebase Deploy</strong> (with <code className="text-zinc-200">FIREBASE_TOKEN</code> or CLI login). Centralized sync replaces scattered per-tab sync buttons across Admin.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 7. ADMIN ACCESS & RBAC */}
            {showRbac && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-rose-400 shrink-0" />
                    <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                      7. First-Time Admin Access &amp; RBAC Privileges
                    </h4>
                  </div>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('admins_mgmt')}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-bold flex items-center gap-1 w-fit cursor-pointer"
                    >
                      <span>Manage Admin Team</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Admins sign in at <code className="text-zinc-200">/admin</code> with their account credentials and{' '}
                  <code className="text-zinc-200">ADMIN_ACCESS_PASSCODE</code> (or complete initial bootstrapping via{' '}
                  <code className="text-zinc-200">POST /api/auth/admin/claim</code>). Repeated failed attempts trigger
                  automated lockout (default 15 minutes, adjustable 5–120 minutes). Every authenticated admin can view this documentation page.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 text-xs">
                  {PRIVILEGE_SCOPES.map((scope) => (
                    <div key={scope.id} className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                      <code className="text-[10px] font-mono font-bold text-amber-300 block">{scope.id}</code>
                      <span className="font-semibold text-white block">{scope.label}</span>
                      <p className="text-[11px] text-zinc-400 leading-snug">{scope.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 8. OPERATIONS RUNBOOK */}
            {showOperations && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <Layers className="w-5 h-5 text-purple-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    8. Daily Operations &amp; Canonical Page Map
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                    <span className="font-bold text-emerald-300 block">10 Signup Spins &amp; 20-Min OTP Benefit Gate</span>
                    <p className="text-zinc-400 leading-relaxed">
                      Every new signup receives <strong>10 free spins</strong> (+ referral bonus) without mandatory signup verification. Unverified users see an automatic <strong>20-minute OTP mini popup</strong> when requesting rewards, withdrawals, won-vehicle shipments, or order tracking.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                    <span className="font-bold text-cyan-300 block">Fleet Status Pulse Badges &amp; Apps OS Popups</span>
                    <p className="text-zinc-400 leading-relaxed">
                      Vehicle status badges across fleet, rental, sales, and shipment views feature subtle CSS pulse animations respecting <code className="text-zinc-200">prefers-reduced-motion</code>. Device-aware OS popups serve Android, iOS, and PC installers.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1.5">
                    <span className="font-bold text-amber-300 block">Pay-Gated Digital Vault (30 Releases)</span>
                    <p className="text-zinc-400 leading-relaxed">
                      Downloadable manuals, CAN DBCs, PPF vectors, software utilities &amp; tax kits remain confined in <code className="text-zinc-200">/private_digital_files/</code> outside <code className="text-zinc-200">/public</code> until verified wallet purchase.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-mono uppercase text-zinc-400 font-bold">
                    Single-Source-of-Truth Quick Jump Directory
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {CANONICAL_PAGE_MAP.map((row) => (
                      <div
                        key={row.area}
                        className="p-2.5 px-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-zinc-300 truncate">{row.area}</span>
                        {onNavigateTab ? (
                          <button
                            type="button"
                            onClick={() => onNavigateTab(row.tab, row.subTab)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-black text-amber-300 font-semibold text-[10px] whitespace-nowrap shrink-0 transition cursor-pointer"
                          >
                            {row.label} →
                          </button>
                        ) : (
                          <span className="font-mono text-[10px] text-amber-300 whitespace-nowrap">{row.label}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 9. API & LIVE SYNC */}
            {showApi && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <Activity className="w-5 h-5 text-cyan-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    9. Real-Time Live Sync &amp; API Reference
                  </h4>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Changes sync automatically across open admin and customer tabs via four layers:{' '}
                  <strong className="text-zinc-200">1)</strong> Server-Sent Events (<code className="text-cyan-300">/api/live-sync/stream</code>),{' '}
                  <strong className="text-zinc-200">2)</strong> browser <code className="text-zinc-200">BroadcastChannel</code>,{' '}
                  <strong className="text-zinc-200">3)</strong> tab focus/visibility checks, and{' '}
                  <strong className="text-zinc-200">4)</strong> 12-second fallback polling (<code className="text-cyan-300">/api/live-sync/version</code>).
                  Public state responses strictly omit private slices (<code className="text-zinc-300">withdrawalRequests</code>, SMTP profiles, secrets).
                </p>

                <div className="overflow-x-auto rounded-2xl border border-zinc-800">
                  <table className="w-full text-left text-xs min-w-[600px]">
                    <thead className="bg-zinc-900 text-zinc-400 font-mono text-[10px] uppercase border-b border-zinc-800">
                      <tr>
                        <th className="p-3">Group</th>
                        <th className="p-3">Auth</th>
                        <th className="p-3">Key Endpoints</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {filteredApiGroups.map((g) => (
                        <tr key={g.group} className="hover:bg-zinc-900/40">
                          <td className="p-3 font-semibold text-white whitespace-nowrap">{g.group}</td>
                          <td className="p-3 font-mono text-[10px] text-amber-300 whitespace-nowrap">{g.auth}</td>
                          <td className="p-3 font-mono text-[11px] text-zinc-300 break-words">{g.routes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* 10. DEPLOYMENT GUIDE */}
            {showDeploy && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <Rocket className="w-5 h-5 text-red-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    10. Production Deployment Guide (aptfleet.store)
                  </h4>
                </div>
                <CodeBlock
                  id="prod_build"
                  label="Firebase Hosting + Cloud Run Deploy"
                  code={`npm ci
npm run lint        # confirm 0 TypeScript errors
npm run build       # builds optimized assets into /dist
npx firebase deploy --only hosting --project optimal-bongo-ncf5x`}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-zinc-300">
                  <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                    <span className="font-bold text-white block">Cloud Run Backend &amp; Firebase Rewrites</span>
                    <p className="text-zinc-400 leading-relaxed">
                      Deploy <code className="text-zinc-200">server.ts</code> on Cloud Run (<code className="text-zinc-200">aptfleet-api</code> in <code className="text-zinc-200">us-central1</code>) with <code className="text-zinc-200">ALLOWED_ORIGINS</code> set and secrets injected via Cloud Run env vars. Ensure <code className="text-zinc-200">/api/**</code> rewrites appear before <code className="text-zinc-200">** → /index.html</code> in <code className="text-zinc-200">firebase.json</code>.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-1">
                    <span className="font-bold text-white block">Durable Supabase &amp; Namecheap Cutover</span>
                    <p className="text-zinc-400 leading-relaxed">
                      Configure <code className="text-zinc-200">SUPABASE_URL</code>, <code className="text-zinc-200">SUPABASE_PUBLISHABLE_KEY</code>, <code className="text-zinc-200">SUPABASE_SECRET_KEY</code>, and <code className="text-zinc-200">SUPABASE_JWKS_URL</code>, then map <code className="text-zinc-200">aptfleet.store</code> &amp; <code className="text-zinc-200">www.aptfleet.store</code> in Namecheap Advanced DNS after clearing default Parking Page records.
                    </p>
                  </div>
                </div>
                <CodeBlock id="nginx_sse" label="Nginx Reverse Proxy (Disable SSE Buffering)" code={NGINX_SSE_SNIPPET} />
                <CodeBlock id="smoke_checks" label="Post-Deployment Smoke Checks" code={SMOKE_CHECK_SNIPPET} />
              </section>
            )}

            {/* 11. SECURITY CHECKLIST */}
            {showSecurity && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                        11. Security Hardening &amp; Pre-Launch Checklist
                      </h4>
                      <p className="text-[11px] text-zinc-400">
                        Progress saves locally in your browser ({checklistCompleted}/{SECURITY_CHECKLIST_ITEMS.length} completed).
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckedItems({})}
                    className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5 w-fit cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Checks</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {[
                    'Salted scryptSync (64-byte) password hashing + brute-force lockout',
                    'Synchronized session & HttpOnly cookie TTL + sliding idle expiry + JWKS',
                    'Strict server env secret isolation & redaction in exports / Project ZIP',
                    'HMAC-signed deposit records & single atomic withdrawal refunds',
                    'HTML escaping, SQL table/key allowlists, SSRF & path-traversal defenses',
                    'Rate limiters across auth, public writes, AI & binary uploads',
                  ].map((defense) => (
                    <div
                      key={defense}
                      className="p-2.5 px-3 rounded-xl bg-emerald-950/15 border border-emerald-500/30 text-emerald-200 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="leading-snug">{defense}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  {SECURITY_CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(checkedItems[item.id]);
                    return (
                      <label
                        key={item.id}
                        className={`p-3 rounded-xl border flex items-start gap-3 text-xs cursor-pointer transition ${
                          checked
                            ? 'bg-emerald-950/20 border-emerald-500/40 text-zinc-200'
                            : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700 text-zinc-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCheckedItems((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="mt-0.5 accent-emerald-500 w-4 h-4 shrink-0 cursor-pointer"
                        />
                        <span className={checked ? 'line-through text-zinc-400' : ''}>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 12. TROUBLESHOOTING */}
            {showTroubleshooting && (
              <section className="p-5 sm:p-6 rounded-3xl bg-zinc-950 border border-zinc-800 space-y-4 shadow-xl">
                <div className="flex items-center gap-2.5 border-b border-zinc-800 pb-3">
                  <Wrench className="w-5 h-5 text-amber-400 shrink-0" />
                  <h4 className="font-heading font-bold text-base sm:text-lg text-white">
                    12. Troubleshooting &amp; Maintenance
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {filteredTroubleshooting.map((item) => (
                    <div
                      key={item.symptom}
                      className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2"
                    >
                      <p className="font-bold text-white flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{item.symptom}</span>
                      </p>
                      <p className="text-zinc-400">
                        <strong className="text-zinc-300">Cause:</strong> {item.cause}
                      </p>
                      <p className="text-emerald-200/90 leading-relaxed">
                        <strong className="text-emerald-400">Fix:</strong> {item.resolution}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
