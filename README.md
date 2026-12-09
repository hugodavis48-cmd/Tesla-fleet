# Apex Tesla Hub — Platform Documentation & Operations Guide

> Full-stack Tesla vehicle hub for certified service bays, 3M vinyl wraps & custom accessories, fleet rentals, EV direct sales, fleet yield staking & automated ROI settlements, TSLA stock tracking, spin & scratch promotions, two-channel isolated SMTP communications, and an executive operations suite.

---

## Table of Contents

1. [Overview & Core Capabilities](#1-overview--core-capabilities)
2. [Tech Stack & Architecture](#2-tech-stack--architecture)
3. [Project Folder Structure](#3-project-folder-structure)
4. [Prerequisites & Local Setup](#4-prerequisites--local-setup)
5. [Environment Variables Reference](#5-environment-variables-reference)
6. [Two-Channel SMTP Email Architecture](#6-two-channel-smtp-email-architecture)
7. [Database, Cloud Sync & Storage Setup](#7-database-cloud-sync--storage-setup)
8. [First-Time Admin Access & RBAC](#8-first-time-admin-access--rbac)
9. [Admin Management & Operations Guide](#9-admin-management--operations-guide)
10. [Real-Time Live Sync Engine](#10-real-time-live-sync-engine)
11. [API Reference Summary](#11-api-reference-summary)
12. [Production Deployment Guide](#12-production-deployment-guide)
13. [Security Hardening & Compliance Checklist](#13-security-hardening--compliance-checklist)
14. [Troubleshooting & Maintenance](#14-troubleshooting--maintenance)

---

## 1. Overview & Core Capabilities

### Customer & Member Portal
- **Vehicle Sales & Orders**: Browse Tesla inventory, filter by model, inspect specifications, calculate nationwide shipping, apply promo coupons, and track order status with PDF invoices (`jspdf`).
- **Service Bays & Custom Studio**: Book high-voltage diagnostics, maintenance, mobile ranger visits, ceramic PPF, and 3M vinyl wrap configurations.
- **Rental Fleet & Accessories Shop**: Reserve fleet vehicles and purchase EV hardware with an interactive cart and checkout flow.
- **Fleet Yield Investments & TSLA Stock Hub**: Stake into managed yield pools with automated maturity payouts, interactive Recharts ROI visualizations, live activity feed, and simulated TSLA stock holding controls.
- **Promotions & Gamification**: Daily check-in streak rewards, probability-weighted Spin Wheel, multi-tier Scratch Cards, referral hub, loyalty tiers, engagement rewards, and won-vehicle fee activation/shipment tracking.
- **Member Vault & Treasury**: Multi-currency balances (`USD`, `USDT`, `BTC`, `XRP`, `DOGE`, `TRX`, `BNB`), manual cold-vault deposit requests (`USDT TRC-20`, `BTC SegWit`, `XRP Ledger`, `DOGE Mainnet`, `TRX Mainnet`, plus admin-toggleable `Bank Wire`, `CashApp`, and `Zelle`) with QR scan cards and channel-specific TXID/reference forms, verified deposit balance reconciliation, and withdrawal requests with automated email notifications.
- **Content, Verification & Support**: Editorial EV blog/newsroom (with optional automated InsideEVs feed sync), fullscreen **Image Lightbox** galleries with zoom & mobile swipe across blog posts (covers + inline article visuals), products, vehicles, certified services, wraps, rentals, and investment pools, secure watermarked compliance certificates viewer, searchable FAQs, multilingual translation support, dark/light theme switcher, newsletter subscription, and AI-powered concierge assistant.

### Executive Operations Suite (`/admin`)
- Role-based admin portal with 9 granular privilege scopes and role presets.
- Real-time SSE synchronization across open admin and customer tabs.
- Dedicated single-purpose management screens (no duplicated controls across pages):
  - Users, Profiles & KYC Management
  - Admin Team & Privileges
  - Manual Deposit Approvals & Transaction Audits
  - Withdrawal Approvals & Rejections (with atomic vault refund)
  - Investments, Pools & Automated ROI Cron Engine
  - TSLA Stock Hub Manager
  - Car Sales, Won Prizes, Shipping, Refund Policy, Orders & Coupons
  - Two-Channel Multi-SMTP Email Marketing & Lead Broadcast Suite
  - Push/In-App Notifications Hub
  - Site Editor CMS (Pages, Navigation Menus, Store Products, Manual Gateways, Global Rules, Database Backup)
  - SEO, Branding & FAQs CMS + Dedicated Webmaster Verification Module
  - Blog CMS & Editorial Newsroom + Dedicated Engagement Rewards Module
  - **AI Social Auto-Share & Feed Engine** (Gemini AI copy/ranking, Telegram/Discord/HTTPS webhook & intent connectors, SHA-256 anti-duplicate locking)
  - Spins & Scratch Rewards CMS + Dedicated Auto Promo Pop-Up Module
  - AI Promotional Banners Studio & Third-Party Ad Slots Manager
  - Business & Operating License Certificates CMS
  - Visitor Analytics & Platform Feature Toggles (including canonical **Image Lightbox Controls**)
  - In-App Admin README & Operations Guide (`Docs / README`)

---

## 2. Tech Stack & Architecture

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons, Recharts, Motion (`motion/react`), jsPDF, QRCode, Canvas Confetti |
| **Backend** | Node.js `>= 22.0.0`, Express 4 (`server.ts`), TSX runtime (dev) / Node native TypeScript execution (`node server.ts` prod) |
| **Realtime Sync** | Server-Sent Events (`/api/live-sync/stream`), browser `BroadcastChannel`, visibility/focus refresh, and `/api/live-sync/version` fallback polling |
| **Primary Cloud DB / Auth** | Firebase Firestore & Firebase Authentication (`firebase-applet-config.json`, `firestore.rules`) |
| **Optional Server DB** | MongoDB (`mongodb` v7 driver) across 12 normalized collections with automatic local JSON fallback (`/.apex_admin_state.json`) |
| **Email Engine** | Nodemailer v10 with strict two-channel isolation (`users_otp` vs `marketing_continuous`) and automated multi-relay rotation |
| **AI Services** | Server-side Google GenAI SDK (`@google/genai`) behind rate-limited `/api/*` proxy endpoints |

### Server Entry & Port Model
- Both development and production run through a single Express entry point (`server.ts`) bound to **`0.0.0.0:3000`** (or `process.env.PORT`).
- In development (`npm run dev`), Express mounts Vite in middleware mode for unified SPA + API serving.
- In production (`npm run build && npm run start`), Express serves the pre-built static bundle from `/dist` alongside all `/api/*` endpoints, SSE streams, and uploaded media under `/public/uploads`.

---

## 3. Project Folder Structure

```text
.
├── README.md                     # Primary project & operations documentation (also served in Admin Docs)
├── security_spec.md              # Firestore data invariants & adversarial security checklist
├── walkthrough.md                # Feature walkthrough notes
├── package.json                  # Scripts, dependencies, Node >=22 engine requirement
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite 8 + React + Tailwind v4 configuration
├── eslint.config.mjs             # ESLint & Firebase security rules linter configuration
├── metadata.json                 # App name, description & server-side capabilities manifest
├── index.html                    # HTML entry point, theme bootstrap, OpenGraph & Schema.org meta
├── .env.example                  # Environment variable template (no secrets)
├── firebase-applet-config.json   # Client Firebase project & Firestore database config
├── firebase-blueprint.json       # Firestore schema blueprint
├── firestore.rules               # Production Firestore security rules
├── server.ts                     # Unified Express backend, API routes, cron engine & SSE live sync
├── public/                       # Static assets (logos, promos, certificates, /uploads, /generated-blog)
└── src/
    ├── main.tsx                  # React root bootstrap
    ├── App.tsx                   # Top-level routing & shell
    ├── index.css                 # Tailwind v4 global styles, theme tokens & scroll utilities
    ├── types/index.ts            # Shared TypeScript interfaces & domain models
    ├── context/                  # AppContext (state + SSE live sync), LanguageContext, ThemeContext
    ├── data/mockData.ts          # Initial storefront catalog & seed defaults
    ├── i18n/translations.ts      # Multilingual translation dictionaries
    ├── lib/                      # Client helpers (firebase, sanitizeUrl, invoicePdf, sessionMemory, tracking)
    ├── components/               # Customer UI & Admin modules (including AdminDashboard & AdminReadmePage)
    └── server/                   # Server-only modules:
        ├── auth.ts               # scrypt hashing, session tokens, 6-digit OTPs, lockout & RBAC
        ├── broadcastEngine.ts    # Multi-SMTP pool rotation, cooldowns, lead separation & failure tracking
        ├── mailer.ts             # Two-channel Nodemailer engine & HTML email templates
        ├── mongo.ts              # Optional MongoDB persistence & local JSON fallback adapter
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
- An active **SMTP relay** (for live OTP, transactional, and newsletter delivery; without credentials the engine safely queues emails in simulation mode)
- Optional: **Firebase project** with Firestore + Auth enabled
- Optional: **MongoDB** URI (MongoDB Atlas or self-hosted) for persistent server-side document storage
- Optional: **Gemini API key** for server-side AI concierge, banner generation, and editorial features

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

3. **Generate strong HMAC & admin secrets**
   ```bash
   # Generate two distinct 64-character hex secrets for ledger signing
   openssl rand -hex 32
   openssl rand -hex 32

   # Generate a strong admin passcode
   openssl rand -base64 24
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   The unified frontend and API server runs on `http://localhost:3000`.

5. **Run TypeScript & production build checks**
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

All private keys and credentials stay **server-side only** in `.env` (or your hosting provider's secret manager). Never hardcode secrets in source code or expose private keys to the browser.

### Core Security & Access

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `ADMIN_ACCESS_PASSCODE` | Recommended (Prod) | *(empty)* | Dedicated passcode for authenticating or claiming root Super-Admin access via `/admin`. |
| `APEX_LEDGER_SECRET` | **Required (Prod)** | Dev fallback | HMAC secret used by `server.ts` for signing ledger integrity records. Use a 32+ byte random hex string. |
| `LEDGER_HMAC_SECRET` | **Required (Prod)** | Dev fallback | HMAC secret used by `src/server/transactionValidator.ts` to verify deposit records and prevent tampering. |
| `ADMIN_ALERT_EMAIL` | Optional | Primary admin email | Destination email for automated broadcast delivery failure & SMTP incident alerts. |

### Server & Runtime

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | Optional | `3000` | HTTP port Express binds to (`0.0.0.0`). |
| `NODE_ENV` | Optional | `development` | Set to `production` when serving the compiled `/dist` bundle. |
| `DISABLE_HMR` | Optional | `false` | Set to `true` in managed container environments to disable Vite WebSocket HMR & file watching. |

### AI & External APIs

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | *(empty)* | Server-side Google Gemini API key powering the concierge chatbot, ops copilot, AI promo banners, and blog tools. |
| `FIREBASE_API_KEY` | Optional | Config fallback | Firebase Web API key used server-side for Firebase identity token verification if overriding `firebase-applet-config.json`. |

### Database Persistence (Optional MongoDB)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Optional | *(empty)* | MongoDB connection string (`mongodb+srv://user:pass@cluster.mongodb.net/`). If omitted, server state uses local JSON fallback (`/.apex_admin_state.json`). |
| `MONGODB_DB_NAME` | Optional | `apex_tesla_hub` | Explicit database name inside MongoDB (overrides any database name in `MONGODB_URI`). |

### Default Fallback SMTP Variables

> SMTP profiles can also be created, edited, rotated, and tested live inside **Admin Dashboard -> Email Marketing -> SMTP Config**. Environment variables serve as the baseline fallback for the Users Management SMTP channel when no live runtime profile is active.

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `SMTP_HOST` | Optional | *(empty)* | SMTP server hostname (e.g., `smtp.sendgrid.net`, `smtp.mailgun.org`, `smtp.gmail.com`). |
| `SMTP_PORT` | Optional | `587` | SMTP port (`465` for implicit TLS/SSL, `587` for STARTTLS). |
| `SMTP_SECURE` | Optional | `false` (`true` on 465) | Set to `true` for SSL/TLS (`465`), `false` for STARTTLS (`587`). |
| `SMTP_USER` | Optional | *(empty)* | SMTP authentication username or API key identifier. |
| `SMTP_PASS` | Optional | *(empty)* | SMTP password or provider app password. Never enter masked values (`•••`). |
| `SMTP_FROM` | Optional | `no-reply@apex-tesla.io` | Default sender address (format: `email@domain.com` or `"Apex Tesla Hub" <email@domain.com>`). |
| `SMTP_ALLOW_SELF_SIGNED` | Optional | `false` | **Keep `false` in production.** TLS certificate validation (`rejectUnauthorized: true`) is enforced by default. Only set to `true` for local/staging mail relays using self-signed certs. |

### Sample `.env` Template

```env
# Runtime
NODE_ENV=production
PORT=3000

# Security & Ledger Signing (replace with openssl rand -hex 32 outputs)
ADMIN_ACCESS_PASSCODE=replace-with-strong-passcode
ADMIN_ALERT_EMAIL=ops@yourdomain.com
APEX_LEDGER_SECRET=replace-with-64-char-hex-secret
LEDGER_HMAC_SECRET=replace-with-different-64-char-hex-secret

# Server-Side AI & Firebase
GEMINI_API_KEY=replace-with-gemini-api-key
FIREBASE_API_KEY=replace-with-firebase-web-api-key

# Optional MongoDB Persistence
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=apex_tesla_hub

# Default Fallback SMTP (TLS verified by default)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
SMTP_FROM="Apex Tesla Hub" <no-reply@yourdomain.com>
SMTP_ALLOW_SELF_SIGNED=false
```

---

## 6. Two-Channel SMTP Email Architecture

The platform enforces **strict two-channel SMTP isolation** so external marketing broadcasts and throttling never disrupt critical member or operational emails.

| Channel | Internal ID | Configured In | Emails Routed Through This Channel |
| :--- | :--- | :--- | :--- |
| **Users Management SMTP** | `users_otp` | Email Marketing -> SMTP Config (Left panel — App SMTP) | • 6-digit Email Verification OTPs (signup, login, resend)<br>• Password Reset 6-digit OTP codes<br>• Registration welcome emails<br>• Newsletters & member campaigns (`all_users`, `plaid_members`, `newsletter_subscribers`, `all_registered_and_subscribers`)<br>• Deposit confirmation alerts<br>• Withdrawal request, approval & rejection/refund alerts<br>• Automated ROI investment maturity settlements<br>• Won-vehicle shipment & tracking updates<br>• Live asset target alerts & admin failure incident alerts |
| **Bulk Marketing Broadcast SMTP Pool** | `marketing_continuous` | Email Marketing -> SMTP Config (Right panel — Multi-SMTP Pool) | • External & imported lead marketing campaigns (`non_broadcasted_imported`, `all_imported`, `external_leads`, `custom_list` / explicit `poolType: "bulk"`)<br>• Automatic per-relay send limits per cycle<br>• Daily quota caps, round-robin rotation & failover on 421/429/45x rate limits<br>• Full-pool cooldown windows & auto-resume |

### Best Practices for Email Deliverability
1. Configure **SPF**, **DKIM**, and **DMARC** DNS records for both your transactional sender domain (Users Management SMTP) and your marketing subdomain (e.g. `mail.yourdomain.com` for the Bulk Pool).
2. Always run **Test SMTP Connection** from **Admin -> Email Marketing -> SMTP Config** after saving credentials.
3. Saved SMTP passwords are **write-only** on the server and returned masked (`hasPassword: true`); editing a host or label without typing a new password preserves the existing stored secret.
4. Keep **Require Live SMTP Credentials** enabled in production so campaigns pause rather than silently queuing if a relay password is missing.
5. Check the **Unified Two-Channel SMTP Dispatch Log** to audit every outbound message tagged as `USERS MGMT SMTP` or `BULK BROADCAST`.

---

## 7. Database, Cloud Sync & Storage Setup

The app supports a layered persistence model:

### 1. Firebase Firestore & Authentication
- Client configuration lives in `/firebase-applet-config.json` (project ID, app ID, auth domain, named Firestore database ID).
- Security rules live in `/firestore.rules` and follow the strict data invariants documented in `/security_spec.md`.
- Validate rules with ESLint (`@firebase/eslint-plugin-security-rules`) and deploy using the Firebase deployment workflow whenever `firestore.rules` changes.
- In `/admin`, use the **Firestore Sync** button in the top header bar to connect Google Admin authentication and synchronize non-secret storefront & CMS settings to Firestore.

### 2. Optional MongoDB Persistence (Recommended for Multi-Restart / Cloud Containers)
When `MONGODB_URI` is set, the server automatically connects and persists 12 collections:
- `users`, `sessions`
- `deposit_requests`, `deposit_records`, `transaction_audits`
- `investments`, `investment_activities`
- `blog_posts`, `won_prizes`
- `user_notifications`, `newsletter_subscribers`
- `site_state`

Manage and monitor MongoDB status directly inside **Admin -> Site Editor -> Global Rules / Database** (including manual sync and full JSON export via `/api/admin/database/export`).

### 3. Local JSON Snapshot Fallback
When `MONGODB_URI` is not configured, server state persists locally to `/.apex_admin_state.json`.
> **Warning:** Ephemeral container filesystems wipe local files on container replacement/redeploy. For durable production hosting, configure `MONGODB_URI` (and mount persistent storage for `/public/uploads` if storing uploaded user/admin media locally).

---

## 8. First-Time Admin Access & RBAC

### Accessing the Admin Console
- Navigate to **`/admin`** in your browser.
- Sign in using your Super-Admin email & password plus the configured `ADMIN_ACCESS_PASSCODE` (or use the one-time `/api/auth/admin/claim` setup when bootstrapping a fresh environment).
- Failed logins trigger automated account lockout (`lockoutMinutes`, default 15 minutes, configurable between 5 and 120 minutes).

### Role-Based Access Control (9 Privilege Scopes)

| Privilege ID | Scope Description |
| :--- | :--- |
| `super_admin` | Unrestricted access to all modules, feature switches & security policies |
| `manage_admins` | Create/upgrade administrators, edit permissions & revoke access |
| `manage_users` | Review user KYC, adjust vault balances, suspend/flag accounts & view visitor analytics |
| `manage_investments` | Manage staking pools, TSLA stock plans, ROI cron engine & early maturity |
| `manage_withdrawals` | Confirm manual deposits, approve/reject withdrawals & configure withdrawal policies |
| `manage_cars_store` | Manage Tesla inventory, MSRP, shipping rates, refund policy, orders, won prizes & coupons |
| `manage_site_cms` | Edit site settings, custom pages, nav menus, store products, SEO/FAQs, webmaster & certificates |
| `manage_marketing` | Manage spin wheel, scratch cards, promo pop-up, AI banners, ad slots, blog, engagement rewards, SMTP mailer & notifications |
| `manage_fleet_ops` | Oversee service bays, Mobile Ranger dispatch & Gemini Ops AI copilot |

> Every authenticated admin can always view the **Docs / README** module regardless of assigned privilege subset.

---

## 9. Admin Management & Operations Guide

### Deposits & Vault Reconciliation
1. **Default Active & Toggleable Deposit Channels**:
   - **Active by default**: `USDT (TRC-20)`, `BTC (Bitcoin SegWit)`, `XRP (XRP Ledger + Destination Tag)`, `DOGE (Dogecoin Mainnet)`, and `TRX (TRON Mainnet)` cold vaults — each displaying channel-specific blockchain TXID and optional sending wallet inputs (with zero Wire/CashApp/Zelle wording on crypto forms).
   - **Disabled by default (Admin-Toggleable)**: `Bank Wire`, `CashApp`, and `Zelle` start toggled **OFF** (`enabled: false`) and hidden from member views. Administrators can toggle any channel ON or OFF anytime inside **Site Editor -> Gateways**; changes persist immediately to `/api/admin/state` and propagate across open user sessions via real-time SSE + `BroadcastChannel`.
2. Open **Deposits Management** to review pending manual deposit requests submitted with blockchain TXIDs or payment references and receipt notes.
3. Verify settled funds externally on-chain or in your payment processor before approving.
4. Approving a request writes an **HMAC-signed deposit record** (`transactionValidator.ts`), reconciles the user's verified USD balance, emits an SSE live update to the user's dashboard, and sends a confirmation email via **Users Management SMTP**.

### Withdrawals Workflow
1. Members submit withdrawal requests via `POST /api/withdrawals/requests` (an immediate *Pending Review* email is dispatched via **Users Management SMTP** and admins receive an alert).
2. Open **Withdrawals Management** to inspect destination address, fee, net payout, and verified deposit eligibility.
3. **Approve**: Enter the external payout TX hash. The request locks as `approved` and emails the member an approval/dispatch notice.
4. **Reject**: Enter a rejection reason. The server **atomically refunds** the exact requested USD amount to the user's verified ledger once (preventing double refunds on concurrent clicks) and sends a decline/refund confirmation email.

### Automated Investments & ROI Cron Engine
- Manage staking pools and lock periods in **Investments & ROI Cron**.
- View live cron status, toggle scheduled execution, adjust intervals, or trigger a manual settlement cycle (`Execute Cron ROI Cycle Now`).
- Matured investments automatically credit principal + yield and dispatch certificate emails via **Users Management SMTP**.

### AI-Managed Social Auto-Share Engine (`Social Auto-Share`)
- Located in **Admin -> Social Auto-Share** (`src/server/socialAutoShare.ts` + `src/components/AdminSocialAutoShareManager.tsx`).
- **Unified Shareable Catalog**: Automatically indexes all published **Blog Posts**, in-stock **Shop Products**, and **Certified Tesla Services** alongside your official added social handles (synced with `Site Editor -> Social URLs` or quick-added inline).
- **Strict Multi-Layer Anti-Duplicate Protection**:
  - Every successful (`dispatched`) or prepared (`ready_intent`) share is permanently locked using **both** a canonical key (`contentType::itemId::handleId`, or `global_once`) **and** a **SHA-256 content fingerprint** (`sha256(contentType | normalizedTitle | normalizedSlugOrUrl)`).
  - Prevents reposting the same blog post, product, or service twice — even if cloned or re-imported under a different ID.
  - Only `failed` records remain automatically retryable; active locks require an explicit admin unlock confirmation to clear.
- **Gemini AI Management**: Uses server-side Gemini (`gemini-4-hydrogen` / `gemini-3.1-flash-lite` via `generateContentWithQuotaGuard`) to rank unshared candidates across types (`aiSmartSelect`) and write platform-tailored captions respecting character limits + CamelCase hashtags, with deterministic fallback copy when quota/API key is unavailable.
- **Delivery Connectors & Safeguards**:
  - `ai_ready_intent`: Generates unique AI copy + 1-click official share intent links (`target="_blank" rel="noopener noreferrer"`).
  - `telegram_bot`: Publishes live via `https://api.telegram.org`.
  - `discord_webhook`: Posts rich embed cards via `https://discord.com/api/webhooks/...`.
  - `webhook`: Sends signed JSON payloads to Zapier, Make, n8n, Buffer, or custom HTTPS endpoints (rejects non-HTTPS, credentials-in-URL, localhost/private/link-local/metadata IPs, and validates resolved DNS addresses before outbound requests).
  - All webhook URLs, auth headers, and bot tokens are **write-only** (masked in admin responses, never returned to browsers, and completely stripped from unauthenticated `/api/admin/state`).
- **Automated Triggers**: Runs on schedule via `social_auto_share_cron` (default every 120 minutes, synced with engine rules) and optionally auto-shares newly published blog articles after InsideEVs RSS sync or draft approval.

### Site-Wide Admin-Managed Image Lightbox
- Fullscreen `ImageLightbox` (`src/components/ImageLightbox.tsx`) enabled across:
  - **Blog Posts** (`BlogNewsHub.tsx`): Article cover hero, inline article figures (combined multi-image gallery), featured story, related briefings carousel, and blog archive cards.
  - **Products & Vehicle Showroom** (`ProductShop.tsx`, `TeslaCarSales.tsx`): All product & vehicle gallery cards.
  - **Services, Wraps, Rentals & Fleet Pools** (`ServiceScheduler.tsx`, `CustomStudio.tsx`, `RentalFleet.tsx`, `InvestmentHub.tsx`): All 7 certified service option photos, garage vehicles, wrap previews, rental fleet cards, and staking pool visuals.
- Supports keyboard navigation (`Esc`, `←`, `→`, `+`, `-`), **mobile touch swipe left/right**, click-to-zoom (`100% / 150% / 200%`), scrollable thumbnail strip, body scroll locking, and URL sanitization.
- **Canonical Admin Controls**: Toggle `enableImageLightbox`, `enableBlogLightbox`, `enableProductLightbox`, `enableServiceLightbox`, `enableLightboxZoom`, and `enableLightboxThumbnails` in real time from **Admin -> Feature Toggles -> Media & Image Lightbox Controls**.

### Single-Source-of-Truth Admin Pages
Controls are consolidated so each setting lives in one canonical place:
- **Branding, Logos, Meta Tags & FAQs** -> `SEO & FAQs CMS`
- **Search Engine Meta Tags & Domain Verification Files** -> `Webmaster Verification`
- **Editorial Posts & Auto-Newsroom** -> `Blog CMS`
- **AI Social Auto-Share, Handles & Anti-Duplicate Ledger** -> `Social Auto-Share`
- **Dwell Time & Social Share Reward Tiers** -> `Engagement Rewards`
- **Spin Wheel Slices, Odds & Cost** -> `Spins & Rewards CMS`
- **Welcome Spin Auto Pop-Up Timing & Copy** -> `Auto Promo Pop-Up`
- **Module Visibility & Image Lightbox Switches** -> `Feature Toggles`
- **Two-Channel SMTP & Broadcast Engine** -> `Email Marketing Suite -> SMTP Config`

### Backups & Exports
- Regularly export platform snapshots from **Site Editor -> Database / Backup** (`/api/admin/database/export`).
- Export newsletter subscribers and imported leads as CSV before large cleanup operations.
- Keep `/.apex_admin_state.json` excluded from public Git commits (contains hashed operational state).

---

## 10. Real-Time Live Sync Engine

Changes made in `/admin` or by members propagate automatically without manual page reloads:
1. **Server-Sent Events (`GET /api/live-sync/stream`)**: Express broadcasts a lightweight versioned event payload (`{ version, scopes, ts }`) whenever server state mutates.
2. **Same-Origin `BroadcastChannel` (`apex_tesla_live_sync_v1`)**: Instantly mirrors updates across multiple tabs in the same browser.
3. **Focus & Visibility Refresh**: Automatically checks for updates when returning to a backgrounded tab.
4. **Polling Fallback (`GET /api/live-sync/version`)**: Checks every 12 seconds if an intermediary proxy interrupts long-lived SSE connections.
5. **Security Filtering**: Public `/api/admin/state` responses strip private slices (`withdrawalRequests`, `appSmtpProfiles`, `bulkSmtpProfiles`, secrets) for unauthenticated or non-admin callers.

---

## 11. API Reference Summary

All admin endpoints enforce `authenticateToken` + `requireAdmin`. User-scoped endpoints enforce `authenticateToken` + `requireSelfOrAdmin`.

| Group | Key Endpoints | Auth Level |
| :--- | :--- | :--- |
| **Auth & Security** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/admin/claim` | Public / Session |
| **Live Sync** | `GET /api/live-sync/version`, `GET /api/live-sync/stream` | Public (non-PII version frame) |
| **Admin State & Docs** | `GET /api/admin/state`, `POST /api/admin/state`, `GET /api/admin/readme` | Filtered Public / Admin |
| **Database Ops** | `GET /api/admin/database/status`, `POST /api/admin/database/sync`, `GET /api/admin/database/export` | Admin |
| **Deposits** | `POST /api/deposits/requests`, `GET /api/deposits/requests/mine`, `GET /api/deposits/requests`, `POST /api/deposits/requests/:id/review`, `GET /api/deposits/:userId`, `POST /api/deposits/record` | User / Admin |
| **Withdrawals** | `GET /api/withdrawals/requests/mine`, `POST /api/withdrawals/requests`, `GET /api/withdrawals/requests`, `POST /api/withdrawals/requests/:id/review` | User / Admin |
| **Wallet & Audits** | `GET /api/wallet/:userId`, `POST /api/wallet/:userId/consume`, `POST /api/wallet/:userId/credit`, `POST /api/wallet/:userId/adjust`, `GET /api/security/transaction-audits` | Self / Admin |
| **Investments & Cron** | `GET /api/investments`, `POST /api/investments/sync`, `POST /api/investments/:id/unstake`, `POST /api/investments/:id/claim`, `POST /api/investments/:id/force-mature`, `GET /api/cron/status`, `POST /api/cron/trigger` | Public / User / Admin |
| **Stocks & Rewards** | `GET /api/stocks/holding`, `POST /api/stocks/buy`, `POST /api/stocks/sell`, `GET /api/streak/config`, `POST /api/streak/checkin`, `POST /api/engagement/claim` | User / Admin |
| **Promotions** | `GET /api/promotions/spin-config`, `POST /api/promotions/spin`, `POST /api/promotions/scratch`, `POST /api/promotions/activate-coupon`, `POST /api/promotions/claim-welcome-spins` | User / Admin |
| **Vehicles & Orders** | `GET/POST/PUT/DELETE /api/cars`, `GET/POST /api/orders`, `GET/POST/PUT/DELETE /api/won-prizes`, `POST /api/won-prizes/:id/approve-shipment`, `GET /api/tracking/:trackingNumber` | Public / User / Admin |
| **Mailer & Broadcasts** | `GET /api/mailer/channels-status`, `GET /api/mailer/state`, `GET /api/mailer/logs`, `POST /api/mailer/test`, `POST /api/mailer/send-campaign`, `POST /api/mailer/asset-alert`, `POST /api/mailer/broadcast/{start,pause,resume,cancel,rotate-smtp}` | Admin |
| **AI Social Auto-Share** | `GET/POST /api/social-auto-share/state`, `POST /api/social-auto-share/{config,ai-draft,run,share-one}`, `POST /api/social-auto-share/records/:id/mark-published`, `DELETE /api/social-auto-share/records/:id` | Admin |
| **Media & SEO** | `POST /api/media/upload`, `GET /api/media/list`, `DELETE /api/media/delete`, `POST /api/seo/sync`, `GET/POST /api/verifications` | User / Admin |

---

## 12. Production Deployment Guide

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
- **Reverse Proxy & SSE**: If deploying behind Nginx, Cloudflare, or a load balancer, disable response buffering for `/api/live-sync/stream` so real-time events arrive immediately:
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
- **HTTPS / TLS**: Always terminate HTTPS at the load balancer/proxy so session cookies, auth headers, and OTP flows stay encrypted in transit.
- **Persistent Storage**: Set `MONGODB_URI` for durable database state across container restarts and rollouts. Back up `/public/uploads` if hosting user-uploaded payment receipts or custom media on disk.
- **Secrets Injection**: Provide `.env` values through your platform's secret manager (Cloud Run Secret Manager, Railway/Render env groups, Fly secrets, Docker secrets) rather than baking `.env` into container images.

### Post-Deployment Smoke Checks
```bash
# 1. Verify storefront serves HTTP 200
curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.com/

# 2. Verify live-sync version endpoint returns JSON
curl -s https://your-domain.com/api/live-sync/version

# 3. Confirm protected admin/treasury routes reject unauthenticated requests (expect 401)
curl -s -o /dev/null -w "%{http_code}\n" https://your-domain.com/api/mailer/channels-status
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://your-domain.com/api/withdrawals/requests
```

---

## 13. Security Hardening & Compliance Checklist

Built-in protections already implemented across the codebase:
- **Password Security**: Per-user salted `crypto.scryptSync` (64-byte key length) with timing-safe comparison and automated login lockouts.
- **Session & RBAC Enforcement**: Cryptographic 64-char session tokens validated server-side via `authenticateToken`, `requireAdmin`, and `requireSelfOrAdmin`.
- **HMAC Ledger Integrity**: Deposits and vault credits are cross-checked against HMAC-signed records (`transactionValidator.ts`) with atomic single-refund protection on declined withdrawals.
- **Input & Output Hygiene**: Control-character stripping (`stripControlChars`), HTML escaping (`escapeHtml`) across all outbound emails, safe URL validation (`sanitizeUrl`), and strict file-type/size validation on media uploads (`validateAndSaveSafeMedia`).
- **Rate Limiting**: Dedicated Express limiters (`globalApiLimiter`, `publicWriteLimiter`, `aiEndpointLimiter`, `uploadEndpointLimiter`).
- **TLS Verification**: Nodemailer enforces valid TLS certificates by default (`rejectUnauthorized: true`).
- **Firestore Security Rules**: Strict owner-only PII isolation, immutable role/audit fields, server-timestamp checks, and admin-only sensitive settings (see `/security_spec.md`).

### Pre-Launch Security Checklist
- [ ] Replace default fallback values by setting unique `APEX_LEDGER_SECRET` and `LEDGER_HMAC_SECRET` in production env.
- [ ] Set a strong `ADMIN_ACCESS_PASSCODE` and verify no unused test/demo admin accounts remain.
- [ ] Confirm `SMTP_ALLOW_SELF_SIGNED` is unset or `false`.
- [ ] Verify SPF, DKIM, and DMARC records for your Users Management SMTP domain.
- [ ] Connect `MONGODB_URI` with least-privilege DB credentials and IP/network restrictions.
- [ ] Deploy and lint `firestore.rules`; confirm anonymous reads cannot access `/users`, `/admin_settings/smtp_config`, or `/transaction_audits`.
- [ ] Enable HTTPS with HSTS at your edge proxy / domain host.
- [ ] Restrict `GEMINI_API_KEY` API scopes and billing quotas in Google Cloud Console.
- [ ] Verify `.env` and `/.apex_admin_state.json` are excluded from Git commits and public backups.
- [ ] Schedule periodic rotation for `ADMIN_ACCESS_PASSCODE`, SMTP app passwords, and API keys.

---

## 14. Troubleshooting & Maintenance

| Symptom | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **Verification OTP or withdrawal emails not arriving** | Users Management SMTP lacks live password, port/TLS mismatch, or blocked by spam filter. | Open **Admin -> Email Marketing -> SMTP Config**, verify left panel (**Users Management SMTP**) host/port/user/password, run **Test SMTP**, and check **Unified Dispatch Log**. |
| **SMTP `SELF_SIGNED_CERT_IN_CHAIN` error** | Local/private mail relay uses a self-signed certificate. | Prefer installing a valid TLS cert (Let's Encrypt). For non-production relays only, set `SMTP_ALLOW_SELF_SIGNED=true`. |
| **Bulk broadcast paused on `paused_conditions`** | Enabled Bulk SMTP relays reached per-cycle/daily limits or lack credentials while live mode is required. | Inspect the active job warning in **Email Marketing**, add/enable Bulk SMTP relays, adjust cooldown, or let auto-resume restart after cooldown ends. Note: Member & newsletter campaigns use **Users Management SMTP** and won't be blocked by Bulk Pool limits. |
| **MongoDB shows `local_json_fallback`** | `MONGODB_URI` is empty, unreachable, or rejected by Atlas IP allowlist. | Set `MONGODB_URI`, whitelist your server's outbound IP, and click **Sync / Reconnect** in **Site Editor -> Database**. |
| **Firestore `PERMISSION_DENIED`** | Admin session isn't linked to a verified admin email in Firebase Auth, or user's email isn't verified. | Click **Connect Cloud Sync** in the `/admin` header, confirm `firestore.rules` is deployed, and review `/security_spec.md`. |
| **Live updates delayed across tabs** | Reverse proxy is buffering SSE `/api/live-sync/stream`. | Disable proxy buffering (`proxy_buffering off;`) for `/api/live-sync/stream`. The app still syncs every 12s via `/api/live-sync/version`. |
| **Port 3000 already in use** | Stale Node/TSX process still listening on port 3000. | Stop the existing process or restart the runtime service before running `npm run dev` / `npm run start`. |
| **TypeScript or build failure after edits** | Unresolved import or type mismatch. | Run `npm run lint` (`tsc --noEmit`) first to pinpoint exact line numbers, then run `npm run build`. |
