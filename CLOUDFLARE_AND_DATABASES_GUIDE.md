# Cloudflare Connect & Multi-Database Architecture Guide

> Official Connect, Disconnect, Best Process, Capabilities & Limitations reference for **Apex Tesla Hub** across **Cloudflare**, **MongoDB**, **MySQL**, and **Firebase / Firestore**.

---

## 1. Architecture Summary

| Platform | Primary Role in Apex Tesla Hub | Credential / Config Location | Persistence / Hosting Mode |
| :--- | :--- | :--- | :--- |
| **Cloudflare** | Edge CDN, Pages static UI hosting, Workers edge API routing, D1/KV/R2 bindings & one-click Wrangler config/deploy | Server `.env` (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`) + `.apex_cloudflare_secret.json` (write-only) | Edge CDN + Pages/Workers (+ Hybrid origin proxy for Node.js `server.ts`) |
| **MongoDB / Atlas** | Recommended primary server document DB (12 collections synced dynamically) | Server `.env` (`MONGODB_URI`, `MONGODB_DB_NAME`) | Managed cloud document DB; auto-falls back to `.apex_admin_state.json` when disconnected |
| **MySQL** | Optional relational SQL warehouse / external RDBMS (via Cloud SQL, RDS, or Cloudflare Hyperdrive) | External SQL host + connection pooling adapter | Relational ACID tables (requires SQL adapter or origin migration if replacing MongoDB) |
| **Firebase / Firestore** | Client auth + real-time public storefront sync + strict owner-only user documents | `firebase-applet-config.json`, `firestore.rules`, Admin Google Auth | Cloud NoSQL with security rules enforced at Google edge |

---

## 2. Cloudflare Connect, Cloud, Database & Deploy

### A. Best Connect Process
1. **Create a scoped API Token** in Cloudflare Dashboard → *My Profile → API Tokens → Create Custom Token* with minimal permissions:
   - `Account → Cloudflare Pages → Edit`
   - `Account → Workers Scripts → Edit`
   - `Account → D1 → Edit` *(if provisioning D1)*
   - `Account → Workers KV Storage → Edit` *(if using KV cache)*
   - `Account → Workers R2 Storage → Edit` *(if offloading `/public/uploads` & `/public/apps-files` binaries)*
   - `Zone → DNS → Edit` *(only if attaching custom domains automatically)*
2. **Locate your Account ID** in the Cloudflare Dashboard sidebar.
3. **Connect securely**:
   - Either add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in server `.env`, **or** enter them inside **Admin Dashboard → Cloudflare Connect** and click **Verify & Connect Cloudflare**.
   - Tokens are stored **server-side only** in `.apex_cloudflare_secret.json` (excluded from Git and redacted from all public API responses).
4. **Generate `wrangler.toml` & Deploy**:
   - Use **Generate `wrangler.toml`** in Admin → Cloudflare Connect (exports `pages_build_output_dir = "dist"`, `compatibility_date`, plus optional D1 / KV / R2 bindings).
   - Build frontend (`npm run build`), then either trigger **Deploy / Test Workers & Pages** inside Admin (calls Cloudflare API verification/deployment hooks) or run `npx wrangler pages deploy dist --project-name <your-project>`.

### B. Disconnect & Revoke Safely
1. In **Admin Dashboard → Cloudflare Connect**, click **Disconnect Cloudflare**.
2. The server immediately removes `.apex_cloudflare_secret.json`, clears `connected: false`, and disables remote API deployments.
3. Also revoke the API token inside the Cloudflare Dashboard for full cryptographic invalidation.
4. Storefront hosting seamlessly falls back to standard Node.js (`server.ts` serving `/dist` + `/api/*`).

### C. Capabilities
- **Global Anycast Edge CDN & Zero-Egress R2 Storage**: Ideal for serving `/dist`, vehicle media, and Android `.apk` / iOS / Desktop `.exe` installer binaries (`public/apps-files/`).
- **WAF, DDoS Mitigation & TLS 1.3**: Edge rate-limiting and bot protection in front of `/api/*`.
- **Cloudflare Pages & Custom Domains**: Instant preview URLs, edge caching, and automatic SSL certificates.
- **D1 (SQLite at Edge) & KV**: Low-latency edge key-value flags and SQLite read replicas.

### D. Limitations (Critical Engineering Notes)
- **Express + Nodemailer / Raw TCP Sockets**: Standard Cloudflare Workers run on V8 Isolates (not full Node.js sockets). SMTP mail delivery (`nodemailer` over TCP `465`/`587`), continuous background cron loops, SSE long-lived connections (`/api/live-sync/stream`), and local disk binary uploads **must continue running on a Node.js `>=22` container origin** (Cloud Run, Fly.io, Railway, VPS) behind Cloudflare Proxy — **or** replace Nodemailer with an HTTPS mail API (Resend/SendGrid/Mailgun API) before porting API routes to Workers.
- **SSE Proxy Buffering**: Disable edge response caching on `/api/live-sync/stream` using a Cloudflare Cache Rule (`Bypass Cache`) so SSE events stream without delay.
- **R2 Recommended for Persistent App Binaries**: If you deploy frontend assets to Pages while scaling Express containers horizontally, store `.apk`/`.exe` uploads in Cloudflare R2 or shared persistent volume so files don't vanish across container restarts.

---

## 3. MongoDB / MongoDB Atlas

### A. Best Connect & Disconnect Process
- **Connect**: Set `MONGODB_URI` (SRV connection string with least-privilege DB user) and `MONGODB_DB_NAME` (default `apex_tesla_hub`) in `.env` or container secrets. Restart `server.ts` or click **Sync / Reconnect** inside **Admin → Site Editor → Database**.
- **Disconnect**: Clear/remove `MONGODB_URI` from environment and restart. The server gracefully degrades to `local_json_fallback` (`/.apex_admin_state.json`) without crashing.

### B. Capabilities
- Automatically manages **12 normalized collections**: `users`, `sessions`, `deposit_requests`, `deposit_records`, `transaction_audits`, `investments`, `investment_activities`, `blog_posts`, `won_prizes`, `user_notifications`, `newsletter_subscribers`, and `site_state`.
- Durable storage across container restarts, horizontal deployments, and backups (`GET /api/admin/database/export`).

### C. Limitations
- Requires outbound network access from your server to MongoDB Atlas (configure IP Allowlist or PrivateLink) and TLS connectivity.
- Server-side `sessions` still synchronize to memory and MongoDB; setting `sessionTimeoutMinutes` + `sessionIdleTimeoutMinutes` applies on every authenticated request.

---

## 4. MySQL (Cloud SQL / AWS RDS / PlanetScale / Hyperdrive)

### A. Best Connect & Disconnect Process
- **Connect**: Provision a managed MySQL 8+ instance (Google Cloud SQL, AWS RDS, PlanetScale, or DigitalOcean Managed MySQL). Configure TLS certificates (`SSL_MODE=REQUIRED`) and private VPC or authorized CIDR access.
- If connecting from **Cloudflare Workers**, create a **Cloudflare Hyperdrive** config (`wrangler hyperdrive create <name> --connection-string="mysql://..."`) to pool TCP connections from the edge.
- Add a relational driver (`mysql2` or `drizzle-orm/mysql2`) on the Node backend to map `users`, `ledger_records`, `app_releases`, `app_download_logs`, and `partners` to SQL tables.
- **Disconnect**: Drain write pool (`pool.end()`), remove `DATABASE_URL`, and revert persistence adapter to MongoDB or Firestore.

### B. Capabilities
- Strict ACID transactions, foreign-key integrity on financial balances & withdrawal locks, SQL reporting views, and point-in-time recovery backups.

### C. Limitations
- **Not enabled natively out-of-the-box**: Apex Tesla Hub ships wired for **Firestore + MongoDB + Local JSON + Cloudflare Workers/D1/KV/R2 metadata**; migrating transactional state to MySQL requires adding a `mysql2` connection pool and SQL schema migrations.
- **Edge Workers Constraint**: Standard HTTP Workers cannot open persistent MySQL TCP connections without Cloudflare Hyperdrive or a REST proxy.

---

## 5. Firebase & Firestore

### A. Best Connect & Disconnect Process
- **Connect**: Configure `/firebase-applet-config.json` and deploy `/firestore.rules` (always validate first via `npx eslint firestore.rules`). In `/admin`, use **Connect Cloud Sync** to sign in with an authorized Google Admin email so non-secret storefront configs sync bidirectionally.
- **Disconnect**: Revoke Admin Firebase auth session in `/admin`, clear `FIREBASE_API_KEY` if server-side ID token verification is disabled, or remove `firebase-applet-config.json` if running purely on Node + MongoDB.

### B. Capabilities
- Real-time client listeners (`onSnapshot`), instant rule-based field validation (`firestore.rules`), Google OAuth identity, and zero server-ops scaling for public storefront catalogs (`partners_catalog`, `app_releases`, `app_popup_config`, `blog_posts`, `seo_settings`).

### C. Limitations & Mandatory Security Boundaries
- **Never store secrets in Firestore public config**: SMTP passwords, Cloudflare API tokens (`CLOUDFLARE_API_TOKEN`), admin passcodes, HMAC keys, and user OTP hashes MUST stay strictly server-side in `server.ts` / `.apex_cloudflare_secret.json` / `.env`.
- **1 MiB Document Limit & Query Indexing**: Store large downloadable binaries (`.apk`, `.ipa`, `.exe`) in Cloudflare R2 or `/public/apps-files/` (never base64-encoded inside Firestore documents).
- **Rules Linting Required**: Every modification to `firestore.rules` must pass `npx eslint firestore.rules` and obey `/security_spec.md` invariants.
