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
- **Rental Fleet, Accessories Shop & Pay-Gated Digital Products Vault**: Reserve fleet vehicles, purchase EV hardware, or unlock **30 high-demand niche digital products** across 6 categories (**EV Manuals & PDFs**, **Diagnostics & CAN Tools**, **Software & Utilities**, **Wraps & PPF Vectors**, **Fleet & Yield Calculators**, and **TSLA & Crypto Tax Kits**). Storefront cards include custom cover artwork + blueprint spec slides, fullscreen **Image Lightbox**, **Related Products**, **3–5 Star Ratings & Reviews**, and **Social Share** tracking. All download URLs, private uploaded files (`/private_digital_files/`), and license keys remain strictly hidden until verified payment, then unlock permanently inside the signed-in **User Dashboard → Digital Vault Downloads**.
- **Fleet Yield Investments & TSLA Stock Hub**: Stake into managed yield pools with automated maturity payouts, interactive Recharts ROI visualizations, live activity feed, and simulated TSLA stock holding controls.
- **Strategic Partners Showcase & Category Page**: Homepage animated marquee displaying **Bitcoin, USDT, Tron, XRP, X, TikTok**, and institutional EV/financial partners, plus a dedicated **Partners** category view featuring partner bios, 4–5 star ratings, written recommendations, and verified portfolio/investment allocations.
- **Promotions, Welcome Spins & Gamification**: Every newly registered member receives **10 free signup spins** (plus referrer bonus spins) credited straight into their member vault upon completing signup. Daily check-in streak rewards, probability-weighted Spin Wheel, multi-tier Scratch Cards, referral hub, loyalty tiers, engagement rewards, and won-vehicle fee activation/shipment tracking.
- **User Dashboard "Apps" Category & Smart OS Download Popups**: Browse & download official **Android (.apk)**, **iOS (.ipa / .mobileconfig)**, and **Desktop PC (.exe / .dmg / .msi / .zip)** builds or verified download links with step-by-step setup guides. Completing download & sign-in/action verification rewards **15 free spins + fixed USD bonus**. Device-aware smart popups automatically target mobile Android visitors with Android builds, iOS visitors with iOS builds, and Desktop visitors with PC software when toggled active by Admin.
- **Non-Mandatory Signup Email Verification & 20-Minute Benefit-Gate OTP Mini Popup**: Users can finish signing up immediately without blocking on signup email verification, then verify anytime. Until email-verified (or overridden by an Admin), signed-in members attempting restricted actions (**daily blog/site rewards, content engagement earnings, social share earnings, app download rewards, withdrawal requests, free vehicle shipments, or order tracking**) automatically receive a mini OTP verification popup issuing a **6-digit OTP valid for 20 minutes** via email with explicit pass/fail confirmation alerts.
- **Member Vault & Treasury**: Multi-currency balances (`USD`, `USDT`, `BTC`, `XRP`, `DOGE`, `TRX`, `BNB`), manual cold-vault deposit requests (`USDT TRC-20`, `BTC SegWit`, `XRP Ledger`, `DOGE Mainnet`, `TRX Mainnet`, plus admin-toggleable `Bank Wire`, `CashApp`, and `Zelle`) with QR scan cards and channel-specific TXID/reference forms, verified deposit balance reconciliation, and withdrawal requests with automated email notifications.
- **Deduplicated Home Navigation & Preferences**: Top horizontal navigation (Menu 1) shows unique page categories only, while the Account & Settings menu (Menu 2) strictly handles wallet/tracking tools and display preferences (`Theme`, `Sound`, `Language`, `Currency`) with zero duplicated links or duplicate preference panels across menus.
- **Content, Verification & Support**: Editorial EV blog/newsroom (with automated InsideEVs feed sync and **2 contextual SEO internal links per post**), fullscreen **Image Lightbox** galleries across blog/shop/services, compliance certificates viewer, searchable FAQs, multilingual translation support, dark/light/blue themes, newsletter subscription, and AI-powered concierge assistant.

