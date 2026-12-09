# Security Specification: Apex Tesla Hub Firestore Rules

## 1. Data Invariants
- Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
- Client writes to `/users/{userId}` can never set `role` to anything other than `"customer"`.
- `uid`, `email`, `authProvider`, `role`, and `createdAt` are immutable after document creation.
- All string fields enforce explicit maximum lengths and IDs enforce `^[a-zA-Z0-9_-]+$`.
- Timestamps (`createdAt`, `updatedAt`) must equal `request.time` via `serverTimestamp()`.
- `/admins/{adminId}` cannot be written from client SDKs; only existing/bootstrapped admins may read admin records.
- `/site_config/seo`, `/page_seo/{pageId}`, and `/media_assets/{assetId}` contain only non-PII public site branding/SEO data; reads are public and writes are strictly restricted to verified admins (`isAdmin()`).
- `/admin_settings/{sectionId}` permits explicit `get` for non-secret storefront sections (`site_settings`, `currencies`, `feature_toggles`, `faqs`, `navigation_menus`, `site_pages`, `app_releases`, `app_popup_config`, `partners_catalog`, etc.), while sensitive admin slices (`smtp_config`, `cloudflare_config`, `app_download_logs`, `won_prizes`, `engagement_rewards`) and collection `list` are strictly restricted to `isAdmin()`.
- `/engagement_activities/{activityId}` stores immutable, non-PII user dwell time and social share events; `userId` must match `request.auth.uid`, `createdAt == request.time`, and only the owning verified user or an admin can read/list matching records.
- `/deposit_records/{recordId}` stores server/admin-verified deposit records (`remainingUsd <= usdEquivalent`, immutable `txHash`/`userId`/`createdAt`); clients cannot mint or inflate their own deposit records via Firestore SDK.
- `/deposit_requests/{requestId}` stores owner-submitted manual deposit requests (`status == 'pending'` on create, `userId == request.auth.uid`, immutable financial/reference fields); only verified admins can confirm (`approved`) or decline (`rejected`).
- `/transaction_audits/{auditId}` stores immutable payment cross-reference audit logs (`allow update: if false`) restricted to `isAdmin()` or owning verified user.
- No collection permits blanket `list` queries on PII or secret operational settings.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated `get` on `/users/u1` -> PERMISSION_DENIED.
2. Unauthenticated `create` on `/users/u1` -> PERMISSION_DENIED.
3. Authenticated user `u2` reading `/users/u1` -> PERMISSION_DENIED (PII isolation).
4. Authenticated user `u1` creating `/users/u1` with `role: "admin"` -> PERMISSION_DENIED (privilege escalation).
5. Authenticated user `u1` creating `/users/u1` with `uid: "u2"` -> PERMISSION_DENIED (identity spoofing).
6. Authenticated user `u1` creating `/users/u1` with an extra shadow field `isVerified: true` -> PERMISSION_DENIED (`hasOnly` check).
7. Authenticated user `u1` creating `/users/u1` with `email_verified: false` -> PERMISSION_DENIED.
8. Authenticated user `u1` creating `/users/u1` with a 2KB `userId` document ID -> PERMISSION_DENIED (`isValidId`).
9. Authenticated user `u1` updating `/users/u1` with forged past `updatedAt` timestamp -> PERMISSION_DENIED (`request.time`).
10. Authenticated user `u1` updating `/users/u1` to mutate immutable `createdAt` or `role` -> PERMISSION_DENIED.
11. Authenticated non-admin writing to `/site_config/seo`, `/page_seo/home`, `/admin_settings/site_settings`, or `/media_assets/a1` -> PERMISSION_DENIED.
12. Unauthenticated or non-admin reading `/admin_settings/smtp_config` or listing `/admin_settings` -> PERMISSION_DENIED.
13. Authenticated user `u1` forging `/engagement_activities/a1` with `userId: "u2"` or modifying an existing activity record -> PERMISSION_DENIED.
14. Authenticated non-admin creating or inflating `/deposit_records/dep1` or mutating `/transaction_audits/aud1` -> PERMISSION_DENIED.
15. Authenticated non-admin creating `/deposit_requests/req1` with `status: "approved"` or self-updating `/deposit_requests/req1` to `"approved"` -> PERMISSION_DENIED.
