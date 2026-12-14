# Cloudflare Connect & Supabase Database Architecture Guide

> Official Connect, Disconnect, Best Process, Capabilities & Limitations reference for **Aptfleet** (`https://aptfleet.store` and `https://www.aptfleet.store`) across **Supabase (PostgreSQL, Storage & JWKS)** and **Cloudflare Edge (Pages, Workers, D1, KV & R2)**.

---

## 1. Architecture Summary

| Platform | Primary Role in Aptfleet | Credential / Config Location | Persistence / Hosting Mode |
| :--- | :--- | :--- | :--- |
| **Supabase** | Primary persistent cloud database (`12` normalized `aptfleet_*` PostgreSQL tables), JWKS JWT verification, and Storage media/backup buckets (`aptfleet-media`, `aptfleet-backups`) | Server `.env` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`) | Managed PostgreSQL + Storage buckets; falls back cleanly to `.apex_admin_state.json` when `SUPABASE_SECRET_KEY` is absent in local dev |
| **Cloudflare** | Edge CDN, Pages static UI hosting, Workers edge API routing, D1/KV/R2 bindings & one-click Wrangler config/deploy for `aptfleet.store` | Server `.env` (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`) + `.apex_cloudflare_secret.json` (write-only) | Edge CDN + Pages/Workers (+ Hybrid origin proxy for Node.js `server.ts`) |
| **Google Sign-In OAuth** | Optional client-side Google Sign-In popup authentication | `firebase-applet-config.json` (OAuth client config only) | Authentication popup helper (`src/lib/firebase.ts`); all application database state lives in **Supabase** |

---

## 2. Supabase Database, Auth JWKS & Storage

### A. Best Connect Process
1. **Configure Supabase Environment Variables** in your server secret manager or `.env`:
   - `SUPABASE_URL=https://bvzgmajasahgrytqaepi.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY=sb_publishable_wsTHjV66DGasAvJG9Ysa-A_dffNETUF`
   - `SUPABASE_SECRET_KEY=<your full unmasked sb_secret_... key>` *(server-only; never expose in browser code or `VITE_` vars)*
   - `SUPABASE_JWKS_URL=https://bvzgmajasahgrytqaepi.supabase.co/auth/v1/.well-known/jwks.json`
2. **Provision the 12 `aptfleet_*` PostgreSQL Tables**:
   - Open **Admin Dashboard → Supabase & ZIP → SQL Schema** (or call `GET /api/admin/database/schema`), copy the full PostgreSQL DDL script (`CREATE TABLE IF NOT EXISTS` + Row-Level Security policies), and execute it in your Supabase **SQL Editor**.
3. **Create Supabase Storage Buckets**:
   - In Supabase **Storage → New bucket**:
     - `aptfleet-media` (**Public** — storefront assets, vehicle imagery, media mirrors)
     - `aptfleet-backups` (**Private** — automated JSON state snapshots and disaster-recovery backups)
4. **Verify & Auto-Sync**:
   - Open **Admin Dashboard → Supabase & ZIP**, check live latency, JWKS reachability, and bucket checks, enable **Auto-Sync**, and click **Sync Now**.

### B. Disconnect & Fallback Safely
- Clearing or removing `SUPABASE_SECRET_KEY` from server secrets switches persistence gracefully to `local_json_fallback` (`/.apex_admin_state.json`) without crashing the storefront or API server.
- Before switching environments, export a redacted JSON/SQL backup or a full **Project ZIP Archive (`v2.4.0`)** from **Admin Dashboard → Supabase & ZIP**.

### C. Capabilities
- **12 Normalized Tables**: `aptfleet_site_state`, `aptfleet_users`, `aptfleet_sessions`, `aptfleet_deposit_requests`, `aptfleet_deposit_records`, `aptfleet_transaction_audits`, `aptfleet_investments`, `aptfleet_investment_activities`, `aptfleet_blog_posts`, `aptfleet_won_prizes`, `aptfleet_newsletter_subscribers`, and `aptfleet_ai_logs`.
- **Table CRUD Explorer**: Inspect live rows, insert/update validated JSON records, and delete records via strict allowlists (`isAllowedSupabaseTable`, `isSafeRecordKey`) and prototype-pollution guards.
- **One-Click Exports & Project ZIP**: Download sanitized `.json` snapshots, `.sql` DDL schemas, or full project ZIP bundles (`README.md`, `.env.example`, `supabase/schema.sql`, source code, and sanitized DB backup with all secrets stripped).