### Executive Operations Suite (`/admin` — Strictly Isolated View)
- **Strict Admin / User Isolation**: While signed in as an administrator, customer storefront pages, navigation menus, and user modals stay completely off and locked; administrators can browse user pages only after logging out or clicking **Switch to User**.
- Role-based admin portal with 9 granular privilege scopes, hardened **absolute + idle session & cookie expiration** (`sessionTimeoutMinutes` & `sessionIdleTimeoutMinutes`), and real-time SSE synchronization across open tabs.
- Dedicated single-purpose management screens:
  - Users, Profiles, KYC & **Per-User Email Verification Overrides** (`Verify Now`, `Waive Gate`, `Send 20m OTP`, `Revoke`)
  - **Digital Products & AI Manager** (Create, edit, delete, toggle active/featured, upload private files to `/private_digital_files/` outside `/public`, synthesize new listings + cover artwork + multi-channel promo copy with Gemini AI, & view buyer revenue analytics with immediate SSE live sync)
  - **Apps & Software Manager** (Upload APK/iOS/PC binaries or URLs, guides, 15-spin + USD rewards, smart OS popup toggle & download/engagement analytics)
  - **Partners CMS** (Add/edit/remove partners, star reviews, quotes & portfolio USD investments)
  - **Cloudflare Connect & Multi-Database Suite** (Connect/disconnect Cloudflare API, configure Pages/Workers/D1/KV/R2, generate `wrangler.toml`, run live deployment & inspect MongoDB/MySQL/Firestore guides)
  - Admin Team & Privileges
  - Manual Deposit Approvals, Transaction Audits & Withdrawal Approvals (with atomic vault refund)
  - Investments, Pools & Automated ROI Cron Engine + TSLA Stock Hub Manager
  - Car Sales, Won Prizes, Shipping, Refund Policy, Orders & Coupons
  - Two-Channel Multi-SMTP Email Marketing & Push Notifications Hub
  - Site Editor CMS (Pages, Navigation Menus, Store Products, Manual Gateways, Global Rules, Database Backup)
  - SEO, Branding & FAQs CMS + **Webmaster Verification (including Google Analytics `G-` / `GT-` / `UA-` auto-injection)**
  - Blog CMS & Editorial Newsroom (with automated **2-link SEO internal post linking**) + Engagement Rewards
  - **AI Social Auto-Share & Feed Engine**
  - Spins & Scratch Rewards CMS + Dedicated Auto Promo Pop-Up Module
  - AI Promotional Banners Studio & Third-Party Ad Slots Manager
  - Business & License Certificates CMS, Visitor Analytics, Platform Feature Toggles & In-App Admin README (`Docs / README`)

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
├── CLOUDFLARE_AND_DATABASES_GUIDE.md # Connect/disconnect guides, capabilities & limitations (Cloudflare, MongoDB, MySQL, Firestore)
├── security_spec.md              # Firestore data invariants & adversarial security checklist
├── walkthrough.md                # Feature walkthrough & security verification notes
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
├── public/                       # Static assets, logos, promos, /digital-products covers, /uploads, /apps-files
├── private_digital_files/        # Pay-gated private downloadable files (excluded from Git & static serving)
└── src/
    ├── main.tsx                  # React root bootstrap
    ├── App.tsx                   # Top-level routing & shell
    ├── index.css                 # Tailwind v4 global styles, theme tokens & scroll utilities
    ├── types/index.ts            # Shared TypeScript interfaces & domain models
    ├── context/                  # AppContext (state + SSE live sync), LanguageContext, ThemeContext
    ├── data/                     # mockData.ts & digitalProducts.ts (30 pay-gated digital product catalog)
    ├── i18n/translations.ts      # Multilingual translation dictionaries
    ├── lib/                      # Client helpers (firebase, sanitizeUrl, invoicePdf, sessionMemory, tracking)
    ├── components/               # Customer UI & Admin modules (DigitalProductsMarketplace, AdminDigitalProductsManager, etc.)
    └── server/                   # Server-only modules:
        ├── auth.ts               # scrypt hashing, session tokens, 6-digit OTPs, lockout & RBAC
        ├── broadcastEngine.ts    # Multi-SMTP pool rotation, cooldowns, lead separation & failure tracking
        ├── digitalProducts.ts    # Pay-gated digital downloads, private storage confinement & Gemini AI covers/copy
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

