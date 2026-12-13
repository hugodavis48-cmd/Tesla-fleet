# Aptfleet (`aptfleet.shop`) — Platform Migration & Security Walkthrough (`v2.4.0`)

## Summary of Implemented Features
- **Supabase Persistence, Storage & Live Monitor**: Replaced prior MongoDB/Firestore database adapters with `@supabase/server`, `@supabase/supabase-js`, and `jose` JWKS token verification across 12 allowlisted `aptfleet_*` PostgreSQL tables plus Supabase Storage bucket backups (`aptfleet-media` and `aptfleet-backups`). Added Admin real-time connection monitor, sync log viewer, table CRUD explorer, auto-sync scheduling, SQL/JSON exports, and one-click Project ZIP bundling (`v2.4.0`).
- **Multi-AI Orchestrator**: Built server-side AI routing across Google Gemini (`@google/genai`), Anthropic Claude, and OpenAI GPT with per-feature switches, daily limits, live connection tests, and inference activity logs in Admin.
- **Namecheap DNS & SSL Sync (`aptfleet.shop`)**: Added live DNS (`A`, `AAAA`, `CNAME`, `MX`, `SPF`, `DMARC`, `NS`) and TLS certificate inspection alongside optional Namecheap XML API host synchronization and email configuration (`support@aptfleet.shop` & `admin@aptfleet.shop`).
- **Aptfleet Rebrand & Fleet Status Animations**: Rebranded customer storefront, Admin suite, emails, generated PDFs/SVGs, and documentation to **Aptfleet** (`aptfleet.shop`), and added accessible CSS pulse animations (`.fleet-status-badge` / `.fleet-status-dot` with `prefers-reduced-motion`) across fleet views.

---

# Security Summary

- **Strict Server-Side Secret Isolation**: `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `NAMECHEAP_API_KEY`, `CLOUDFLARE_API_TOKEN`, and `SMTP_PASS` are read exclusively from server `process.env` or write-only server vaults—never bundled with `VITE_` client exposure, never written to runtime JSON state, and automatically redacted by `sanitizeSnapshotForExport()` in DB exports and Project ZIP bundles.
- **Injection & Prototype-Pollution Defenses**:
  - Supabase table CRUD routes enforce `isAllowedSupabaseTable()` against the explicit 12-table `aptfleet_*` allowlist and validate record identifiers via `isSafeRecordKey()` (blocking `__proto__`, `constructor`, `prototype`, and unsafe characters).
  - Outbound HTML emails, SVG renders, and invoice outputs escape interpolated user data (`escapeHtml` / `escapeXml`) and filter unsafe URL schemes (`sanitizeDisplayUrl`).
- **SSRF, Path Traversal & Pay-Gating**:
  - Domain verification strictly validates public hostnames (`isValidPublicHostname`, blocking `localhost`, `.local`, `.internal`, `.arpa`); outbound webhook connectors validate HTTPS and reject loopback/private/link-local targets.
  - Private digital deliverables remain confined under `/private_digital_files/` outside `/public/` with `path.basename()` + directory prefix containment, `X-Content-Type-Options: nosniff`, and payment verification before revealing keys or download links.
- **Authentication, Session & Treasury Integrity**:
  - Admin endpoints enforce `authenticateToken` + `requireAdmin` + RBAC scope checks (`super_admin`), backed by `scryptSync` password hashes, `HttpOnly` `SameSite=Lax` cookies, absolute/idle expirations, rate limiters, and HMAC-signed ledger records with atomic withdrawal refund locking.

## PoC Verification

- **Build & Type Safety**: Verified zero TypeScript compiler errors (`npm run lint` / `tsc --noEmit`), production Vite bundle compilation (`npm run build`), and ESLint checks (`npm run lint` / `lint_applet`).
- **Secret Scan**: Audited source tree and generated Project ZIP exclusion rules to confirm no hardcoded provider secrets or `.env` files are exposed or included in client bundles or downloadable archives.
- **Unauthenticated Access Rejection**: Confirmed protected admin endpoints (such as `GET /api/admin/database/status` and `POST /api/withdrawals/requests`) return HTTP `401` without a valid authenticated session token.
- **Runtime Smoke Checks**: Verified `/` serves HTTP `200` and `/api/health` + `/api/live-sync/version` respond cleanly with JSON telemetry on port `3000`.