### D. Security Boundaries & Limitations
- **Never expose `SUPABASE_SECRET_KEY` to browsers**: All privileged reads/writes via `@supabase/server` and `@supabase/supabase-js` run exclusively inside `src/server/supabase.ts` and `server.ts`.
- **Parameterized Queries & RLS**: Every table enforces server allowlist validation and Supabase RLS policies; dynamic column/table injection is blocked.

---

## 3. Cloudflare Connect, Edge CDN & Deploy (`aptfleet.store`)

### A. Best Connect Process
1. **Create a scoped API Token** in Cloudflare Dashboard → *My Profile → API Tokens → Create Custom Token* with minimal permissions:
   - `Account → Cloudflare Pages → Edit`
   - `Account → Workers Scripts → Edit`
   - `Account → D1 → Edit` *(if provisioning D1 edge cache)*
   - `Account → Workers KV Storage → Edit` *(if using KV flags)*
   - `Account → Workers R2 Storage → Edit` *(if offloading `/public/uploads` & `/public/apps-files` binaries)*
   - `Zone → DNS → Edit` *(only if automating `aptfleet.store` & `www.aptfleet.store` records)*
2. **Locate your Account ID** in the Cloudflare Dashboard sidebar.
3. **Connect securely**:
   - Either add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in server `.env`, **or** enter them inside **Admin Dashboard → Cloudflare Connect** and click **Verify & Connect Cloudflare**.
   - Tokens are stored **server-side only** in `.apex_cloudflare_secret.json` (excluded from Git and redacted from all public API responses).
4. **Generate `wrangler.toml` & Deploy**:
   - Use **Generate `wrangler.toml`** in Admin → Cloudflare Connect (exports `name = "aptfleet-store"`, `pages_build_output_dir = "dist"`, `compatibility_date`, plus optional D1 / KV / R2 bindings).
   - Build frontend (`npm run build`), then either trigger **Deploy / Test Workers & Pages** inside Admin or run `npx wrangler pages deploy dist --project-name aptfleet-store`.

### B. Disconnect & Revoke Safely
1. In **Admin Dashboard → Cloudflare Connect**, click **Disconnect Cloudflare**.
2. The server immediately removes `.apex_cloudflare_secret.json`, clears `connected: false`, and disables remote API deployments.
3. Also revoke the API token inside the Cloudflare Dashboard for full cryptographic invalidation.
4. Storefront hosting seamlessly falls back to standard Node.js (`server.ts` serving `/dist` + `/api/*`).

### C. Capabilities
- **Global Anycast Edge CDN & Zero-Egress R2 Storage**: Ideal for serving `/dist`, vehicle media, and Android `.apk` / iOS / Desktop `.exe` installer binaries (`public/apps-files/`).
- **WAF, DDoS Mitigation & TLS 1.3 (`Full (Strict)`)**: Edge rate-limiting and bot protection in front of `https://aptfleet.store/api/*` and `https://www.aptfleet.store/api/*`.
- **Cloudflare Pages & Custom Domains**: Instant preview URLs, edge caching, and automatic edge SSL certificates for both `aptfleet.store` and `www.aptfleet.store`.

### D. Limitations (Critical Engineering Notes)
- **Express + Nodemailer / Raw TCP Sockets**: Standard Cloudflare Workers run on V8 Isolates (not full Node.js sockets). SMTP mail delivery (`nodemailer` over TCP `465`/`587`), continuous background cron loops, SSE long-lived connections (`/api/live-sync/stream`), and local disk binary uploads **must continue running on a Node.js `>=22` container origin** (Cloud Run, Fly.io, Railway, VPS) behind Cloudflare Proxy — **or** replace Nodemailer with an HTTPS mail API before porting API routes to Workers.
- **SSE Proxy Buffering**: Disable edge response caching on `/api/live-sync/stream` using a Cloudflare Cache Rule (`Bypass Cache`) so SSE events stream immediately.
- **Persistent Media**: Mirror media uploads to **Supabase Storage** (`aptfleet-media`) or Cloudflare R2 so uploaded assets persist across container restarts.

---

## 4. Namecheap DNS Verification & Dual-Host SSL Sync

- Aptfleet manages DNS verification without registrar API keys: configure your `A (@)`, `CNAME (www)`, `MX`, `TXT` SPF (`v=spf1 ...`), and `_dmarc` records directly inside **Namecheap → Domain List → Manage next to `aptfleet.store` → Advanced DNS**.
- Click **Verify Live DNS & SSL** inside **Admin Dashboard → AI & Domain** to test live DNS records, TLS port 443 certificates, and HTTPS URL reachability simultaneously on **`https://aptfleet.store`** and **`https://www.aptfleet.store`**.
