# Security Summary

Apex Tesla Hub has been audited, extended, and hardened across authentication, session/cookie lifetimes, benefit gating, file upload safety, Firestore security rules, and view isolation:

- **Non-Mandatory Signup Verification & Server-Side Benefit Gating**: New customer accounts are created active without mandatory email OTP confirmation at signup (`requireEmailVerificationForNewUsers: false`) and immediately receive 10 complimentary welcome spins (plus referral bonus spins when referred). However, `isUserEmailVerifiedForBenefits` / `requireEmailVerifiedForBenefits` enforce email verification (`20`-minute expiring 6-digit OTP via `/api/auth/resend-verification` & `/api/auth/verify-email`, or Admin Override via `/api/auth/admin/users/:userId/override-verification`) before permitting daily streak rewards, content/share earnings, app download rewards (`+15` free spins + fixed USD), withdrawals, free vehicle shipment fee execution, or order tracking access.
- **Session, Token & Cookie Expiry + Brute-Force Protection**: Server sessions (`apex_sid` `HttpOnly` cookie and bearer session tokens) enforce synchronized absolute expiry (`sessionTimeoutMinutes`, default `1440`) and inactivity idle expiry (`sessionIdleTimeoutMinutes`, default `120`), purging expired sessions, clearing cookies cleanly on timeout/logout, rate-limiting login/OTP attempts, and returning explicit failure vs. success confirmation states.
- **Admin vs. Customer View Isolation**: Admin sessions strictly lock out customer storefront views, menus, footer, and interactive promos on the client (`App.tsx`, `Navbar.tsx`, `Footer.tsx`, `AppDownloadPromoPopup.tsx`) while server RBAC (`requireAdmin` + `requirePrivilege`) blocks customer tokens (`403`) on `/api/auth/admins`, `/api/auth/admin/security-settings`, `/api/apps/analytics`, and `/api/admin/cloudflare/*`.
- **Safe File Uploads, Secrets Isolation & Unknown API Routing**: Admin-uploaded app packages (`.apk`, `.ipa`, `.exe`, `.dmg`, `.msi`, `.zip`, `.deb`, `.appimage`, `.mobileconfig`) are extension/size-validated (`<= 50 MB`) and served with `X-Content-Type-Options: nosniff`; Cloudflare API tokens stay exclusively in server-side `.apex_cloudflare_secret.json` / `process.env` (excluded from public `/api/admin/state` and `.gitignore`); unknown `/api/*` routes return JSON `404` instead of SPA HTML; `firestore.rules` passes `npx eslint firestore.rules` with `0` errors.

## PoC Verification

All checks were executed against the compiled TypeScript/Vite build and live Express server on `http://127.0.0.1:3000`:

1. **Build, TypeScript & Firestore Rules**:
   - `npm run lint` (`tsc --noEmit`): exited `0`.
   - Vite production build (`compile_applet`): succeeded cleanly.
   - `npx eslint firestore.rules`: exited `0`.
2. **Signup Welcome Spins, Session Cookie Expiry & 20-Min OTP Gating**:
   - `POST /api/auth/signup` with referral code returned `201`, `emailVerified: false`, `requiresEmailVerification: false`, `HttpOnly` `apex_sid` cookie with `Max-Age=86400`, and `welcome_referral_10_plus_spins` (`12` spins on `POST /api/promotions/claim-welcome-spins`).
   - All `7` gated endpoints (`POST /api/streak/checkin`, `POST /api/engagement/claim`, `POST /api/withdrawals/requests`, `POST /api/apps/app-android-apk/claim-reward`, `POST /api/won-prizes/pay-fees`, `GET /api/tracking/APEX-TRACK-123`, `GET /api/orders`) returned `403 EMAIL_VERIFICATION_REQUIRED_FOR_ACTION` while unverified.
   - `POST /api/auth/verify-email` with invalid OTP returned `400 OTP_INVALID` (`4 attempt(s) remaining`); `POST /api/auth/logout` revoked session (`GET /api/auth/me` returned `401`).
3. **Verified Benefit Access, App Rewards & RBAC Isolation**:
   - Verified customer session (`POST /api/auth/demo-customer`) accessed `GET /api/orders` (`200`), claimed `POST /api/apps/app-pc-desktop/claim-reward` (`200`, `usdAwarded: 20`, `spinsAwarded: 15`), was blocked from duplicate claim (`409 alreadyClaimed: true`), and received `403` across `/api/auth/admins`, `/api/auth/admin/security-settings`, `/api/apps/analytics`, and `/api/admin/cloudflare/status`.
4. **Auto-Blog 2-Link Internal SEO, Partners & Cloudflare Secret Hygiene**:
   - All `48` stored blog posts returned `minLinks: 2` / `maxLinks: 2` `/?tab=blog&post=<slug>` internal links.
   - Public `/api/partners` returned `8` partners (Bitcoin, USDT, TRON, XRP, X, TikTok, EV & Institutional Finance); `/api/admin/state` confirmed no `cloudflare_config.apiToken` or user records exposed.