### Database Persistence & Cloudflare Integration
| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | Optional | *(empty)* | MongoDB connection string (`mongodb+srv://user:pass@cluster.mongodb.net/`). If omitted, server state uses local JSON fallback (`/.apex_admin_state.json`). |
| `MONGODB_DB_NAME` | Optional | `apex_tesla_hub` | Explicit database name inside MongoDB (overrides any database name in `MONGODB_URI`). |
| `CLOUDFLARE_ACCOUNT_ID` | Optional | *(empty)* | Cloudflare Account ID for Pages/Workers/D1/KV/R2 status & deployment via Admin Cloudflare Connect. |
| `CLOUDFLARE_API_TOKEN` | Optional | *(empty)* | Write-only scoped Cloudflare API token (`Pages:Edit`, `Workers:Edit`, `D1:Edit`, `R2:Edit`). Stored encrypted/server-side in `.apex_cloudflare_secret.json` when saved via Admin UI. |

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

### 4. Cloudflare Connect & Multi-Database Comparison
See the dedicated guide **[`CLOUDFLARE_AND_DATABASES_GUIDE.md`](./CLOUDFLARE_AND_DATABASES_GUIDE.md)** (and the interactive **Cloudflare Connect** tab inside `/admin`) for full connect/disconnect workflows, best processes, `wrangler.toml` generation, capabilities, and technical limitations covering:
- **Cloudflare** (Pages, Workers, D1, KV, R2 — plus origin proxy notes for Node.js SMTP & SSE)
- **MongoDB / MongoDB Atlas** (12-collection server document engine)
- **MySQL** (Cloud SQL, RDS, PlanetScale & Cloudflare Hyperdrive pooling)
- **Firebase & Firestore** (edge security rules, Google Admin sync & secret isolation)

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

### Pay-Gated Digital Products Marketplace & Dashboard Vault
- Located in **Shop → Digital Downloads** (`src/components/DigitalProductsMarketplace.tsx`), **Dashboard → Digital Vault Downloads** (`src/components/Dashboard.tsx`), and **Admin → Digital Products** (`src/components/AdminDigitalProductsManager.tsx`).
- **30 Niche EV & Trading Releases**: Pre-seeded across 6 categories (`EV Manuals & PDFs`, `Diagnostics & CAN Tools`, `Software & Utilities`, `Wraps & PPF Vectors`, `Fleet & Yield Calculators`, `TSLA & Crypto Tax Kits`).
- **Strict Payment & Auth Gating**: Public catalog responses (`GET /api/digital-products`, `GET /api/admin/state`, and Firestore `admin_settings/digital_products`) run `stripPrivateDigitalFields` so `downloadUrl`, `localFileName`, `licenseInstructions`, and `sha256Checksum` never reach unauthenticated or unpaid callers. Uploaded binaries live exclusively inside `/private_digital_files/` (outside `/public/`) with `path.basename` + path-prefix containment and `X-Content-Type-Options: nosniff`.
- **Storefront Features**: Custom box-art + technical spec slide pairs (`public/digital-products/`), fullscreen `ImageLightbox` galleries, **Related Products** recommendations, **3–5 Star Ratings & Verified Reviews**, and one-click **Social Share** counters.
- **AI Product Studio (Admin)**: Admins can generate complete product listings (`POST /api/admin/digital-products/ai-generate`), generate/refresh cover artwork (`POST /api/admin/digital-products/:id/ai-cover`), and draft X/LinkedIn/Telegram/Email promo campaigns (`POST /api/admin/digital-products/:id/ai-promote`). Changes broadcast live across all open storefront & dashboard sessions via SSE.

