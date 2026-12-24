# Aptfleet (`aptfleet.store`) — Platform Documentation & Operations Guide

> **Version `2.4.0`** · Full-stack electric vehicle fleet hub for certified high-voltage service bays, 3M vinyl wraps & custom accessories, fleet rentals, EV direct sales, fleet yield staking & automated ROI settlements, TSLA/APTF stock tracking, spin & scratch promotions, two-channel isolated SMTP communications (`support@aptfleet.store` & `admin@aptfleet.store`), Multi-AI orchestration (Gemini, Claude, OpenAI), Namecheap DNS verification & dual-host HTTPS/SSL synchronization (`https://aptfleet.store` & `https://www.aptfleet.store`), and **Supabase** cloud persistence + storage backups.

---

## Table of Contents

1. [Overview & Core Capabilities](#1-overview--core-capabilities)
2. [Tech Stack & Architecture](#2-tech-stack--architecture)
3. [Project Folder Structure](#3-project-folder-structure)
4. [Prerequisites & Local Setup](#4-prerequisites--local-setup)
5. [Environment Variables Reference](#5-environment-variables-reference)
6. [Two-Channel SMTP Email Architecture](#6-two-channel-smtp-email-architecture)
7. [Supabase Database, Storage & Project ZIP Export](#7-supabase-database-storage--project-zip-export)
8. [Multi-AI Orchestration & Namecheap Domain Sync](#8-multi-ai-orchestration--namecheap-domain-sync)
9. [First-Time Admin Access & RBAC](#9-first-time-admin-access--rbac)
10. [Admin Management & Operations Guide](#10-admin-management--operations-guide)
11. [Real-Time Live Sync Engine](#11-real-time-live-sync-engine)
12. [API Reference Summary](#12-api-reference-summary)
13. [Production Deployment Guide](#13-production-deployment-guide)
14. [Security Hardening & Compliance Checklist](#14-security-hardening--compliance-checklist)
15. [Troubleshooting & Maintenance](#15-troubleshooting--maintenance)

---

## 1. Overview & Core Capabilities

### Customer & Member Portal (`https://aptfleet.store`)
- **Vehicle Sales & Orders**: Browse electric vehicle inventory, filter by model, inspect specifications, view pulse-animated vehicle status badges across fleet views, calculate nationwide shipping, apply promo coupons, and track order status with PDF invoices (`jspdf`).
- **Service Bays & Custom Studio**: Book high-voltage diagnostics, maintenance, mobile ranger visits, ceramic PPF, and 3M vinyl wrap configurations.
- **Rental Fleet, Accessories Shop & Pay-Gated Digital Products Vault**: Reserve fleet vehicles, purchase EV hardware, or unlock **30 high-demand niche digital products** across 6 categories (**EV Manuals & PDFs**, **Diagnostics & CAN Tools**, **Software & Utilities**, **Wraps & PPF Vectors**, **Fleet & Yield Calculators**, and **TSLA & Crypto Tax Kits**). Storefront cards include custom cover artwork + blueprint spec slides, fullscreen **Image Lightbox**, **Related Products**, **3–5 Star Ratings & Reviews**, and **Social Share** tracking. All download URLs, private uploaded files (`/private_digital_files/`), and license keys remain strictly hidden until verified payment, then unlock permanently inside the signed-in **User Dashboard → Digital Vault Downloads**.
- **Fleet Yield Investments & Stock Hub**: Stake into managed yield pools with automated maturity payouts, interactive Recharts ROI visualizations, live activity feed, and TSLA / APTF stock holding controls.
- **Strategic Partners Showcase & Category Page**: Homepage animated marquee displaying institutional EV/financial partners plus a dedicated **Partners** category view featuring partner bios, star ratings, recommendations, and portfolio allocations.
- **Promotions, Welcome Spins & Gamification**: Newly registered members receive **10 free signup spins** (plus referrer bonus spins) credited upon signup, daily check-in streak rewards, probability-weighted Spin Wheel, multi-tier Scratch Cards, referral hub, loyalty tiers, engagement rewards, and won-vehicle fee activation/shipment tracking.
- **Apps Category & Smart OS Download Popups**: Browse & download official **Android (.apk)**, **iOS (.ipa / .mobileconfig)**, and **Desktop PC (.exe / .dmg / .msi / .zip)** builds with step-by-step setup guides and reward claims.
- **Non-Mandatory Signup Email Verification & 20-Minute Benefit-Gate OTP Mini Popup**: Members finish signing up immediately without blocking, then complete a 6-digit email OTP (20-minute TTL) when unlocking gated benefits (daily rewards, engagement earnings, withdrawals, free vehicle shipments, or order tracking).
- **Member Vault & Treasury**: Multi-currency balances (`USD`, `USDT`, `BTC`, `XRP`, `DOGE`, `TRX`, `BNB`), manual cold-vault deposit requests (`USDT TRC-20`, `BTC SegWit`, `XRP Ledger`, `DOGE Mainnet`, `TRX Mainnet`, plus admin-toggleable `Bank Wire`, `CashApp`, and `Zelle`) with QR scan cards, verified deposit balance reconciliation, and withdrawal requests with automated email notifications.
- **Content, Verification & Support**: Editorial EV blog/newsroom (with automated InsideEVs feed sync and **2 contextual SEO internal links per post**), fullscreen **Image Lightbox** galleries, compliance certificates viewer, searchable FAQs, multilingual translation support (`en`, `es`, `fr`, `de`), dark/light/blue themes, newsletter subscription, and multi-provider AI concierge assistant.

### Executive Operations Suite (`/admin` — Strictly Isolated View)
- **Strict Admin / User Isolation**: While signed in as an administrator, customer storefront pages, navigation menus, and user modals stay locked off; admins switch views only after logging out or clicking **Switch to User**.
- Role-based admin portal with 9 granular privilege scopes, hardened **absolute + idle session & cookie expiration** (`sessionTimeoutMinutes` & `sessionIdleTimeoutMinutes`), and real-time SSE synchronization across open tabs.
- Dedicated single-purpose management screens:
  - **Supabase Database, Storage & Project ZIP (`supabase_db`)**: Real-time Supabase connection monitor, sync log viewer, allowlisted `aptfleet_*` table CRUD explorer, Storage bucket sync & JSON snapshot backups, live Supabase SQL schema inspector, one-click database export (`.json` + `.sql`), auto-sync interval configuration, and **one-click full Project ZIP Bundler (`v2.4.0`)** containing `README.md`, `supabase/schema.sql`, `.env.example`, source code, and sanitized DB snapshot.
  - **AI Providers & `aptfleet.store` DNS/SSL (`ai_domain_sync`)**: Configure primary & fallback AI providers (**Google Gemini**, **Anthropic Claude**, **OpenAI GPT**, plus deterministic fallback), models, max tokens, daily request caps, system tone, per-feature toggles, live connection test, and activity logs — paired with **Namecheap DNS & Dual-Host HTTPS/SSL Verification** (`A`, `CNAME`, `MX`, `SPF`, `DMARC`, TLS port 443 cert validity, and HTTPS reachability across both `https://aptfleet.store` and `https://www.aptfleet.store`).
  - **Users, Profiles, KYC & Per-User Email Verification Overrides** (`Verify Now`, `Waive Gate`, `Send 20m OTP`, `Revoke`)
  - **Digital Products & AI Manager**, **Apps & Software Manager**, **Partners CMS**, **Cloudflare Connect**
  - **Manual Deposit Approvals, Transaction Audits & Withdrawal Approvals (with atomic vault refund)**
  - **Investments, Pools & Automated ROI Cron Engine + Stock Hub Manager**
  - **Car Sales, Won Prizes, Shipping, Refund Policy, Orders & Coupons**
  - **Two-Channel Multi-SMTP Email Marketing (`support@aptfleet.store` & `admin@aptfleet.store`) & Push Notifications Hub**
  - **Site Editor CMS, SEO & FAQs CMS, Webmaster Verification, Blog CMS, AI Social Auto-Share, Spins & Scratch CMS, AI Promotional Banners, Ad Slots, Certificates, Visitor Analytics, Platform Feature Toggles & Interactive Docs (`AdminReadmePage`)**

---

## 2. Tech Stack & Architecture

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons, Recharts, Motion (`motion/react`), jsPDF, QRCode, Canvas Confetti |
| **Backend** | Node.js `>= 22.0.0`, Express 4 (`server.ts`), TSX runtime (dev) / Node native TypeScript execution (`node server.ts` prod) |
| **Realtime Sync** | Server-Sent Events (`/api/live-sync/stream`), browser `BroadcastChannel`, visibility/focus refresh, and `/api/live-sync/version` fallback polling |
| **Database & Storage** | **Supabase** via `@supabase/server`, `@supabase/supabase-js`, and `jose` JWKS verification (`12` normalized `aptfleet_*` tables + Storage media/backup buckets), with automatic local JSON fallback when offline |
| **Auth & OAuth** | Salted `scryptSync` sessions + `HttpOnly` cookies + optional Firebase Google Sign-In popup (`firebase-applet-config.json`) + Supabase JWT/JWKS verification |
| **Domain & Bundling** | Node `dns` + `tls` + `https` dual-host DNS/SSL verifier (`aptfleet.store` & `www.aptfleet.store` via Namecheap DNS) and `jszip` full-project ZIP bundler |
| **Email Engine** | Nodemailer v10 with strict two-channel isolation (`users_otp` via `support@aptfleet.store` vs `marketing_continuous` multi-relay pool) |
| **AI Services** | Server-side Multi-AI orchestrator (`@google/genai` Gemini, Anthropic Claude Messages API, OpenAI Chat Completions) behind rate-limited `/api/*` proxy routes |

### Server Entry & Port Model
- Both development and production run through a single Express entry point (`server.ts`) bound to **`0.0.0.0:3000`** (or `process.env.PORT`).
- In development (`npm run dev`), Express mounts Vite in middleware mode for unified SPA + API serving.
- In production (`npm run build && npm run start`), Express serves the pre-built static bundle from `/dist` alongside all `/api/*` endpoints, SSE streams, and uploaded media under `/public/uploads`.

---

## 3. Project Folder Structure

```text
.
├── README.md                     # Primary project & operations documentation (synced to Admin Docs & ZIP export)
├── security_spec.md              # Data invariants & adversarial security checklist
├── walkthrough.md                # Security summary & verification walkthrough
├── package.json                  # Scripts, dependencies, version 2.4.0, Node >=22 engine requirement
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite 8 + React + Tailwind v4 configuration
├── eslint.config.mjs             # ESLint configuration
├── metadata.json                 # Platform manifest & server-side capabilities
├── index.html                    # HTML entry point, theme bootstrap, OpenGraph & Schema.org meta (aptfleet.store)
├── .env.example                  # Environment variable template (no secrets)
├── firebase-applet-config.json   # Optional Google Sign-In OAuth client config
├── server.ts                     # Unified Express backend, API routes, cron engine & SSE live sync
├── public/                       # Static assets, logos, promos, /digital-products covers, /uploads, /apps-files
├── private_digital_files/        # Pay-gated private downloadable files (excluded from Git & static serving)
└── src/
    ├── main.tsx                  # React root bootstrap
    ├── App.tsx                   # Top-level routing & shell
    ├── index.css                 # Tailwind v4 global styles, theme tokens & badge pulse animations
    ├── types/index.ts            # Shared TypeScript interfaces & domain models
    ├── context/                  # AppContext (state + SSE live sync), LanguageContext, ThemeContext
    ├── data/                     # mockData.ts, marketplaceCatalog.ts & digitalProducts.ts
    ├── i18n/translations.ts      # Multilingual translation dictionaries
    ├── lib/                      # Client helpers (supabase, firebase auth popup, sanitizeUrl, invoicePdf, sessionMemory)
    ├── components/               # Storefront UI & Admin modules (AdminDatabaseSupabaseManager, AdminAiAndDomainManager, etc.)
    └── server/                   # Server-only modules:
        ├── supabase.ts           # @supabase/server + @supabase/supabase-js + jose JWKS + SQL schema + Storage backups
        ├── aiOrchestrator.ts     # Multi-AI router (Gemini, Claude, OpenAI) + quotas & activity logs
        ├── domainSync.ts         # Live dual-host DNS, TLS & HTTPS verification for aptfleet.store & www.aptfleet.store
        ├── projectZipBundler.ts  # Full project & sanitized DB ZIP archive generator (v2.4.0)
        ├── auth.ts               # scrypt hashing, session tokens, 6-digit OTPs, lockout & RBAC
        ├── broadcastEngine.ts    # Multi-SMTP pool rotation, cooldowns, lead separation & failure tracking
        ├── digitalProducts.ts    # Pay-gated digital downloads, private storage confinement & AI covers/copy
        ├── mailer.ts             # Two-channel Nodemailer engine & Aptfleet HTML email templates
        ├── security.ts           # Rate limiters, media upload validation, HTML escaping & sanitization
        ├── transactionValidator.ts # HMAC-signed verified deposit ledger & reconciliation
        ├── geminiHelper.ts       # Server-side Gemini API utility
        └── insideEvsAutoBlog.ts  # Automated EV newsroom fetcher & formatter
```

---

## 4. Prerequisites & Local Setup

### Prerequisites
- **Node.js `>= 22.0.0`** (verify with `node -v`)
- **npm `>= 10`** (included with Node.js 22)
- A **Supabase project** (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`) for durable PostgreSQL database & Storage persistence
- An active **SMTP relay** (for live OTP, transactional, and newsletter delivery from `support@aptfleet.store` / `admin@aptfleet.store`; without credentials the engine safely queues emails in simulation mode)
- Optional: **Gemini**, **Anthropic Claude**, or **OpenAI** API keys for AI concierge, banner generation, and editorial features
- Access to **Namecheap → Domain List → Manage next to `aptfleet.store` → Advanced DNS** for configuring `A`, `CNAME`, `MX`, `TXT` SPF, and `_dmarc` records

### Step-by-Step Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create your local environment file**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and populate your private credentials (see [Section 5](#5-environment-variables-reference)). Never commit `.env` to version control.

3. **Initialize Supabase tables & Storage buckets**
   - Open your Supabase SQL Editor and run the schema generated in **Admin → Supabase & ZIP → SQL Schema** (or `GET /api/admin/database/schema`) to provision the 12 `aptfleet_*` tables and RLS policies.
   - Create Storage buckets `aptfleet-media` and `aptfleet-backups` (or allow `supabase.ts` / Admin Sync to upload snapshots and mirrored assets using `SUPABASE_SECRET_KEY`).

4. **Generate strong HMAC & admin secrets**
   ```bash
   # Generate two distinct 64-character hex secrets for ledger signing
   openssl rand -hex 32
   openssl rand -hex 32

   # Generate a strong admin passcode
   openssl rand -base64 24
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```
   The unified frontend and API server runs on `http://localhost:3000`.

6. **Run TypeScript & production build checks**
   ```bash
   npm run lint    # Runs tsc --noEmit (strict type checking)
   npm run build   # Builds optimized production assets into /dist
   npm run start   # Runs production Express server via node server.ts
   ```

### Available npm Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `tsx server.ts` | Start full-stack dev server with Vite middleware on port 3000 |
| `npm run build` | `vite build` | Compile and bundle frontend assets into `/dist` |
| `npm run start` | `node server.ts` | Serve production `/dist` bundle and Express APIs |
| `npm run lint` | `tsc --noEmit` | Validate TypeScript types across client and server |
| `npm run preview` | `vite preview` | Preview built static frontend bundle locally |
| `npm run clean` | `rm -rf dist server.js` | Remove compiled build outputs |

---

## 5. Environment Variables Reference

All private keys and credentials stay **server-side only** in `.env` (or your hosting provider's secret manager). Never hardcode secrets in source code, store secret keys in JSON state files, or expose private keys to the browser.

### Core Security & Access

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `ADMIN_ACCESS_PASSCODE` | Recommended (Prod) | *(empty)* | Dedicated passcode for authenticating or claiming root Super-Admin access via `/admin`. |
| `APEX_LEDGER_SECRET` | **Required (Prod)** | Dev fallback | HMAC secret used by `server.ts` for signing ledger integrity records. Use a 32+ byte random hex string. |
| `LEDGER_HMAC_SECRET` | **Required (Prod)** | Dev fallback | HMAC secret used by `src/server/transactionValidator.ts` to verify deposit records and prevent tampering. |
| `ADMIN_ALERT_EMAIL` | Optional | `admin@aptfleet.store` | Destination email for automated broadcast delivery failure & SMTP incident alerts. |

### Server & Runtime

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Optional | `3000` | HTTP port Express binds to (`0.0.0.0`). |
| `NODE_ENV` | Optional | `development` | Set to `production` when serving the compiled `/dist` bundle. |
| `DISABLE_HMR` | Optional | `false` | Set to `true` in managed container environments to disable Vite WebSocket HMR & file watching. |

### Supabase Database, Auth & Storage

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `SUPABASE_URL` | **Required (Prod)** | `https://bvzgmajasahgrytqaepi.supabase.co` | Supabase project REST/Auth/Storage endpoint URL. |
| `SUPABASE_PUBLISHABLE_KEY` | **Required (Prod)** | `sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF` | Supabase public/publishable client key (`sb_publishable_...`) safe for client context. |
| `SUPABASE_SECRET_KEY` | **Required (Prod)** | *(empty)* | **Server-only** Supabase service/secret key (`sb_secret_...`). Read strictly from `process.env`; never sent to browsers or saved in runtime state files. |
| `SUPABASE_JWKS_URL` | Recommended | `<SUPABASE_URL>/auth/v1/.well-known/jwks.json` | JWKS endpoint verified via `jose` (`createRemoteJWKSet`) for validating Supabase user JWTs. |

### Multi-AI Orchestration & Auth

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | *(empty)* | Server-side Google Gemini API key powering the concierge chatbot, AI banners, digital product studio, and blog tools. |
| `ANTHROPIC_API_KEY` | Optional | *(empty)* | Server-side Anthropic Claude API key for primary or automatic fallback inference. |
| `OPENAI_API_KEY` | Optional | *(empty)* | Server-side OpenAI API key for GPT models (`gpt-4o-mini`, `gpt-4o`, `o3-mini`). |
| `FIREBASE_API_KEY` | Optional | Config fallback | Optional override for Google Sign-In OAuth verification on the server. |
| `GOOGLE_OAUTH_CLIENT_ID` | Optional | *(empty)* | Public Google OAuth 2.0 Web Client ID (`*.apps.googleusercontent.com`) when Google Sign-In is enabled. |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Optional (Prod) | *(empty)* | **Server-only** Google OAuth Client Secret. Keep in Vercel Environment Variables and never commit to code. |
| `COOKIE_CROSS_SITE` | Optional | `false` | Set to `true` only if serving inside a cross-site iframe. Standalone HTTPS domains (Vercel) automatically use `HttpOnly; Secure; SameSite=Lax`. |

### Cloudflare Edge

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `CLOUDFLARE_ACCOUNT_ID` | Optional | *(empty)* | Cloudflare Account ID for Pages/Workers/D1/KV/R2 status & deployment via Admin Cloudflare Connect. |
| `CLOUDFLARE_API_TOKEN` | Optional | *(empty)* | Write-only scoped Cloudflare API token (`Pages:Edit`, `Workers:Edit`, `D1:Edit`, `R2:Edit`). |

### Default Fallback SMTP Variables

> SMTP profiles can also be created, edited, rotated, and tested live inside **Admin Dashboard -> Email Marketing -> SMTP Config**. Environment variables serve as the baseline fallback for the Users Management SMTP channel when no live runtime profile is active.

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `SMTP_HOST` | Optional | *(empty)* | SMTP server hostname (e.g., `smtp.sendgrid.net`, `smtp.mailgun.org`, `mail.aptfleet.store`). |
| `SMTP_PORT` | Optional | `587` | SMTP port (`465` for implicit TLS/SSL, `587` for STARTTLS). |
| `SMTP_SECURE` | Optional | `false` (`true` on 465) | Set to `true` for SSL/TLS (`465`), `false` for STARTTLS (`587`). |
| `SMTP_USER` | Optional | *(empty)* | SMTP authentication username or API key identifier. |
| `SMTP_PASS` | Optional | *(empty)* | SMTP password or provider app password. Never enter masked values (`•••`). |
| `SMTP_FROM` | Optional | `support@aptfleet.store` | Default sender address (format: `support@aptfleet.store` or `"Aptfleet" <support@aptfleet.store>`). |
| `SMTP_ALLOW_SELF_SIGNED` | Optional | `false` | **Keep `false` in production.** TLS certificate validation (`rejectUnauthorized: true`) is enforced by default. |

### Sample `.env` Template

```env
# Runtime
NODE_ENV=production
PORT=3000

# Security & Ledger Signing (replace with openssl rand -hex 32 outputs)
ADMIN_ACCESS_PASSCODE=replace-with-strong-passcode
ADMIN_ALERT_EMAIL=admin@aptfleet.store
APEX_LEDGER_SECRET=replace-with-64-char-hex-secret
LEDGER_HMAC_SECRET=replace-with-different-64-char-hex-secret

# Supabase (Database, Auth JWKS & Storage)
SUPABASE_URL=https://bvzgmajasahgrytqaepi.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF
SUPABASE_SECRET_KEY=replace-with-supabase-secret-key
SUPABASE_JWKS_URL=https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json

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
SMTP_ALLOW_SELF_SIGNED=false
```

---

## 6. Two-Channel SMTP Email Architecture

The platform enforces **strict two-channel SMTP isolation** so external marketing broadcasts and throttling never disrupt critical member or operational emails.

| Channel | Internal ID | Default Identity | Emails Routed Through This Channel |
| :--- | :--- | :--- | :--- |
| **Users Management SMTP** | `users_otp` | `support@aptfleet.store` / `admin@aptfleet.store` | • 6-digit Email Verification OTPs (signup, login, resend)<br>• Password Reset 6-digit OTP codes<br>• Registration welcome emails<br>• Newsletters & member campaigns (`all_users`, `plaid_members`, `newsletter_subscribers`, `all_registered_and_subscribers`)<br>• Deposit confirmation alerts<br>• Withdrawal request, approval & rejection/refund alerts<br>• Automated ROI investment maturity settlements<br>• Won-vehicle shipment & tracking updates<br>• Live asset target alerts & admin failure incident alerts |
| **Bulk Marketing Broadcast SMTP Pool** | `marketing_continuous` | Configured per pool relay | • External & imported lead marketing campaigns (`non_broadcasted_imported`, `all_imported`, `external_leads`, `custom_list` / explicit `poolType: "bulk"`)<br>• Automatic per-relay send limits per cycle<br>• Daily quota caps, round-robin rotation & failover on 421/429/45x rate limits<br>• Full-pool cooldown windows & auto-resume |

### Best Practices for Email Deliverability on `aptfleet.store`
1. Configure **SPF**, **DKIM**, and **DMARC** DNS records on `aptfleet.store` (in Namecheap **Advanced DNS**) for transactional mail (`support@aptfleet.store`) and on a dedicated marketing subdomain for Bulk Pool relays.
2. Always run **Test SMTP Connection** from **Admin -> Email Marketing -> SMTP Config** after saving credentials.
3. Saved SMTP passwords are **write-only** on the server and returned masked (`hasPassword: true`); editing a host or label without typing a new password preserves the existing stored secret.
4. Keep **Require Live SMTP Credentials** enabled in production so campaigns pause rather than silently queuing if a relay password is missing.
5. Check the **Unified Two-Channel SMTP Dispatch Log** to audit every outbound message tagged as `USERS MGMT SMTP` or `BULK BROADCAST`.

---

## 7. Supabase Database, Storage & Project ZIP Export

Aptfleet uses **Supabase** as its primary persistent cloud backend (`@supabase/server`, `@supabase/supabase-js`, and `jose` JWKS verification) paired with an automatic local JSON fallback (`/.apex_admin_state.json`) whenever `SUPABASE_SECRET_KEY` is absent in local development.

### 1. Normalized `aptfleet_*` Tables (12 Tables)
When `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are configured, the backend synchronizes and persists records across 12 allowlisted PostgreSQL tables:
- `aptfleet_site_state`
- `aptfleet_users`
- `aptfleet_sessions`
- `aptfleet_deposit_requests`
- `aptfleet_deposit_records`
- `aptfleet_transaction_audits`
- `aptfleet_investments`
- `aptfleet_investment_activities`
- `aptfleet_blog_posts`
- `aptfleet_won_prizes`
- `aptfleet_newsletter_subscribers`
- `aptfleet_ai_logs`

All dynamic table and record operations run through strict server-side allowlists (`isAllowedSupabaseTable`, `isSafeRecordKey`, prototype-pollution guards) and parameterized Supabase client calls—preventing SQL injection and arbitrary table access.

### 2. Supabase Storage & Automated Backups
- Uploaded media and generated backups sync to **Supabase Storage** buckets (`aptfleet-media` and `aptfleet-backups`) when `storageBackupEnabled` is active.
- Admins can inspect bucket snapshots, trigger an immediate **Sync Now** cycle, configure **Auto-Sync** on/off & sync intervals (`1–120` minutes), inspect real-time connection latency, and review live sync logs inside **Admin → Supabase & ZIP**.

### 3. Table CRUD Explorer, JSON / SQL Exports & Full Project ZIP (`v2.4.0`)
Inside **Admin → Supabase & ZIP**:
- **Table CRUD Explorer**: Browse rows in any `aptfleet_*` table, insert/edit JSON payloads (`POST /api/admin/database/records/:table`), or delete records (`DELETE /api/admin/database/records/:table/:id`).
- **One-Click Database Exports**:
  - **JSON Snapshot Export** (`GET /api/admin/database/export?format=json`) — secrets redacted.
  - **PostgreSQL Schema Export** (`GET /api/admin/database/export?format=sql`) — complete `CREATE TABLE IF NOT EXISTS` & RLS DDL script.
- **One-Click Project ZIP Bundler (`v2.4.0`)** (`GET /api/admin/project/export-zip`):
  - Packages `README.md`, `.env.example`, `supabase/schema.sql`, sanitized `database-backup/aptfleet-supabase-export.json`, and full application source code while strictly excluding `.env`, secret files, `node_modules`, `dist`, `private_digital_files`, and sensitive key fields.

---

## 8. Multi-AI Orchestration & Namecheap Domain Sync

Located in **Admin → AI & Domain** (`src/components/AdminAiAndDomainManager.tsx`):

### 1. Multi-AI Orchestrator (`src/server/aiOrchestrator.ts`)
- **Providers**: **Google Gemini** (`GEMINI_API_KEY`), **Anthropic Claude** (`ANTHROPIC_API_KEY`), and **OpenAI GPT** (`OPENAI_API_KEY`), plus deterministic fallback copy when no live key is configured.
- **Admin Controls**:
  - Enable/disable each provider independently and choose **Primary** + **Fallback** routing.
  - Set default models (`gemini-4-hydrogen`, `claude-sonnet-4-20250514`, `gpt-4o-mini`, etc.), max tokens, daily request limits, global brand tone, and `autoEngagementSync`.
  - Toggle individual AI features (`conciergeChatbot`, `diagnosticsScanner`, `promoBannerGenerator`, `marketingCopywriter`, `autoBlogRewriter`, `engagementGenerator`, `digitalProductGenerator`).
  - Run **Test Provider Connection** (`POST /api/admin/ai-providers/test`) and inspect the live **AI Activity Log** (`GET /api/admin/ai-providers`).
- All AI API keys are read strictly from server `process.env` and never saved to client storage or exposed in `/api/admin/state`.

### 2. Namecheap DNS & Dual-Host HTTPS/SSL Synchronization (`aptfleet.store` & `www.aptfleet.store`)
- **Live Dual-Host DNS, TLS & HTTPS Verification** (`POST /api/admin/domain/verify`): Queries live `A`, `AAAA`, `CNAME`, `MX`, `TXT` (`SPF` / `DMARC`), and `NS` records via Node `dns`, inspects live TLS certificates (`issuer`, `subject`, validity window, remaining days, protocol) on port `443` via Node `tls`, and probes `https://aptfleet.store` and `https://www.aptfleet.store` HTTP reachability.
- **Namecheap DNS Configuration Flow**: Open **Namecheap → Domain List → Manage next to `aptfleet.store` → Advanced DNS** and publish the copy-ready `A (@)`, `CNAME (www)`, `MX`, `TXT (v=spf1 ...)`, and `_dmarc` TXT records, then configure `sslMode` (`Full (Strict)` / `Full` / `Flexible`), `support@aptfleet.store`, and `admin@aptfleet.store`.

---

## 9. First-Time Admin Access & RBAC

### Accessing the Admin Console
- Navigate to **`/admin`** in your browser.
- Sign in using your Super-Admin email & password plus the configured `ADMIN_ACCESS_PASSCODE` (or use the one-time `/api/auth/admin/claim` setup when bootstrapping a fresh environment).
- Failed logins trigger automated account lockout (`lockoutMinutes`, default 15 minutes, configurable between 5 and 120 minutes).

### Role-Based Access Control (9 Privilege Scopes)

| Privilege ID | Scope Description |
| :--- | :--- |
| `super_admin` | Unrestricted access to all modules, feature switches, Supabase DB/ZIP & AI/Domain orchestration |
| `manage_admins` | Create/upgrade administrators, edit permissions & revoke access |
| `manage_users` | Review user KYC, adjust vault balances, suspend/flag accounts & view visitor analytics |
| `manage_investments` | Manage staking pools, TSLA/APTF stock plans, ROI cron engine & early maturity |
| `manage_withdrawals` | Confirm manual deposits, approve/reject withdrawals & configure withdrawal policies |
| `manage_cars_store` | Manage vehicle inventory, MSRP, shipping rates, refund policy, orders, won prizes & coupons |
| `manage_site_cms` | Edit site settings, custom pages, nav menus, store products, SEO/FAQs, webmaster & certificates |
| `manage_marketing` | Manage spin wheel, scratch cards, promo pop-up, AI banners, ad slots, blog, engagement rewards, SMTP mailer & notifications |
| `manage_fleet_ops` | Oversee service bays, Mobile Ranger dispatch & Ops AI copilot |

> Every authenticated admin can always view the **Docs / README** module regardless of assigned privilege subset.

---

## 10. Admin Management & Operations Guide

### Deposits & Vault Reconciliation
1. **Default Active & Toggleable Deposit Channels**:
   - **Active by default**: `USDT (TRC-20)`, `BTC (Bitcoin SegWit)`, `XRP (XRP Ledger + Destination Tag)`, `DOGE (Dogecoin Mainnet)`, and `TRX (TRON Mainnet)` cold vaults.
   - **Disabled by default (Admin-Toggleable)**: `Bank Wire`, `CashApp`, and `Zelle` start toggled **OFF** (`enabled: false`) and can be enabled anytime inside **Site Editor -> Gateways**.
2. Open **Deposits Management** to review pending manual deposit requests submitted with blockchain TXIDs or payment references and receipt notes.
3. Verify settled funds externally before approving. Approving writes an **HMAC-signed deposit record** (`transactionValidator.ts`), reconciles the user's verified USD balance, emits an SSE live update, and sends a confirmation email via **Users Management SMTP** (`support@aptfleet.store`).

### Withdrawals Workflow
1. Members submit withdrawal requests via `POST /api/withdrawals/requests` (gated by verified benefits + minimum deposit check).
2. **Approve**: Enter the external payout TX hash; the request locks as `approved` and dispatches an approval email.
3. **Reject**: Enter a rejection reason; the server **atomically refunds** the exact USD amount once to prevent double refunds and sends a decline/refund email.

### Automated Investments & ROI Cron Engine
- Manage staking pools and lock periods in **Investments & ROI Cron**.
- Matured investments automatically credit principal + yield and dispatch certificate emails via **Users Management SMTP**.

### AI-Managed Social Auto-Share Engine (`Social Auto-Share`)
- Automatically indexes published **Blog Posts**, in-stock **Shop Products**, and **Certified Services** alongside configured social handles.
- Enforces SHA-256 content-fingerprint deduplication, HTTPS/SSRF outbound webhook validation, write-only token masking, and scheduled cron dispatch.

### Site-Wide Image Lightbox & Vehicle Status Pulse Badges
- Fullscreen `ImageLightbox` (`src/components/ImageLightbox.tsx`) supports keyboard navigation (`Esc`, `←`, `→`, `+`, `-`), touch swipe, click-to-zoom, and thumbnails—toggleable via **Feature Toggles**.
- Vehicle status badges across fleet, rental, direct sales, dashboard, and shipment views use smooth CSS pulse animations (`.fleet-status-badge` / `.fleet-status-dot` in `src/index.css`) with automatic `prefers-reduced-motion` accessibility fallback.

### Pay-Gated Digital Products Marketplace & Dashboard Vault
- 30 releases across 6 categories stored privately under `/private_digital_files/` (outside `/public/`), strictly stripped of download URLs/keys until wallet payment completes.

---

## 11. Real-Time Live Sync Engine

Changes made in `/admin` or by members propagate automatically without manual page reloads:
1. **Server-Sent Events (`GET /api/live-sync/stream`)**: Express broadcasts lightweight versioned events (`{ version, scopes, ts }`) whenever server state mutates.
2. **Same-Origin `BroadcastChannel`**: Instantly mirrors updates across multiple tabs in the same browser.
3. **Focus & Visibility Refresh**: Reconciles state when returning to a backgrounded tab.
4. **Polling Fallback (`GET /api/live-sync/version`)**: Polls every 12 seconds if an intermediary proxy buffers SSE streams.
5. **Security Filtering**: Public `/api/admin/state` and `/api/public/state` responses strip private slices (`withdrawalRequests`, `appSmtpProfiles`, `bulkSmtpProfiles`, secrets) for unauthenticated or non-admin callers.

---

## 12. API Reference Summary

All admin endpoints enforce `authenticateToken` + `requireAdmin`. User-scoped endpoints enforce `authenticateToken` + `requireSelfOrAdmin`.

| Group | Key Endpoints | Auth Level |
| :--- | :--- | :--- |
| **Auth & Security** | `POST /api/auth/{register,login,verify-email,resend-verification,forgot-password,reset-password,logout,admin/claim,admin/override-verification}`, `GET/POST /api/auth/security-policy`, `GET /api/auth/me` | Public / Session / Admin |
| **Supabase DB & Backups** | `GET /api/admin/database/{status,logs,schema,export,storage-backups}`, `POST /api/admin/database/{config,sync,logs/clear}`, `GET/POST /api/admin/database/records/:table`, `DELETE /api/admin/database/records/:table/:id` | Admin (`super_admin`) |
| **Project ZIP Bundler** | `GET /api/admin/project/export-zip` | Admin (`super_admin`) |
| **Multi-AI Orchestrator** | `GET/POST /api/admin/ai-providers`, `POST /api/admin/ai-providers/test` | Admin (`super_admin`) |
| **Namecheap Domain Sync** | `GET /api/admin/domain/status`, `POST /api/admin/domain/{config,verify}` | Admin (`super_admin`) |
| **Digital Products Vault** | `GET /api/digital-products`, `GET /api/digital-products/my-vault`, `POST /api/digital-products/purchase`, `GET /api/digital-products/:id/{access,download}`, `POST /api/admin/digital-products/{upload,upload-image,ai-generate}`, `POST/PUT/DELETE /api/admin/digital-products(/:id)` | Public (sanitized) / Paid User / Admin |
| **Apps & Software** | `GET /api/apps`, `POST /api/apps/upload`, `POST/PUT/DELETE /api/apps(/:id)`, `GET/POST /api/apps/popup-config`, `POST /api/apps/:id/{track-download,claim-reward}`, `GET /api/apps/analytics` | Public / User / Admin |
| **Partners & Cloudflare** | `GET/POST /api/partners`, `GET /api/cloudflare/status`, `POST /api/cloudflare/{connect,disconnect,config,deploy,wrangler-preview}` | Public / Admin |
| **Live Sync & Health** | `GET /api/health`, `GET /api/live-sync/version`, `GET /api/live-sync/stream` | Public (non-PII) |
| **Admin State & Docs** | `GET/POST /api/admin/state`, `GET /api/public/state`, `GET /api/admin/readme` | Filtered Public / Admin |
| **Deposits & Withdrawals** | `POST /api/deposits/requests`, `GET /api/deposits/requests{/mine}`, `POST /api/deposits/requests/:id/review`, `GET/POST /api/withdrawals/requests`, `POST /api/withdrawals/requests/:id/review` | User / Admin |
| **Wallet & Audits** | `GET /api/wallet/:userId`, `POST /api/wallet/:userId/{consume,credit,adjust}`, `GET /api/security/transaction-audits` | Self / Admin |
| **Investments & Cron** | `GET /api/investments`, `POST /api/investments/{sync,:id/unstake,:id/claim,:id/force-mature}`, `GET /api/cron/status`, `POST /api/cron/trigger` | Public / User / Admin |
| **Stocks, Rewards & Promos** | `GET /api/stocks/holding`, `POST /api/stocks/{buy,sell}`, `GET/POST /api/streak/{config,checkin}`, `POST /api/engagement/claim`, `POST /api/promotions/{spin,scratch,activate-coupon,claim-welcome-spins}` | User / Admin |
| **Vehicles, Orders & Prizes** | `GET/POST/PUT/DELETE /api/cars`, `GET/POST /api/orders`, `GET/POST/PUT/DELETE /api/won-prizes`, `POST /api/won-prizes/{:id/approve-shipment,pay-fees}`, `GET /api/tracking/:trackingNumber` | Public / User / Admin |
| **Mailer & Social Auto-Share** | `GET /api/mailer/{channels-status,state,logs}`, `POST /api/mailer/{test,send-campaign,asset-alert}`, `POST /api/mailer/broadcast/{start,pause,resume,cancel,rotate-smtp}`, `GET/POST /api/social-auto-share/*` | Admin |
| **Media & SEO** | `POST /api/media/upload`, `GET /api/media/list`, `DELETE /api/media/delete`, `POST /api/seo/sync`, `GET/POST /api/verifications` | User / Admin |

---

## 13. Production Deployment Guide

### Standard Build & Start Workflow
```bash
npm ci --omit=dev   # or npm install
npm run lint        # confirm 0 TypeScript errors
npm run build       # creates /dist
NODE_ENV=production PORT=3000 npm run start
```

### Container / Cloud Run / VPS Notes
- **Runtime**: Use Node.js 22 LTS (`node:22-alpine` or `node:22-slim`).
- **Port**: Expose and route traffic to `3000` (or match `process.env.PORT`).
- **Reverse Proxy & SSE**: Disable response buffering for `/api/live-sync/stream` so real-time events arrive immediately:
  ```nginx
  location /api/live-sync/stream {
      proxy_pass http://127.0.0.1:3000;
      proxy_http_version 1.1;
      proxy_set_header Connection "";
      proxy_buffering off;
      proxy_cache off;
      proxy_read_timeout 3600s;
  }
  ```
- **HTTPS / TLS**: Terminate HTTPS at Cloudflare / Nginx / load balancer with `Full (Strict)` SSL so session cookies, auth headers, and OTP flows stay encrypted in transit.
- **Persistent Storage**: Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `SUPABASE_JWKS_URL` so database state and Storage backups persist cleanly across container restarts and deployments.
- **Secrets Injection**: Inject `.env` variables via your platform's secret manager rather than baking `.env` into container images.

### Post-Deployment Smoke Checks
```bash
# 1. Verify both root and www HTTPS endpoints serve HTTP 200
curl -s -o /dev/null -w "%{http_code}\n" https://aptfleet.store/
curl -s -o /dev/null -w "%{http_code}\n" https://www.aptfleet.store/

# 2. Verify live-sync version & health endpoints return JSON
curl -s https://aptfleet.store/api/health
curl -s https://aptfleet.store/api/live-sync/version

# 3. Confirm protected admin/database/treasury routes reject unauthenticated requests (expect 401)
curl -s -o /dev/null -w "%{http_code}\n" https://aptfleet.store/api/admin/database/status
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://aptfleet.store/api/withdrawals/requests
```

---

## 14. Security Hardening & Compliance Checklist

Built-in protections enforced across the codebase:
- **Password Security**: Per-user salted `crypto.scryptSync` (64-byte key length) with timing-safe comparison and automated login lockouts.
- **Session, Cookie & Token Expiry**: Cryptographic 64-char session tokens validated server-side via `authenticateToken`, `requireAdmin`, and `requireSelfOrAdmin`, backed by `HttpOnly` + `Secure` (HTTPS) cookies (`SameSite=Lax` on standalone HTTPS/Vercel domains, `SameSite=None; Partitioned` only inside cross-site preview iframes) synchronized with absolute and sliding idle server expiration, plus Supabase JWKS JWT verification via `jose`.
- **XSS, SQLi & Prototype-Pollution Defense**: Explicit HTML escaping (`escapeHtml` / `escapeXml`) across email templates, SVGs, and invoice previews; safe URL sanitization (`sanitizeDisplayUrl`); strict table/key allowlists (`isAllowedSupabaseTable`, `isSafeRecordKey`); prototype-pollution key filtering (`__proto__`, `constructor`, `prototype`); and parameterized Supabase queries.
- **Secret Isolation & Zip Redaction**: `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `SMTP_PASS`, and `CLOUDFLARE_API_TOKEN` are strictly read server-side from `process.env` or write-only server vaults—never returned to browsers, never written into public state files, and automatically stripped/redacted from JSON exports and Project ZIP archives.
- **SSRF & Path Traversal Prevention**: Outbound webhook URLs reject private/loopback/link-local IPs and non-HTTPS schemes with DNS resolution checks; uploaded media and pay-gated `/private_digital_files/` enforce `path.basename`, canonical path containment, magic-byte validation, and `X-Content-Type-Options: nosniff`.
- **HMAC Ledger Integrity & Rate Limiting**: Deposits and vault credits are cross-checked against HMAC-signed records (`transactionValidator.ts`) with atomic single-refund protection on declined withdrawals, protected by `globalApiLimiter`, `publicWriteLimiter`, `aiEndpointLimiter`, and `uploadEndpointLimiter`.

### Pre-Launch Security Checklist
- [ ] Replace default fallback values by setting unique `APEX_LEDGER_SECRET` and `LEDGER_HMAC_SECRET` in production env.
- [ ] Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `SUPABASE_JWKS_URL` in server secrets and apply `supabase/schema.sql` with RLS enabled.
- [ ] Set a strong `ADMIN_ACCESS_PASSCODE` and verify no unused test/demo admin accounts remain.
- [ ] Confirm `SMTP_ALLOW_SELF_SIGNED` is unset or `false` and verify SPF, DKIM, and DMARC records on `aptfleet.store`.
- [ ] Keep `.env`, `.apex_auth_sessions.json`, `.apex_cloudflare_secret.json`, and `/.apex_admin_state.json` excluded from Git commits and public backups.
- [ ] Enable HTTPS (`Full (Strict)`) at your reverse proxy / Cloudflare Proxy across both `aptfleet.store` and `www.aptfleet.store`, and disable proxy buffering on `/api/live-sync/stream`.
- [ ] Restrict `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, and `OPENAI_API_KEY` scopes and billing quotas.

---

## 15. Troubleshooting & Maintenance

| Symptom | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **Supabase displays `local_json_fallback` mode** | `SUPABASE_SECRET_KEY` is unset or `aptfleet_*` tables have not been created yet. | Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `SUPABASE_JWKS_URL` in server env, run the SQL schema from **Admin → Supabase & ZIP**, and click **Sync Now**. |
| **Verification OTP or withdrawal emails not arriving** | Users Management SMTP lacks live password, port/TLS mismatch, or sender domain (`aptfleet.store`) lacks SPF/DKIM. | Open **Admin → Email Marketing → SMTP Config** (`support@aptfleet.store`), verify host/port/user/password, run **Test SMTP**, and check **Unified Dispatch Log**. |
| **AI provider test returns key missing or error** | Provider key (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`) unset or quota exceeded. | Configure the desired key in server `.env`, or enable **Fallback Provider** in **Admin → AI & Domain** (`deterministic` always remains available). |
| **Namecheap DNS/SSL verification warns** | DNS propagation pending for `aptfleet.store` or `www.aptfleet.store` lacks matching `CNAME`/`A` or TLS cert. | Verify `A (@)`, `CNAME (www)`, `MX`, and `TXT` records inside **Namecheap → Domain List → Manage → Advanced DNS**, then re-run **Verify Live DNS & SSL**. |
| **Live updates feel delayed across tabs** | Reverse proxy is buffering SSE `/api/live-sync/stream`. | Disable proxy buffering (`proxy_buffering off;`) for `/api/live-sync/stream`. The app still syncs every 12s via `/api/live-sync/version`. |
| **Port 3000 already in use** | Stale Node/TSX process still listening on port 3000. | Stop the existing process or restart the runtime service before running `npm run dev` / `npm run start`. |
| **TypeScript or build failure after edits** | Unresolved import or type mismatch. | Run `npm run lint` (`tsc --noEmit`) first to pinpoint exact line numbers, then run `npm run build`. |

---

## 16. 18+ Eligibility, Risk Disclaimer & Investment Plan Standards

- **18+ Age Confirmation**: All standard email sign-ups and Google OAuth registrations require explicit 18+ age confirmation, enforced on both client (`AuthModal.tsx`) and server (`src/server/auth.ts`).
- **Risk Disclaimer Page (`/disclaimer`)**: Dedicated, admin-toggleable (`enableDisclaimerPage`) disclosure covering financial management benefits, risk warnings, lock-up durations, non-guaranteed returns, and 18+ eligibility requirements.
- **Standard Investment & Staking Pools**: Default cycle lengths from **60 to 1,200 days**, APR from **12% to 40%**, and investment amounts from **$100 to $20,000,000** (fully editable in Admin → Fleet Staking & Yield).
- **Fast / Featured Plans**: Default **25-day** cycle at **35% APR**, investment amounts from **$1,500 to $5,000,000**. All amounts, cycles, and rates are strictly enforced server-side on `/api/investments/stake`.

---

## 17. Vercel + Supabase Deployment Checklist & Cron Dispatch

- **Admin Health Status Pill**: The Admin Suite header continuously polls `/api/admin/database/status` every 30s and shows live connection mode (`DB Live` with latency ms vs `DB Fallback`). Clicking it opens the **Deployment Checklist Modal**.
- **Automated Deployment Checklist Modal**: Tracks launch steps, detects live env readiness booleans (never exposing secret values), and provides one-click copy buttons for individual env vars, the full `.env` template, the Supabase SQL schema, and the cron verification command.
- **Vercel Deployment Files**:
  - `vercel.json` routes `/api/*` to the Express serverless adapter in `api/index.ts`.
  - Automated cron endpoint `POST /api/cron/vercel-dispatch` requires `Authorization: Bearer $CRON_SECRET` (validated with timing-safe comparison) to run ROI accruals, mature completed plans, sync markets, and back up state to Supabase.
- **Additional Required Environment Variable**:
  - `CRON_SECRET` — Strong random secret protecting `/api/cron/vercel-dispatch`.
- **Google Sign-In (OAuth) & HTTPS Session Cookies on Vercel**:
  - **Default OFF**: Google Sign-In is disabled by default (`googleAuthEnabled: false`) and enforced both in the customer sign-in modal and on `POST /api/auth/google`. Manage the toggle and public Firebase/Google setup fields inside **Admin → Users & Security → Google Sign-In (OAuth)**.
  - **Keep Secrets in Vercel**: For Vercel production hosting, keep `GOOGLE_OAUTH_CLIENT_SECRET` in your **Vercel Environment Variables** rather than committing it to code or `.env` files in Git.
  - **Authorized Domains**: Add your Vercel domain (e.g. `your-app.vercel.app`) and custom HTTPS domain (e.g. `aptfleet.store` and `www.aptfleet.store`) under **Authorized Domains** in **Firebase Console → Authentication → Settings** and **Authorized JavaScript origins / redirect URIs** in **Google Cloud Console → APIs & Services → Credentials** before turning Google Sign-In on.
  - **HTTPS Cookie Posture**: `HttpOnly` and `Secure` (HTTPS) work together — on standalone HTTPS domains hosted on Vercel, session cookies automatically use `HttpOnly; Secure; SameSite=Lax` with HSTS (`Strict-Transport-Security`). Cross-site preview iframes automatically switch to `SameSite=None; Secure; Partitioned`.

---

## 18. Games Arcade (`/games`), Secure Coin Rewards & Gemini Studio

- **Built-In Published Games**:
  1. **Volt Slide Puzzle** — Guaranteed-solvable 3×3 / 4×4 sliding tile matrix with move counter, timer, and personal best tracking.
  2. **Apex Ludo Arena** — Interactive 4-player board showdown vs 3 smart AI bots featuring die roll animations, captures, safe shields, and home stretch racing.
  3. **EV Millionaire Quiz** — 15-tier progressive trivia ladder with 3 lifelines (**50:50**, **Ask the Audience**, **Phone a Friend**), countdown timer, safe havens, and walk-away option.
- **Custom & External Games**: Supports Admin-created games, **Memory Match Puzzle** decks, and sandboxed HTTPS external games (`sandbox="allow-scripts allow-same-origin allow-forms"`).
- **Protected Gaming & Coin Rewards**:
  - `GET /api/games` — Public active catalog (+ coin summary when signed in).
  - `POST /api/games/session/start` — Authenticated; issues signed session ID, nonce, server start timestamp, cooldown, and daily play check.
  - `POST /api/games/session/complete` — Authenticated; verifies HMAC signature, single-use nonce (blocks replay), minimum elapsed duration, and daily coin cap before atomically awarding server-calculated Aptfleet Coins.
- **Admin Games Studio (`Admin → Games Studio`)**:
  - Full CRUD (create, edit, hide/publish, feature, delete).
  - **Import via HTTPS API / JSON** (`POST /api/admin/games/import-api`) with DNS/IP validation blocking private/local destinations.
  - **Gemini Game Generator** (`POST /api/admin/games/gemini-generate`) using server-side `GEMINI_API_KEY` and `ai.interactions.create` (`gemini-helium`) to generate complete playable Quiz Ladders or Memory Puzzles with preview & one-click publish.
  - Configurable daily coin cap, coin-to-USD reference rate, cooldowns, email-verification requirement, ads visibility, and complete Play Audit Log.

---

## 19. Enhanced Ads Management (Google & Third-Party Networks)

- **Expanded Earning Placements**: Ad slots now support `games`, `stocks`, `quests`, `referrals`, and `coupons` alongside `header`, `footer`, `blogs`, `home`, `promotions`, `vehicles`, `investments`, `sidebar`, and `global`.
- **Network Presets**: Supports **Google AdSense**, **Google Ads Tag (AW/Display)**, **Ezoic**, **Mediavine**, **Coinzilla**, **Bitmedia**, **PropellerAds**, and **Direct Sponsor / Custom HTML**.
- **Sandboxed Rendering**: Third-party ad code runs inside restricted sandboxed iframes while updates sync immediately across all connected browsers via SSE.