### Single-Source-of-Truth Admin Pages
Controls are consolidated so each setting lives in one canonical place:
- **Branding, Logos, Meta Tags & FAQs** -> `SEO & FAQs CMS`
- **Google Analytics (`G-`/`GT-`/`UA-`), Search Engine Tags & Verification Files** -> `Webmaster Verification`
- **Editorial Posts, Auto-Newsroom & 2-Link SEO Internal Linking** -> `Blog CMS`
- **Digital Downloadable Products, Private File Uploads & AI Generator/Promos** -> `Digital Products`
- **Official Apps, APK / iOS / PC Uploads, Smart OS Popup & 15-Spin Rewards** -> `Apps & Software`
- **Strategic Partners Slider, Star Reviews & Portfolio USD** -> `Partners CMS`
- **Cloudflare API Connect, `wrangler.toml` & Multi-DB Status** -> `Cloudflare Connect`
- **AI Social Auto-Share, Handles & Anti-Duplicate Ledger** -> `Social Auto-Share`
- **Dwell Time & Social Share Reward Tiers** -> `Engagement Rewards`
- **Spin Wheel Slices, Odds & Cost** -> `Spins & Rewards CMS`
- **Welcome Spin Auto Pop-Up Timing & Copy** -> `Auto Promo Pop-Up`
- **Module Visibility & Image Lightbox Switches** -> `Feature Toggles`
- **Two-Channel SMTP & Broadcast Engine** -> `Email Marketing Suite -> SMTP Config`
- **Per-User Email Verification Overrides & Session Expiry (`20m` OTP TTL, `1440m` Session TTL, `120m` Idle Timeout)** -> `Users Management` / `Security`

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
| **Auth & Security** | `POST /api/auth/{register,login,verify-email,resend-verification,forgot-password,reset-password,logout,admin/claim,admin/override-verification}`, `GET /api/auth/{me,security-policy}`, `POST /api/auth/security-policy` | Public / Session / Admin |
| **Digital Products Vault** | `GET /api/digital-products`, `GET /api/digital-products/my-vault`, `POST /api/digital-products/purchase`, `GET /api/digital-products/:id/{access,download}`, `POST /api/digital-products/:id/share`, `POST /api/admin/digital-products/{upload,upload-image,ai-generate}`, `GET /api/admin/digital-products/analytics`, `POST/PUT/DELETE /api/admin/digital-products(/:id)`, `POST /api/admin/digital-products/:id/{ai-cover,ai-promote}` | Public (sanitized) / Paid User / Admin |
| **Apps & Software** | `GET /api/apps`, `POST /api/apps/upload`, `POST /api/apps`, `PUT/DELETE /api/apps/:id`, `GET/POST /api/apps/popup-config`, `POST /api/apps/:id/{track-download,claim-reward}`, `GET /api/apps/analytics` | Public / User / Admin |
| **Partners & Cloudflare** | `GET/POST /api/partners`, `GET /api/cloudflare/status`, `POST /api/cloudflare/{connect,disconnect,config,deploy,wrangler-preview}` | Public / Admin |
| **Live Sync** | `GET /api/live-sync/version`, `GET /api/live-sync/stream` | Public (non-PII version frame) |
| **Admin State & Docs** | `GET /api/admin/state`, `POST /api/admin/state`, `GET /api/admin/readme` | Filtered Public / Admin |
| **Database Ops** | `GET /api/admin/database/status`, `POST /api/admin/database/sync`, `GET /api/admin/database/export` | Admin |
| **Deposits** | `POST /api/deposits/requests`, `GET /api/deposits/requests/mine`, `GET /api/deposits/requests`, `POST /api/deposits/requests/:id/review`, `GET /api/deposits/:userId`, `POST /api/deposits/record` | User / Admin |
| **Withdrawals** | `GET /api/withdrawals/requests/mine`, `POST /api/withdrawals/requests`, `GET /api/withdrawals/requests`, `POST /api/withdrawals/requests/:id/review` | User / Admin (Verified Benefits) |
| **Wallet & Audits** | `GET /api/wallet/:userId`, `POST /api/wallet/:userId/{consume,credit,adjust}`, `GET /api/security/transaction-audits` | Self / Admin |
| **Investments & Cron** | `GET /api/investments`, `POST /api/investments/sync`, `POST /api/investments/:id/unstake`, `POST /api/investments/:id/claim`, `POST /api/investments/:id/force-mature`, `GET /api/cron/status`, `POST /api/cron/trigger` | Public / User / Admin |
| **Stocks & Rewards** | `GET /api/stocks/holding`, `POST /api/stocks/{buy,sell}`, `GET /api/streak/config`, `POST /api/streak/checkin`, `POST /api/engagement/claim`, `POST /api/blog/seo-internal-links` | User / Admin |
| **Promotions** | `GET /api/promotions/spin-config`, `POST /api/promotions/spin`, `POST /api/promotions/scratch`, `POST /api/promotions/activate-coupon`, `POST /api/promotions/claim-welcome-spins` | User / Admin |
| **Vehicles & Orders** | `GET/POST/PUT/DELETE /api/cars`, `GET/POST /api/orders`, `GET/POST/PUT/DELETE /api/won-prizes`, `POST /api/won-prizes/:id/approve-shipment`, `POST /api/won-prizes/pay-fees`, `GET /api/tracking/:trackingNumber` | Public / User (Verified Benefits) / Admin |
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
- **Session, Cookie & Token Expiry**: Cryptographic 64-char session tokens validated server-side via `authenticateToken`, `requireAdmin`, and `requireSelfOrAdmin`, backed by `HttpOnly` `SameSite=Lax` cookies (`apex_sid`) synchronized with both absolute (`sessionTimeoutMinutes`, default 1440m) and sliding idle (`sessionIdleTimeoutMinutes`, default 120m) server expiration.
- **20-Minute Benefit OTP & Admin Isolation**: Benefit-gated endpoints strictly enforce `403 EMAIL_VERIFICATION_REQUIRED_FOR_ACTION` for unverified users until a 6-digit OTP (20m TTL) is verified or waived by Admin. Admin sessions isolate `/admin` away from storefront customer routes.
- **HMAC Ledger Integrity**: Deposits and vault credits are cross-checked against HMAC-signed records (`transactionValidator.ts`) with atomic single-refund protection on declined withdrawals.
- **Input, Media & Pay-Gated File Hygiene**: Control-character stripping (`stripControlChars`), HTML escaping (`escapeHtml`) across all outbound emails, safe URL validation (`sanitizeUrl`), strict file-type/size validation on media & app binary uploads (`validateAndSaveSafeMedia` + `.apk`/`.ipa`/`.exe` allowlists), and strict pay-gated private storage under `/private_digital_files/` with path-traversal confinement (`path.basename`) + `X-Content-Type-Options: nosniff` + field stripping (`stripPrivateDigitalFields`) until `hasPurchased` verifies server-side payment.
- **Rate Limiting**: Dedicated Express limiters (`globalApiLimiter`, `publicWriteLimiter`, `aiEndpointLimiter`, `uploadEndpointLimiter`).
- **TLS Verification**: Nodemailer enforces valid TLS certificates by default (`rejectUnauthorized: true`).
- **Firestore Security Rules**: Strict owner-only PII isolation, immutable role/audit fields, server-timestamp checks, and admin-only sensitive settings (see `/security_spec.md`).

### Pre-Launch Security Checklist
- [ ] Replace default fallback values by setting unique `APEX_LEDGER_SECRET` and `LEDGER_HMAC_SECRET` in production env.
- [ ] Set a strong `ADMIN_ACCESS_PASSCODE` and verify no unused test/demo admin accounts remain.
- [ ] Confirm `SMTP_ALLOW_SELF_SIGNED` is unset or `false`.
- [ ] Verify SPF, DKIM, and DMARC records for your Users Management SMTP domain.
- [ ] Connect `MONGODB_URI` with least-privilege DB credentials and IP/network restrictions.
- [ ] Keep `.apex_cloudflare_secret.json`, `.env`, and `/.apex_admin_state.json` excluded from Git commits and public backups.
- [ ] Deploy and lint `firestore.rules`; confirm anonymous reads cannot access `/users`, `/admin_settings/smtp_config`, or `/transaction_audits`.
- [ ] Enable HTTPS with HSTS at your edge proxy / Cloudflare Proxy and bypass cache on `/api/live-sync/stream`.
- [ ] Restrict `GEMINI_API_KEY` and `CLOUDFLARE_API_TOKEN` scopes and billing quotas.
- [ ] Schedule periodic rotation for `ADMIN_ACCESS_PASSCODE`, Cloudflare API tokens, SMTP app passwords, and API keys.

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
