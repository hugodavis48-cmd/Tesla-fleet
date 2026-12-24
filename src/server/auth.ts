import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  sendRegistrationNotificationEmail,
  sendEmailVerificationCodeEmail,
  sendPasswordResetCodeEmail,
} from './mailer.ts';
import {
  upsertUserInSupabase,
  deleteUserInSupabase,
  upsertSessionInSupabase,
  revokeUserSessionsInSupabase,
  syncOrHydrateAuthWithSupabase,
  verifySupabaseJwtToken,
  fetchUserRowFromSupabase,
  isSupabaseConnected,
} from './supabase.ts';
import {
  authBurstLimiter,
  clearSessionCookie,
  extractSessionTokenFromRequest,
  getCookieSecuritySummary,
  getRequestClientIp,
  isValidIdentifierParam,
  sanitizeSafeHttpUrl,
  setSessionCookie,
  stripControlChars,
} from './security.ts';

export type AdminPrivilege =
  | 'super_admin'
  | 'manage_admins'
  | 'manage_users'
  | 'manage_investments'
  | 'manage_cars_store'
  | 'manage_withdrawals'
  | 'manage_site_cms'
  | 'manage_marketing'
  | 'manage_fleet_ops';

export const ALL_ADMIN_PRIVILEGES: AdminPrivilege[] = [
  'super_admin',
  'manage_admins',
  'manage_users',
  'manage_investments',
  'manage_cars_store',
  'manage_withdrawals',
  'manage_site_cms',
  'manage_marketing',
  'manage_fleet_ops',
];

export interface ServerSession {
  id: string;
  token: string;
  userId: string;
  device: string;
  ip: string;
  loginAt: string;
  expiresAt: string;
  lastActive: string;
  status: 'active' | 'revoked' | 'expired';
}

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: 'customer' | 'admin';
  adminRoleLabel?: string;
  adminPrivileges?: AdminPrivilege[];
  avatar: string;
  bio: string;
  location: string;
  preferredServiceCenter: string;
  phone: string;
  walletAddress: string;
  twoFactorEnabled: boolean;
  pinSet: boolean;
  pin?: string;
  memberSince: string;
  tier: 'Standard' | 'Plaid Member' | 'Founders Club';
  referralCode: string;
  referredBy?: string;
  referralEarningsUsd: number;
  referralCount: number;
  referredUsers: any[];
  accountStatus?: 'active' | 'suspended' | 'flagged' | 'banned';
  themePreference?: 'dark' | 'light' | 'blue';
  emailVerified?: boolean;
  emailVerifiedAt?: string;
  emailVerificationWaivedByAdmin?: boolean;
  verificationOverrideByAdminEmail?: string;
  verificationSource?: 'email_otp' | 'google_oauth' | 'admin_manual' | 'legacy' | 'supabase_auth';
  verificationCodeHash?: string;
  verificationCodeExpiresAt?: number;
  verificationCodeAttempts?: number;
  verificationLastSentAt?: number;
  passwordResetCodeHash?: string;
  passwordResetExpiresAt?: number;
  passwordResetAttempts?: number;
  passwordResetLastSentAt?: number;
  referralCredited?: boolean;
  emailVerificationRewardClaimed?: boolean;
  ageConfirmed18Plus?: boolean;
  ageConfirmedAt?: string;
  updatedAt?: string;
}

export interface GoogleAuthSetupConfig {
  providerMode: 'firebase_popup' | 'google_oauth';
  clientId: string;
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket: string;
  messagingSenderId: string;
  authorizedRedirectUrl: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface AuthSecurityConfig {
  requireEmailVerificationForNewUsers: boolean;
  requireEmailVerificationForExistingUsers: boolean;
  requireEmailVerifyForRewards: boolean;
  maxPasswordAttempts: number;
  lockoutMinutes: number;
  verificationCodeTtlMinutes: number;
  sessionTimeoutMinutes: number;
  sessionIdleTimeoutMinutes: number;
  passwordResetEnabled: boolean;
  passwordResetMaxAttempts: number;
  googleAuthEnabled: boolean;
  googleAuthConfig: GoogleAuthSetupConfig;
  googleAuthClientSecretConfigured?: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

// Server-only write-only secret storage (never returned in public or admin GET payloads)
let storedGoogleClientSecret = '';

function sanitizeGoogleAuthConfig(
  incoming: Partial<GoogleAuthSetupConfig> | undefined,
  prev: GoogleAuthSetupConfig,
  actorEmail?: string
): GoogleAuthSetupConfig {
  const cleanStr = (v: unknown, fallback: string, maxLen = 300): string => {
    if (typeof v !== 'string') return fallback;
    return stripControlChars(v.trim(), maxLen);
  };
  const providerMode =
    incoming?.providerMode === 'google_oauth' || incoming?.providerMode === 'firebase_popup'
      ? incoming.providerMode
      : prev.providerMode || 'firebase_popup';
  const rawRedirect = cleanStr(incoming?.authorizedRedirectUrl, prev.authorizedRedirectUrl || '', 300);
  const authorizedRedirectUrl = rawRedirect
    ? sanitizeSafeHttpUrl(rawRedirect) || ''
    : '';
  return {
    providerMode,
    clientId: cleanStr(incoming?.clientId, prev.clientId || '', 240),
    apiKey: cleanStr(incoming?.apiKey, prev.apiKey || '', 180),
    authDomain: cleanStr(incoming?.authDomain, prev.authDomain || '', 200),
    projectId: cleanStr(incoming?.projectId, prev.projectId || '', 160),
    appId: cleanStr(incoming?.appId, prev.appId || '', 200),
    storageBucket: cleanStr(incoming?.storageBucket, prev.storageBucket || '', 200),
    messagingSenderId: cleanStr(incoming?.messagingSenderId, prev.messagingSenderId || '', 80),
    authorizedRedirectUrl,
    updatedAt: actorEmail ? new Date().toISOString() : prev.updatedAt,
    updatedBy: actorEmail || prev.updatedBy,
  };
}

let authSecurityConfig: AuthSecurityConfig = {
  requireEmailVerificationForNewUsers: false,
  requireEmailVerificationForExistingUsers: false,
  requireEmailVerifyForRewards: true,
  maxPasswordAttempts: 5,
  lockoutMinutes: 15,
  verificationCodeTtlMinutes: 20,
  sessionTimeoutMinutes: 1440,
  sessionIdleTimeoutMinutes: 120,
  passwordResetEnabled: true,
  passwordResetMaxAttempts: 5,
  googleAuthEnabled: false,
  googleAuthConfig: {
    providerMode: 'firebase_popup',
    clientId: '',
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: '',
    storageBucket: '',
    messagingSenderId: '',
    authorizedRedirectUrl: '',
  },
  updatedAt: new Date().toISOString(),
  updatedBy: 'system',
};

export function isGoogleClientSecretConfigured(): boolean {
  return Boolean(
    storedGoogleClientSecret.trim() || String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim()
  );
}

export function getAuthSecurityConfig(): AuthSecurityConfig {
  return {
    ...authSecurityConfig,
    googleAuthEnabled: Boolean(authSecurityConfig.googleAuthEnabled),
    googleAuthConfig: { ...authSecurityConfig.googleAuthConfig },
    googleAuthClientSecretConfigured: isGoogleClientSecretConfigured(),
  };
}

export function getSessionMaxAgeSeconds(): number {
  const mins = Math.max(15, Math.min(43200, Math.round(Number(authSecurityConfig.sessionTimeoutMinutes) || 1440)));
  return mins * 60;
}

export function computeSessionExpiryIso(): string {
  return new Date(Date.now() + getSessionMaxAgeSeconds() * 1000).toISOString();
}

export function isUserEmailVerifiedForBenefits(user: StoredUser | null | undefined): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!authSecurityConfig.requireEmailVerifyForRewards) return true;
  if (user.emailVerified === true) return true;
  if (user.emailVerified === undefined && !authSecurityConfig.requireEmailVerificationForExistingUsers) return true;
  if (user.emailVerificationWaivedByAdmin === true) return true;
  if (user.verificationSource === 'google_oauth' || user.verificationSource === 'admin_manual') return true;
  return false;
}

export function updateAuthSecurityConfig(
  patch: Partial<AuthSecurityConfig>,
  actorEmail = 'admin',
  options?: { broadcast?: boolean; syncExternal?: boolean; updatedAt?: string }
): AuthSecurityConfig {
  authSecurityConfig = {
    requireEmailVerificationForNewUsers:
      typeof patch.requireEmailVerificationForNewUsers === 'boolean'
        ? patch.requireEmailVerificationForNewUsers
        : authSecurityConfig.requireEmailVerificationForNewUsers,
    requireEmailVerificationForExistingUsers:
      typeof patch.requireEmailVerificationForExistingUsers === 'boolean'
        ? patch.requireEmailVerificationForExistingUsers
        : authSecurityConfig.requireEmailVerificationForExistingUsers,
    requireEmailVerifyForRewards:
      typeof patch.requireEmailVerifyForRewards === 'boolean'
        ? patch.requireEmailVerifyForRewards
        : authSecurityConfig.requireEmailVerifyForRewards,
    maxPasswordAttempts: Math.max(
      3,
      Math.min(15, Math.round(Number(patch.maxPasswordAttempts ?? authSecurityConfig.maxPasswordAttempts) || 5))
    ),
    lockoutMinutes: Math.max(
      5,
      Math.min(180, Math.round(Number(patch.lockoutMinutes ?? authSecurityConfig.lockoutMinutes) || 15))
    ),
    verificationCodeTtlMinutes: Math.max(
      5,
      Math.min(60, Math.round(Number(patch.verificationCodeTtlMinutes ?? authSecurityConfig.verificationCodeTtlMinutes) || 20))
    ),
    sessionTimeoutMinutes: Math.max(
      15,
      Math.min(43200, Math.round(Number(patch.sessionTimeoutMinutes ?? authSecurityConfig.sessionTimeoutMinutes) || 1440))
    ),
    sessionIdleTimeoutMinutes: Math.max(
      5,
      Math.min(1440, Math.round(Number(patch.sessionIdleTimeoutMinutes ?? authSecurityConfig.sessionIdleTimeoutMinutes) || 120))
    ),
    passwordResetEnabled:
      typeof patch.passwordResetEnabled === 'boolean'
        ? patch.passwordResetEnabled
        : authSecurityConfig.passwordResetEnabled,
    passwordResetMaxAttempts: Math.max(
      3,
      Math.min(10, Math.round(Number(patch.passwordResetMaxAttempts ?? authSecurityConfig.passwordResetMaxAttempts) || 5))
    ),
    googleAuthEnabled:
      typeof patch.googleAuthEnabled === 'boolean'
        ? patch.googleAuthEnabled
        : Boolean(authSecurityConfig.googleAuthEnabled),
    googleAuthConfig: patch.googleAuthConfig
      ? sanitizeGoogleAuthConfig(patch.googleAuthConfig, authSecurityConfig.googleAuthConfig, actorEmail)
      : { ...authSecurityConfig.googleAuthConfig },
    updatedAt: options?.updatedAt || new Date().toISOString(),
    updatedBy: actorEmail,
  };
  const snapshot = getAuthSecurityConfig();
  if (options?.syncExternal !== false) {
    try {
      authSecurityChangeHook?.(snapshot);
    } catch {
      // non-fatal sync error
    }
  }
  persistAuthStore(
    options?.broadcast === false ? [] : ['users', 'security_policy', 'site_state']
  );
  return snapshot;
}

export function syncAuthSecurityConfigFromExternal(
  incoming: Partial<AuthSecurityConfig> | null | undefined
): AuthSecurityConfig {
  if (!incoming || typeof incoming !== 'object') {
    return getAuthSecurityConfig();
  }
  const currentTs = authSecurityConfig.updatedAt ? Date.parse(authSecurityConfig.updatedAt) : 0;
  const incomingTs = incoming.updatedAt ? Date.parse(String(incoming.updatedAt)) : 0;
  const isIncomingNewer =
    Number.isFinite(incomingTs) &&
    incomingTs > 0 &&
    (!Number.isFinite(currentTs) || currentTs <= 0 || incomingTs > currentTs);
  if (!isIncomingNewer) {
    return getAuthSecurityConfig();
  }
  return updateAuthSecurityConfig(incoming, incoming.updatedBy || 'system', {
    broadcast: false,
    syncExternal: false,
    updatedAt: String(incoming.updatedAt),
  });
}

// In-memory persistent database for users and sessions
const usersDatabase: Map<string, StoredUser> = new Map();
const sessionsDatabase: Map<string, ServerSession> = new Map();
const AUTH_STORE_FILE = path.join(process.cwd(), '.apex_auth_sessions.json');
let adminPasscodeClaimed = false;

type WelcomeReferralHook = (params: { userId: string; email?: string; referralCode?: string }) => void;
let welcomeReferralHook: WelcomeReferralHook | null = null;

export function registerWelcomeReferralHook(hook: WelcomeReferralHook) {
  welcomeReferralHook = hook;
}

type PostSignupSpinsHook = (params: { userId: string; email: string; referredBy?: string }) => void;
let postSignupSpinsHook: PostSignupSpinsHook | null = null;

export function registerPostSignupSpinsHook(hook: PostSignupSpinsHook) {
  postSignupSpinsHook = hook;
}

type AuthStateChangeHook = (scopes?: string[]) => void;
let authStateChangeHook: AuthStateChangeHook | null = null;

export function registerAuthStateChangeHook(hook: AuthStateChangeHook) {
  authStateChangeHook = hook;
}

type AuthSecurityChangeHook = (policy: AuthSecurityConfig) => void;
let authSecurityChangeHook: AuthSecurityChangeHook | null = null;

export function registerAuthSecurityChangeHook(hook: AuthSecurityChangeHook) {
  authSecurityChangeHook = hook;
}

type EmailVerifiedRewardHook = (params: { userId: string; email: string; name: string }) => void;
let emailVerifiedRewardHook: EmailVerifiedRewardHook | null = null;

export function registerEmailVerifiedRewardHook(hook: EmailVerifiedRewardHook) {
  emailVerifiedRewardHook = hook;
}

// ============================================================================
// BRUTE-FORCE & MULTIPLE PASSWORD ATTEMPT PROTECTION
// ============================================================================
const OTP_RESEND_COOLDOWN_MS = 45 * 1000;

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil?: number;
}

const failedAttemptsByEmail = new Map<string, AttemptRecord>();
const failedAttemptsByIp = new Map<string, AttemptRecord>();
const failedPasswordChangeByUser = new Map<string, AttemptRecord>();
const failedOtpByEmail = new Map<string, AttemptRecord>();

function getLockoutWindowMs(): number {
  return Math.max(5, Math.min(180, authSecurityConfig.lockoutMinutes || 15)) * 60 * 1000;
}

function getMaxEmailAttempts(): number {
  return Math.max(3, Math.min(15, authSecurityConfig.maxPasswordAttempts || 5));
}

function getMaxIpAttempts(): number {
  return Math.max(10, getMaxEmailAttempts() * 3);
}

function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOneTimeCode(code: string, userId: string): string {
  return crypto.createHash('sha256').update(`${code.trim()}:${userId}`).digest('hex');
}

function checkAttemptRecord(store: Map<string, AttemptRecord>, key: string): { locked: boolean; retryAfterSec: number } {
  const rec = store.get(key);
  if (!rec) return { locked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (rec.lockedUntil && rec.lockedUntil > now) {
    return { locked: true, retryAfterSec: Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000)) };
  }
  if (now - rec.firstAttemptAt > getLockoutWindowMs()) {
    store.delete(key);
  }
  return { locked: false, retryAfterSec: 0 };
}

function recordAttemptFailure(store: Map<string, AttemptRecord>, key: string, maxAttempts: number): {
  lockedNow: boolean;
  attemptsRemaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  const windowMs = getLockoutWindowMs();
  let rec = store.get(key);
  if (!rec || now - rec.firstAttemptAt > windowMs) {
    rec = { count: 0, firstAttemptAt: now };
  }
  rec.count += 1;
  if (rec.count >= maxAttempts) {
    rec.lockedUntil = now + windowMs;
    store.set(key, rec);
    return {
      lockedNow: true,
      attemptsRemaining: 0,
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }
  store.set(key, rec);
  return {
    lockedNow: false,
    attemptsRemaining: Math.max(0, maxAttempts - rec.count),
    retryAfterSec: 0,
  };
}

function getConfiguredAdminPasscode(): string {
  return String(process.env.ADMIN_ACCESS_PASSCODE || '').trim();
}

function timingSafeCompareStrings(aStr: string, bStr: string): boolean {
  const aHash = crypto.createHash('sha256').update(aStr).digest();
  const bHash = crypto.createHash('sha256').update(bStr).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function validatePasswordStrength(password: string, minLen = 8): string | null {
  if (!password || typeof password !== 'string') {
    return 'Password is required.';
  }
  if (password.length < minLen) {
    return `Password must be at least ${minLen} characters long.`;
  }
  if (password.length > 128) {
    return 'Password must not exceed 128 characters.';
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Password must include both letters and at least one number or special character.';
  }
  return null;
}

function persistAuthStore(scopes: string[] = ['users']) {
  try {
    const activeSessions: ServerSession[] = [];
    const now = Date.now();
    for (const sess of sessionsDatabase.values()) {
      if (sess.status === 'active' && new Date(sess.expiresAt).getTime() > now) {
        activeSessions.push(sess);
      }
    }
    const payload = {
      adminPasscodeClaimed,
      authSecurityConfig,
      storedGoogleClientSecret: storedGoogleClientSecret || undefined,
      users: Array.from(usersDatabase.values()),
      sessions: activeSessions.slice(-200),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(AUTH_STORE_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  } catch {
    // non-fatal on read-only fs
  }
  if (scopes.length > 0) {
    try {
      authStateChangeHook?.(scopes);
    } catch {
      // non-fatal live sync hook error
    }
  }
}

function hydrateAuthStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(AUTH_STORE_FILE, 'utf-8'));
    if (typeof raw.adminPasscodeClaimed === 'boolean') {
      adminPasscodeClaimed = raw.adminPasscodeClaimed;
    }
    if (typeof raw.storedGoogleClientSecret === 'string') {
      storedGoogleClientSecret = raw.storedGoogleClientSecret.trim();
    }
    if (raw.authSecurityConfig && typeof raw.authSecurityConfig === 'object') {
      authSecurityConfig = {
        ...authSecurityConfig,
        ...raw.authSecurityConfig,
        // Ensure Google Sign-In stays strictly OFF by default if missing from older saved state
        googleAuthEnabled:
          typeof raw.authSecurityConfig.googleAuthEnabled === 'boolean'
            ? raw.authSecurityConfig.googleAuthEnabled
            : false,
        googleAuthConfig: sanitizeGoogleAuthConfig(
          raw.authSecurityConfig.googleAuthConfig,
          authSecurityConfig.googleAuthConfig
        ),
      };
    }
    if (Array.isArray(raw.users)) {
      for (const u of raw.users) {
        if (u && u.email) {
          usersDatabase.set(String(u.email).toLowerCase(), u);
        }
      }
    }
    if (Array.isArray(raw.sessions)) {
      const now = Date.now();
      for (const s of raw.sessions) {
        if (s && s.token && s.status === 'active' && new Date(s.expiresAt).getTime() > now) {
          sessionsDatabase.set(s.token, s);
        }
      }
    }
  } catch {
    // ignore corrupt auth store
  }
}

// Helper to hash password using scrypt
export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

// Helper to verify password using constant-time comparison
export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const a = Buffer.from(hash, 'hex');
    const b = Buffer.from(expectedHash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

// Generate secure 64-char token
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Helper to sanitize user (strip sensitive password hash, salt, and OTP verification/reset secrets)
export function sanitizeUser(user: StoredUser, activeSessionToken?: string) {
  const userSessions = Array.from(sessionsDatabase.values())
    .filter((s) => s.userId === user.id)
    .sort((a, b) => new Date(b.loginAt).getTime() - new Date(a.loginAt).getTime());

  const activeSession = activeSessionToken
    ? sessionsDatabase.get(activeSessionToken)
    : userSessions.find((s) => s.status === 'active');

  const {
    passwordHash,
    passwordSalt,
    pin,
    verificationCodeHash,
    verificationCodeExpiresAt,
    verificationCodeAttempts,
    verificationLastSentAt,
    passwordResetCodeHash,
    passwordResetExpiresAt,
    passwordResetAttempts,
    passwordResetLastSentAt,
    ...safeUser
  } = user;
  return {
    ...safeUser,
    pinSet: Boolean(user.pinSet || pin),
    accountStatus: user.accountStatus || 'active',
    emailVerified: user.emailVerified !== undefined ? Boolean(user.emailVerified) : true,
    emailVerificationWaivedByAdmin: Boolean(user.emailVerificationWaivedByAdmin),
    verificationOverrideByAdminEmail: user.verificationOverrideByAdminEmail,
    verificationSource: user.verificationSource || 'legacy',
    ageConfirmed18Plus: user.ageConfirmed18Plus !== undefined ? Boolean(user.ageConfirmed18Plus) : true,
    ageConfirmedAt: user.ageConfirmedAt,
    activeSession: activeSession
      ? {
          id: activeSession.id,
          token: activeSession.token,
          device: activeSession.device,
          ip: activeSession.ip,
          loginAt: activeSession.loginAt,
          expiresAt: activeSession.expiresAt,
          status: activeSession.status,
        }
      : undefined,
    sessionHistory: userSessions.slice(0, 10).map((s) => ({
      id: s.id,
      token: s.token.substring(0, 8) + '...',
      device: s.device,
      ip: s.ip,
      loginAt: s.loginAt,
      expiresAt: s.expiresAt,
      status: s.status,
    })),
  };
}

// Pre-seed demo user accounts with runtime-generated cryptographic password hashes (no hardcoded credentials)
function seedInitialUsers() {
  if (usersDatabase.size === 0) {
    // 1. Alex Vance (Customer Demo — accessible via passwordless POST /api/auth/demo-customer sandbox endpoint)
    const alexCreds = hashPassword(crypto.randomBytes(24).toString('hex'));
    const alexUser: StoredUser = {
      id: 'usr-apex-001',
      name: 'Alex Vance',
      email: 'alex.vance@aptfleet.store',
      passwordHash: alexCreds.hash,
      passwordSalt: alexCreds.salt,
      role: 'customer',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      bio: 'Tesla owner and enthusiast since 2021. Loving track days with my Model S Plaid and custom Satin Stealth wrap.',
      location: 'Fremont, CA',
      preferredServiceCenter: 'Aptfleet Fremont Technology Center',
      phone: '+1 (555) 837-5290',
      walletAddress: '0x9E218C4FaB06A4dD23c945b9E52aF3eA48972',
      twoFactorEnabled: true,
      pinSet: true,
      memberSince: 'March 2024',
      tier: 'Plaid Member',
      accountStatus: 'active',
      emailVerified: true,
      verificationSource: 'legacy',
      referralCode: 'APEX-ALEX-99',
      referralEarningsUsd: 350.0,
      referralCount: 3,
      referredUsers: [
        {
          id: 'ref-01',
          name: 'Marcus Vance',
          email: 'marcus.v@tesla-club.org',
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
          date: '2026-10-24',
          status: 'deposit_completed',
          depositAmountUsd: 1200,
          earnedCreditUsd: 120,
          bonusSpinsEarned: 2,
        },
        {
          id: 'ref-02',
          name: 'Sarah Connor',
          email: 'sarah.c@cyberbeast.io',
          avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
          date: '2026-10-28',
          status: 'deposit_completed',
          depositAmountUsd: 500,
          earnedCreditUsd: 100,
          bonusSpinsEarned: 2,
        },
      ],
    };
    usersDatabase.set(alexUser.email.toLowerCase(), alexUser);

    // 2. Admin Operations User (Root Super-Admin — uses ADMIN_ACCESS_PASSCODE env var or one-time /api/auth/admin/claim setup)
    const initialAdminSecret = getConfiguredAdminPasscode() || crypto.randomBytes(32).toString('hex');
    const adminCreds = hashPassword(initialAdminSecret);
    if (getConfiguredAdminPasscode()) {
      adminPasscodeClaimed = true;
    }
    const adminUser: StoredUser = {
      id: 'usr-apex-admin-01',
      name: 'Admin Operations',
      email: 'admin@aptfleet.store',
      passwordHash: adminCreds.hash,
      passwordSalt: adminCreds.salt,
      role: 'admin',
      adminRoleLabel: 'Root Super-Admin',
      adminPrivileges: [...ALL_ADMIN_PRIVILEGES],
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      bio: 'Executive Fleet Operations & Telematics Director for Aptfleet (aptfleet.store).',
      location: 'Austin Gigafactory Hub',
      preferredServiceCenter: 'Aptfleet Austin Gigafactory Hub',
      phone: '+1 (800) 837-5290',
      walletAddress: '0xADMIN71C94Bf25aB24041b6F9E1314B15b1285cDFeB7c',
      twoFactorEnabled: true,
      pinSet: true,
      memberSince: 'January 2024',
      tier: 'Founders Club',
      referralCode: 'APEX-ADMIN-HQ',
      referralEarningsUsd: 1250.0,
      referralCount: 14,
      referredUsers: [],
    };
    usersDatabase.set(adminUser.email.toLowerCase(), adminUser);

    // 3-10. Additional Global Demo Customers for Realistic Fleet & User Activity
    const demoCustCreds = hashPassword(crypto.randomBytes(24).toString('hex'));
    const additionalDemoUsers: Array<{
      id: string;
      name: string;
      email: string;
      location: string;
      preferredServiceCenter: string;
      phone: string;
      avatar: string;
      bio: string;
      tier: 'Standard' | 'Plaid Member' | 'Founders Club';
      referralCode: string;
      memberSince: string;
      referralEarningsUsd: number;
      referralCount: number;
    }> = [
      {
        id: 'usr-003',
        name: 'Marcus Vance',
        email: 'marcus.v@tesla-club.org',
        location: 'San Jose, CA',
        preferredServiceCenter: 'Apex Fremont Technology Center',
        phone: '+1 (408) 555-0199',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        bio: 'Model 3 Performance track driver. Carbon fiber addict.',
        tier: 'Standard',
        referralCode: 'APEX-MARC-44',
        memberSince: 'October 2026',
        referralEarningsUsd: 120.0,
        referralCount: 1,
      },
      {
        id: 'usr-004',
        name: 'Sarah Connor',
        email: 'sarah.c@cyberbeast.io',
        location: 'Reno, NV',
        preferredServiceCenter: 'Apex Nevada Battery Operations',
        phone: '+1 (775) 555-4012',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
        bio: 'Cybertruck Cyberbeast daily driver. Overland camping enthusiast.',
        tier: 'Plaid Member',
        referralCode: 'APEX-CYBR-99',
        memberSince: 'October 2026',
        referralEarningsUsd: 100.0,
        referralCount: 1,
      },
      {
        id: 'usr-005',
        name: 'Kenji Sato',
        email: 'kenji.sato@plaid-tokyo.jp',
        location: 'Tokyo, Japan',
        preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
        phone: '+81 90 5555 4321',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        bio: 'Tesla Roadster reservation holder and Supercharger node staker.',
        tier: 'Standard',
        referralCode: 'APEX-KENJI-01',
        memberSince: 'November 2026',
        referralEarningsUsd: 0,
        referralCount: 0,
      },
      {
        id: 'usr-006',
        name: 'Elena Rostova',
        email: 'elena.r@apex-ev.de',
        location: 'Berlin, Germany',
        preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
        phone: '+49 30 5558 1920',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
        bio: 'Gigafactory Berlin fleet investor & Model Y Performance owner.',
        tier: 'Founders Club',
        referralCode: 'APEX-ELENA-88',
        memberSince: 'June 2025',
        referralEarningsUsd: 640.0,
        referralCount: 5,
      },
      {
        id: 'usr-007',
        name: 'Mateo Silva',
        email: 'mateo.silva@miami-plaid.com',
        location: 'Miami, FL',
        preferredServiceCenter: 'Apex Austin Gigafactory Hub',
        phone: '+1 (305) 555-7741',
        avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
        bio: 'Cybertruck Foundation owner • Crypto treasury & TSLA options trader.',
        tier: 'Plaid Member',
        referralCode: 'APEX-MATEO-77',
        memberSince: 'February 2026',
        referralEarningsUsd: 420.0,
        referralCount: 4,
      },
      {
        id: 'usr-008',
        name: 'Chloe Beaumont',
        email: 'chloe.b@ev-london.co.uk',
        location: 'London, UK',
        preferredServiceCenter: 'Apex Berlin Super-Hub Europe',
        phone: '+44 20 7946 0821',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
        bio: 'Right-hand drive Model X Plaid owner & Robotaxi yield pool partner.',
        tier: 'Plaid Member',
        referralCode: 'APEX-CHLOE-21',
        memberSince: 'April 2026',
        referralEarningsUsd: 210.0,
        referralCount: 2,
      },
      {
        id: 'usr-009',
        name: 'Liam O\'Connor',
        email: 'liam.oc@pacific-ev.io',
        location: 'Seattle, WA',
        preferredServiceCenter: 'Apex Fremont Technology Center',
        phone: '+1 (206) 555-3194',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
        bio: 'Model 3 Highland Stealth PPF collector & Supercharger staker.',
        tier: 'Standard',
        referralCode: 'APEX-LIAM-55',
        memberSince: 'August 2026',
        referralEarningsUsd: 75.0,
        referralCount: 1,
      },
      {
        id: 'usr-010',
        name: 'Priya Nair',
        email: 'priya.nair@austin-grid.io',
        location: 'Austin, TX',
        preferredServiceCenter: 'Apex Austin Gigafactory Hub',
        phone: '+1 (512) 555-8830',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80',
        bio: 'Grid energy engineer • Megapack & Model Y dual-motor fleet partner.',
        tier: 'Founders Club',
        referralCode: 'APEX-PRIYA-10',
        memberSince: 'May 2025',
        referralEarningsUsd: 890.0,
        referralCount: 7,
      },
    ];

    for (const demo of additionalDemoUsers) {
      usersDatabase.set(demo.email.toLowerCase(), {
        id: demo.id,
        name: demo.name,
        email: demo.email,
        passwordHash: demoCustCreds.hash,
        passwordSalt: demoCustCreds.salt,
        role: 'customer',
        avatar: demo.avatar,
        bio: demo.bio,
        location: demo.location,
        preferredServiceCenter: demo.preferredServiceCenter,
        phone: demo.phone,
        walletAddress: `0x${crypto.createHash('sha256').update(demo.email).digest('hex').slice(0, 40)}`,
        twoFactorEnabled: false,
        pinSet: false,
        memberSince: demo.memberSince,
        tier: demo.tier,
        referralCode: demo.referralCode,
        referralEarningsUsd: demo.referralEarningsUsd,
        referralCount: demo.referralCount,
        referredUsers: [],
      });
    }
  }
}

seedInitialUsers();
hydrateAuthStore();

export async function initAuthSupabaseStorage() {
  const result = await syncOrHydrateAuthWithSupabase({
    usersMap: usersDatabase,
    sessionsMap: sessionsDatabase,
  });
  if (result.source === 'supabase') {
    persistAuthStore();
  }
  return result;
}

async function reconcileUserWithSupabaseRow(
  user: StoredUser
): Promise<{ updated: boolean; revoked: boolean }> {
  if (!isSupabaseConnected() || !user?.email) {
    return { updated: false, revoked: false };
  }
  try {
    const row = await fetchUserRowFromSupabase(user.email);
    if (!row || !row.payload_json || typeof row.payload_json !== 'object') {
      return { updated: false, revoked: false };
    }
    const remote = row.payload_json as Partial<StoredUser>;
    const remoteTs = row.updated_at ? Date.parse(String(row.updated_at)) : 0;
    const localTs = user.updatedAt ? Date.parse(String(user.updatedAt)) : 0;
    const remoteIsNewer = !localTs || (Number.isFinite(remoteTs) && remoteTs > localTs);
    if (!remoteIsNewer) {
      return { updated: false, revoked: false };
    }

    let changed = false;
    const nextRole =
      row.role === 'admin' || remote.role === 'admin'
        ? 'admin'
        : row.role === 'customer' || remote.role === 'customer'
        ? 'customer'
        : user.role;

    if (nextRole !== user.role) {
      user.role = nextRole;
      changed = true;
    }
    if (Array.isArray(remote.adminPrivileges)) {
      const validPrivs = Array.from(
        new Set(
          remote.adminPrivileges.filter((p): p is AdminPrivilege =>
            ALL_ADMIN_PRIVILEGES.includes(p as AdminPrivilege)
          )
        )
      );
      const prevKey = JSON.stringify([...(user.adminPrivileges || [])].sort());
      const nextKey = JSON.stringify([...validPrivs].sort());
      if (prevKey !== nextKey) {
        user.adminPrivileges = validPrivs;
        changed = true;
      }
    }
    if (typeof remote.adminRoleLabel === 'string' && remote.adminRoleLabel !== user.adminRoleLabel) {
      user.adminRoleLabel = stripControlChars(remote.adminRoleLabel, 80);
      changed = true;
    }
    if (
      (remote.tier === 'Standard' || remote.tier === 'Plaid Member' || remote.tier === 'Founders Club') &&
      remote.tier !== user.tier
    ) {
      user.tier = remote.tier;
      changed = true;
    }
    if (
      (remote.accountStatus === 'active' ||
        remote.accountStatus === 'suspended' ||
        remote.accountStatus === 'flagged' ||
        remote.accountStatus === 'banned') &&
      remote.accountStatus !== user.accountStatus
    ) {
      user.accountStatus = remote.accountStatus;
      changed = true;
    }
    if (typeof remote.emailVerified === 'boolean' && remote.emailVerified !== user.emailVerified) {
      user.emailVerified = remote.emailVerified;
      changed = true;
    }
    if (
      typeof remote.emailVerificationWaivedByAdmin === 'boolean' &&
      remote.emailVerificationWaivedByAdmin !== user.emailVerificationWaivedByAdmin
    ) {
      user.emailVerificationWaivedByAdmin = remote.emailVerificationWaivedByAdmin;
      changed = true;
    }
    if (
      (remote.themePreference === 'dark' ||
        remote.themePreference === 'light' ||
        remote.themePreference === 'blue') &&
      remote.themePreference !== user.themePreference
    ) {
      user.themePreference = remote.themePreference;
      changed = true;
    }
    if (typeof remote.name === 'string' && remote.name.trim() && remote.name !== user.name) {
      user.name = stripControlChars(remote.name, 120);
      changed = true;
    }

    const revoked = user.accountStatus === 'banned' || user.accountStatus === 'suspended';
    if (revoked) {
      for (const sess of sessionsDatabase.values()) {
        if (sess.userId === user.id && sess.status === 'active') {
          sess.status = 'revoked';
        }
      }
      changed = true;
    }

    if (changed) {
      user.updatedAt = row.updated_at || new Date().toISOString();
      persistAuthStore(['users']);
    }
    return { updated: changed, revoked };
  } catch {
    return { updated: false, revoked: false };
  }
}

function isSessionExpiredOrIdle(session: ServerSession): { invalid: boolean; reason?: string } {
  const now = Date.now();
  if (new Date(session.expiresAt).getTime() <= now) {
    return { invalid: true, reason: 'Session has expired. Please sign in again.' };
  }
  const idleMinutes = Math.max(5, Math.min(1440, Number(authSecurityConfig.sessionIdleTimeoutMinutes) || 120));
  const lastActiveMs = new Date(session.lastActive || session.loginAt).getTime();
  if (Number.isFinite(lastActiveMs) && now - lastActiveMs > idleMinutes * 60 * 1000) {
    return { invalid: true, reason: `Session timed out after ${idleMinutes} minutes of inactivity.` };
  }
  return { invalid: false };
}

export function getAuthenticatedUser(req: Request): StoredUser | null {
  const token = extractSessionTokenFromRequest(req);
  if (!token) return null;
  const session = sessionsDatabase.get(token);
  if (!session || session.status !== 'active') return null;
  const check = isSessionExpiredOrIdle(session);
  if (check.invalid) {
    session.status = 'expired';
    void upsertSessionInSupabase(session);
    return null;
  }
  const user = Array.from(usersDatabase.values()).find((u) => u.id === session.userId);
  return user || null;
}

// Session verification middleware
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const token = extractSessionTokenFromRequest(req);

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. No session token provided.' });
  }

  const session = sessionsDatabase.get(token);
  if (!session) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  if (session.status !== 'active') {
    return res.status(401).json({ error: 'Session has been revoked or terminated.' });
  }

  const check = isSessionExpiredOrIdle(session);
  if (check.invalid) {
    session.status = 'expired';
    void upsertSessionInSupabase(session);
    clearSessionCookie(req, res);
    return res.status(401).json({ error: check.reason || 'Session has expired. Please sign in again.', code: 'SESSION_EXPIRED' });
  }

  // Find user
  const user = Array.from(usersDatabase.values()).find((u) => u.id === session.userId);
  if (!user) {
    return res.status(401).json({ error: 'User associated with session not found.' });
  }
  if (user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
    session.status = 'revoked';
    clearSessionCookie(req, res);
    return res.status(403).json({ error: `Account is currently ${user.accountStatus}. Contact Aptfleet Support (support@aptfleet.store).` });
  }

  // Update session last active time
  session.lastActive = new Date().toISOString();

  // Attach to request
  (req as any).user = user;
  (req as any).session = session;
  next();
  return;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user as StoredUser | undefined;
  if (!user || user.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden: Administrator role required to perform this action.',
    });
  }
  next();
  return;
}

export function requirePrivilege(privilege: AdminPrivilege) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user as StoredUser | undefined;
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Admin access required.' });
    }
    const privileges = user.adminPrivileges || [];
    if (!privileges.includes('super_admin') && !privileges.includes(privilege)) {
      return res.status(403).json({
        error: `Insufficient admin privilege: '${privilege}' permission is required.`,
      });
    }
    next();
    return;
  };
}

export function requireSelfOrAdmin(req: Request, res: Response, next: NextFunction) {
  const user = (req as any).user as StoredUser | undefined;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const targetUserId = String(
    req.params?.userId || req.body?.userId || req.query?.userId || ''
  ).trim();
  if (user.role === 'admin') {
    return next();
  }
  if (!targetUserId || targetUserId === user.id) {
    return next();
  }
  return res.status(403).json({
    error: 'Forbidden: You can only access or modify your own account wallet and records.',
    code: 'OWNERSHIP_MISMATCH',
  });
}

export const authRouter = Router();

// 1. SIGN UP ENDPOINT
authRouter.post('/signup', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone, bio, location, preferredServiceCenter, referralCode, ageConfirmed18Plus } = req.body;

    if (ageConfirmed18Plus !== true) {
      return res.status(400).json({
        error: 'You must confirm that you are 18 years or older to create an account on this platform.',
        code: 'AGE_VERIFICATION_REQUIRED',
      });
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 200) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const passwordErr = validatePasswordStrength(password, 8);
    if (passwordErr) {
      return res.status(400).json({ error: passwordErr });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists
    if (usersDatabase.has(normalizedEmail)) {
      return res.status(409).json({
        error: 'An account with this email address already exists. Please log in instead.',
      });
    }

    // Hash password with random salt
    const { salt, hash } = hashPassword(password);

    const userName = name && typeof name === 'string' && stripControlChars(name, 120).length > 0
      ? stripControlChars(name, 120)
      : normalizedEmail.split('@')[0].toUpperCase();

    const userCode = `APEX-${userName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 5).toUpperCase()}-${Math.floor(10 + Math.random() * 90)}`;

    const verifiedSignupAvatars = [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    ];
    const userAvatar = verifiedSignupAvatars[Math.floor(Math.random() * verifiedSignupAvatars.length)];

    const verificationOtp = generateSixDigitOtp();
    const ttlMinutes = authSecurityConfig.verificationCodeTtlMinutes || 20;
    const newUserId = `usr-${Date.now()}`;

    const newUser: StoredUser = {
      id: newUserId,
      name: userName,
      email: normalizedEmail,
      passwordHash: hash,
      passwordSalt: salt,
      role: 'customer',
      avatar: userAvatar,
      bio: bio?.trim() || 'Tesla owner & enthusiast. Passionate about sustainable high-performance.',
      location: location?.trim() || 'California, USA',
      preferredServiceCenter: preferredServiceCenter?.trim() || 'Apex Fremont Technology Center',
      phone: phone?.trim() || '',
      walletAddress: `0x${crypto.randomBytes(20).toString('hex')}`,
      twoFactorEnabled: false,
      pinSet: false,
      memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      tier: 'Standard',
      referralCode: userCode,
      referredBy: referralCode?.trim()?.toUpperCase() || undefined,
      referralEarningsUsd: 0,
      referralCount: 0,
      referredUsers: [],
      accountStatus: 'active',
      emailVerified: false,
      verificationSource: 'email_otp',
      verificationCodeHash: hashOneTimeCode(verificationOtp, newUserId),
      verificationCodeExpiresAt: Date.now() + ttlMinutes * 60 * 1000,
      verificationCodeAttempts: 0,
      verificationLastSentAt: Date.now(),
      referralCredited: false,
      ageConfirmed18Plus: true,
      ageConfirmedAt: new Date().toISOString(),
    };

    usersDatabase.set(normalizedEmail, newUser);
    // Automatically credit new user welcome free spins (10 + referred bonus) on registration
    try {
      postSignupSpinsHook?.({ userId: newUser.id, email: newUser.email, referredBy: newUser.referredBy });
    } catch {
      // non-fatal spin init
    }
    persistAuthStore();
    void upsertUserInSupabase(newUser);

    // Dispatch verification OTP email when verification is mandatory during signup; otherwise user can request OTP anytime via mini popup or Dashboard
    let verificationMailStatus: string = 'deferred';
    let verificationMailHost = '';
    if (authSecurityConfig.requireEmailVerificationForNewUsers) {
      try {
        const otpMailRes = await sendEmailVerificationCodeEmail({
          email: newUser.email,
          name: newUser.name,
          code: verificationOtp,
          ttlMinutes,
        });
        verificationMailStatus = otpMailRes.status;
        verificationMailHost = otpMailRes.host;
      } catch (otpMailErr) {
        console.warn('[Signup OTP Mailer] Failed to dispatch verification code:', otpMailErr);
      }
    }

    // If Admin explicitly switches mandatory pre-login verification ON, pause session until OTP code confirmed
    if (authSecurityConfig.requireEmailVerificationForNewUsers) {
      return res.status(201).json({
        success: true,
        requiresEmailVerification: true,
        code: 'EMAIL_VERIFICATION_REQUIRED',
        verificationRequiredEmail: newUser.email,
        verificationCodeTtlMinutes: ttlMinutes,
        emailNotificationStatus: verificationMailStatus,
        smtpChannel: 'users_otp',
        smtpHost: verificationMailHost,
        message:
          verificationMailStatus === 'delivered'
            ? `Account created! Enter the 6-digit verification code sent to ${newUser.email} via Users Management SMTP to activate your dashboard.`
            : `Account created! Verification OTP for ${newUser.email} is queued (expires in ${ttlMinutes} minutes).`,
      });
    }

    // Default flow: Email verification during signup is NOT mandatory — establish session immediately & grant welcome spins
    const token = generateToken();
    const userAgent = req.headers['user-agent'] || 'Web Browser';
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

    const session: ServerSession = {
      id: `sess-${Date.now()}`,
      token,
      userId: newUser.id,
      device: userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Browser',
      ip: clientIp.replace('::ffff:', ''),
      loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      expiresAt: computeSessionExpiryIso(),
      lastActive: new Date().toISOString(),
      status: 'active',
    };

    sessionsDatabase.set(token, session);
    if (newUser.referredBy && welcomeReferralHook && !newUser.referralCredited) {
      newUser.referralCredited = true;
      welcomeReferralHook({ userId: newUser.id, email: newUser.email, referralCode: newUser.referredBy });
    }
    persistAuthStore();
    void upsertSessionInSupabase(session);
    setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

    let emailNotificationStatus: string = verificationMailStatus;
    try {
      const mailRes = await sendRegistrationNotificationEmail({
        email: newUser.email,
        name: newUser.name,
        tier: newUser.tier,
        location: newUser.location,
        referralCode: newUser.referralCode,
        provider: 'email',
      });
      emailNotificationStatus = mailRes.status;
    } catch (mailErr) {
      console.warn('[Signup Mailer] Failed to dispatch welcome email:', mailErr);
    }

    return res.status(201).json({
      success: true,
      requiresEmailVerification: false,
      message: 'Account successfully registered and secured session established.',
      emailNotificationStatus,
      token,
      user: sanitizeUser(newUser, token),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error: any) {
    console.error('Error during signup:', error);
    return res.status(500).json({ error: 'Registration failed due to an internal error.' });
  }
});

// 1A-VERIFY: VERIFY SIGNUP / EXISTING ACCOUNT EMAIL WITH 6-DIGIT CODE
authRouter.post('/verify-email', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const emailRaw = String(req.body?.email || '').trim().toLowerCase();
    const codeRaw = String(req.body?.code || '').replace(/\s+/g, '').trim();
    const clientIp = getRequestClientIp(req);

    if (!emailRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!/^\d{6}$/.test(codeRaw)) {
      return res.status(400).json({ error: 'Enter the valid 6-digit verification code sent to your email.' });
    }

    const ipLock = checkAttemptRecord(failedAttemptsByIp, clientIp);
    if (ipLock.locked) {
      res.setHeader('Retry-After', String(ipLock.retryAfterSec));
      return res.status(429).json({
        error: `Too many failed verification attempts. Try again in ${Math.ceil(ipLock.retryAfterSec / 60)} minute(s).`,
        code: 'BRUTE_FORCE_LOCKOUT',
        retryAfterSeconds: ipLock.retryAfterSec,
      });
    }

    const otpLock = checkAttemptRecord(failedOtpByEmail, `verify:${emailRaw}`);
    if (otpLock.locked) {
      res.setHeader('Retry-After', String(otpLock.retryAfterSec));
      return res.status(429).json({
        error: `Verification temporarily locked after too many wrong codes. Try again in ${Math.ceil(otpLock.retryAfterSec / 60)} minute(s).`,
        code: 'OTP_LOCKED',
        retryAfterSeconds: otpLock.retryAfterSec,
      });
    }

    const user = usersDatabase.get(emailRaw);
    if (!user || !user.verificationCodeHash || !user.verificationCodeExpiresAt) {
      recordAttemptFailure(failedOtpByEmail, `verify:${emailRaw}`, getMaxEmailAttempts());
      return res.status(400).json({
        error: 'Verification code is invalid or expired. Please request a fresh code.',
      });
    }

    if (Date.now() > user.verificationCodeExpiresAt) {
      user.verificationCodeHash = undefined;
      user.verificationCodeExpiresAt = undefined;
      persistAuthStore();
      return res.status(400).json({
        error: `This verification code has expired (${authSecurityConfig.verificationCodeTtlMinutes || 20} min limit). Request a new OTP code and try again.`,
        code: 'OTP_EXPIRED',
        expired: true,
      });
    }

    const providedHash = hashOneTimeCode(codeRaw, user.id);
    if (!timingSafeCompareStrings(providedHash, user.verificationCodeHash)) {
      user.verificationCodeAttempts = (user.verificationCodeAttempts || 0) + 1;
      recordAttemptFailure(failedAttemptsByIp, clientIp, getMaxIpAttempts());
      const fail = recordAttemptFailure(failedOtpByEmail, `verify:${emailRaw}`, getMaxEmailAttempts());
      if (user.verificationCodeAttempts >= getMaxEmailAttempts() || fail.lockedNow) {
        user.verificationCodeHash = undefined;
        user.verificationCodeExpiresAt = undefined;
      }
      persistAuthStore();
      return res.status(400).json({
        error: fail.lockedNow
          ? 'Verification failed — maximum attempts reached. Please request a new OTP code to try again.'
          : `Incorrect OTP verification code. ${fail.attemptsRemaining} attempt(s) remaining or request a new OTP code.`,
        code: 'OTP_INVALID',
        attemptsRemaining: fail.attemptsRemaining,
      });
    }

    if (user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
      return res.status(403).json({
        error: `This account is currently ${user.accountStatus} and cannot be activated.`,
      });
    }

    failedOtpByEmail.delete(`verify:${emailRaw}`);
    user.emailVerified = true;
    user.emailVerifiedAt = new Date().toISOString();
    user.verificationSource = 'email_otp';
    user.verificationCodeHash = undefined;
    user.verificationCodeExpiresAt = undefined;
    user.verificationCodeAttempts = 0;

    if (user.referredBy && welcomeReferralHook && !user.referralCredited) {
      user.referralCredited = true;
      welcomeReferralHook({ userId: user.id, email: user.email, referralCode: user.referredBy });
    }
    if (!user.emailVerificationRewardClaimed && emailVerifiedRewardHook) {
      user.emailVerificationRewardClaimed = true;
      emailVerifiedRewardHook({ userId: user.id, email: user.email, name: user.name });
    }

    const existingAuthUser = getAuthenticatedUser(req);
    const existingToken = extractSessionTokenFromRequest(req);
    let activeToken = existingToken && existingAuthUser?.id === user.id ? existingToken : '';
    let session = activeToken ? sessionsDatabase.get(activeToken) : undefined;

    if (!session || session.status !== 'active') {
      activeToken = generateToken();
      const userAgent = String(req.headers['user-agent'] || 'Web Browser');
      session = {
        id: `sess-${Date.now()}`,
        token: activeToken,
        userId: user.id,
        device: userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Device',
        ip: clientIp,
        loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
        expiresAt: computeSessionExpiryIso(),
        lastActive: new Date().toISOString(),
        status: 'active',
      };
      sessionsDatabase.set(activeToken, session);
      setSessionCookie(req, res, activeToken, getSessionMaxAgeSeconds());
    }

    persistAuthStore();
    void upsertUserInSupabase(user);
    void upsertSessionInSupabase(session);

    try {
      await sendRegistrationNotificationEmail({
        email: user.email,
        name: user.name,
        tier: user.tier,
        location: user.location,
        referralCode: user.referralCode,
        provider: 'email',
      });
    } catch {
      // non-fatal welcome notification
    }

    return res.json({
      success: true,
      message: `Email verification succeeded! All platform rewards, downloads, tracking, and withdrawal privileges are now unlocked for ${user.name}.`,
      token: activeToken,
      user: sanitizeUser(user, activeToken),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (err) {
    console.error('Error verifying email code:', err);
    return res.status(500).json({ error: 'Unable to verify email code right now.' });
  }
});

// 1A-RESEND: RESEND EMAIL VERIFICATION CODE (with 45s cooldown & 20-minute OTP TTL)
authRouter.post('/resend-verification', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const authedUser = getAuthenticatedUser(req);
    const emailRaw = String(req.body?.email || authedUser?.email || '').trim().toLowerCase();
    if (!emailRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const user = usersDatabase.get(emailRaw);
    if (!user) {
      return res.json({
        success: true,
        message: 'If an unverified account exists for that email, a fresh 6-digit verification code has been sent.',
      });
    }

    if (user.verificationLastSentAt && Date.now() - user.verificationLastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - user.verificationLastSentAt)) / 1000);
      return res.status(429).json({
        error: `Please wait ${waitSec}s before requesting another verification code.`,
        retryAfterSeconds: waitSec,
      });
    }

    const otp = generateSixDigitOtp();
    const ttlMinutes = authSecurityConfig.verificationCodeTtlMinutes || 20;
    user.verificationCodeHash = hashOneTimeCode(otp, user.id);
    user.verificationCodeExpiresAt = Date.now() + ttlMinutes * 60 * 1000;
    user.verificationCodeAttempts = 0;
    user.verificationLastSentAt = Date.now();
    failedOtpByEmail.delete(`verify:${emailRaw}`);
    persistAuthStore();
    void upsertUserInSupabase(user);

    const mailRes = await sendEmailVerificationCodeEmail({
      email: user.email,
      name: user.name,
      code: otp,
      ttlMinutes,
    });

    return res.json({
      success: true,
      ttlMinutes,
      emailNotificationStatus: mailRes.status,
      smtpChannel: 'users_otp',
      smtpHost: mailRes.host,
      message:
        mailRes.status === 'delivered'
          ? `A 6-digit OTP (expires in ${ttlMinutes} minutes) was emailed to ${user.email}.`
          : `A 6-digit OTP (expires in ${ttlMinutes} minutes) was generated for ${user.email}. Check SMTP settings if not received.`,
    });
  } catch (err) {
    console.error('Error resending verification code:', err);
    return res.status(500).json({ error: 'Failed to dispatch verification email.' });
  }
});

// 1B. GOOGLE SOCIAL SIGN-UP / SIGN-IN ENDPOINT (Verifies Firebase Google ID Token)
authRouter.post('/google', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    if (!authSecurityConfig.googleAuthEnabled) {
      return res.status(403).json({
        error: 'Google sign-in is currently turned off by the administrator. Please sign in with email and password.',
        code: 'GOOGLE_AUTH_DISABLED',
      });
    }

    const { idToken, referralCode, location, preferredServiceCenter, ageConfirmed18Plus } = req.body;

    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'Google Firebase ID token is required.' });
    }

    let firebaseApiKey = String(authSecurityConfig.googleAuthConfig?.apiKey || '').trim();
    if (!firebaseApiKey) {
      firebaseApiKey = String(process.env.FIREBASE_API_KEY || '').trim();
    }
    if (!firebaseApiKey) {
      const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(configPath)) {
        const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { apiKey?: string };
        firebaseApiKey = String(firebaseConfig.apiKey || '').trim();
      }
    }
    if (!firebaseApiKey) {
      return res.status(500).json({ error: 'Firebase API key is not configured for Google sign-in.' });
    }

    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Invalid or expired Google sign-in token.' });
    }

    const verifyData = (await verifyRes.json()) as {
      users?: Array<{
        localId: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
        photoUrl?: string;
      }>;
    };

    const googleAccount = verifyData.users?.[0];
    if (!googleAccount || !googleAccount.email) {
      return res.status(401).json({ error: 'Unable to retrieve verified email from Google account.' });
    }

    const normalizedEmail = googleAccount.email.trim().toLowerCase();
    let user = usersDatabase.get(normalizedEmail);
    let isNewUser = false;

    if (user && user.role === 'admin') {
      return res.status(403).json({
        error: 'Admin accounts cannot sign in via the public customer Google portal. Please use /admin.',
      });
    }
    if (user && (user.accountStatus === 'banned' || user.accountStatus === 'suspended')) {
      return res.status(403).json({
        error: `Account is currently ${user.accountStatus}. Contact Aptfleet Support (support@aptfleet.store).`,
      });
    }

    if (!user) {
      if (ageConfirmed18Plus !== true) {
        return res.status(400).json({
          error: 'Please check the 18+ age confirmation box before creating a new account with Google.',
          code: 'AGE_VERIFICATION_REQUIRED',
        });
      }
      isNewUser = true;
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const { salt, hash } = hashPassword(randomPassword);
      const displayName =
        googleAccount.displayName?.trim() || normalizedEmail.split('@')[0].toUpperCase();
      const userCode = `APEX-${displayName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 5).toUpperCase() || 'GGL'}-${Math.floor(10 + Math.random() * 90)}`;

      user = {
        id: `usr-ggl-${googleAccount.localId.substring(0, 12)}-${Date.now()}`,
        name: displayName,
        email: normalizedEmail,
        passwordHash: hash,
        passwordSalt: salt,
        role: 'customer',
        avatar:
          googleAccount.photoUrl ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        bio: 'Verified Google Member & Aptfleet Enthusiast.',
        location: (typeof location === 'string' && location.trim()) || 'California, USA',
        preferredServiceCenter:
          (typeof preferredServiceCenter === 'string' && preferredServiceCenter.trim()) ||
          'Apex Fremont Technology Center',
        phone: '',
        walletAddress: `0x${crypto.randomBytes(20).toString('hex')}`,
        twoFactorEnabled: true,
        pinSet: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        tier: 'Standard',
        referralCode: userCode,
        referredBy: typeof referralCode === 'string' && referralCode.trim() ? referralCode.trim().toUpperCase() : undefined,
        referralEarningsUsd: 0,
        referralCount: 0,
        referredUsers: [],
        accountStatus: 'active',
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
        verificationSource: 'google_oauth',
        ageConfirmed18Plus: true,
        ageConfirmedAt: new Date().toISOString(),
      };
      usersDatabase.set(normalizedEmail, user);
      try {
        postSignupSpinsHook?.({ userId: user.id, email: user.email, referredBy: user.referredBy });
      } catch {
        // non-fatal
      }
    } else {
      if (googleAccount.photoUrl && !user.avatar) {
        user.avatar = googleAccount.photoUrl;
      }
      if (googleAccount.emailVerified && !user.emailVerified && user.verificationSource !== 'admin_manual') {
        user.emailVerified = true;
        user.emailVerifiedAt = new Date().toISOString();
        user.verificationSource = 'google_oauth';
      }
    }

    const token = generateToken();
    const userAgent = req.headers['user-agent'] || 'Web Browser';
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

    const session: ServerSession = {
      id: `sess-ggl-${Date.now()}`,
      token,
      userId: user.id,
      device: userAgent.includes('Mobile') ? 'Mobile Browser (Google OAuth)' : 'Desktop Browser (Google OAuth)',
      ip: clientIp.replace('::ffff:', ''),
      loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      expiresAt: computeSessionExpiryIso(),
      lastActive: new Date().toISOString(),
      status: 'active',
    };

    sessionsDatabase.set(token, session);
    if (isNewUser && user.referredBy && welcomeReferralHook && !user.referralCredited) {
      user.referralCredited = true;
      welcomeReferralHook({ userId: user.id, email: user.email, referralCode: user.referredBy });
    }
    persistAuthStore();
    void upsertUserInSupabase(user);
    void upsertSessionInSupabase(session);
    setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

    let emailNotificationStatus: string | undefined;
    if (isNewUser) {
      try {
        const mailRes = await sendRegistrationNotificationEmail({
          email: user.email,
          name: user.name,
          tier: user.tier,
          location: user.location,
          referralCode: user.referralCode,
          provider: 'google',
        });
        emailNotificationStatus = mailRes.status;
      } catch (mailErr) {
        console.warn('[Google Signup Mailer] Failed to dispatch welcome email:', mailErr);
      }
    }

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      isNewUser,
      emailNotificationStatus,
      message: isNewUser
        ? `Google account verified! Welcome to Aptfleet, ${user.name}.`
        : `Welcome back via Google, ${user.name}!`,
      token,
      user: sanitizeUser(user, token),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error: any) {
    console.error('Error during Google OAuth authentication:', error);
    return res.status(500).json({ error: 'Google sign-up failed due to an internal error.' });
  }
});

// 1B-2. SUPABASE AUTH SESSION EXCHANGE & PROFILE SYNC (Verifies Supabase JWT via JWKS)
authRouter.post('/supabase/session', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const authHeader = String(req.headers.authorization || '').trim();
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const accessToken =
      typeof req.body?.accessToken === 'string' && req.body.accessToken.trim()
        ? req.body.accessToken.trim()
        : bearerToken;

    if (!accessToken || accessToken.length < 20 || accessToken.length > 8192) {
      return res.status(401).json({ error: 'Valid Supabase access token is required.' });
    }

    const verified = await verifySupabaseJwtToken(accessToken);
    if (!verified.valid || !verified.payload) {
      return res.status(401).json({
        error: 'Invalid or expired Supabase session token.',
      });
    }

    const payload = verified.payload as Record<string, any>;
    const rawEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 200) {
      return res.status(401).json({ error: 'Supabase token does not contain a valid email claim.' });
    }

    const syncProfileOnly = Boolean(req.body?.syncProfileOnly);
    const referralCodeInput =
      typeof req.body?.referralCode === 'string' && req.body.referralCode.trim()
        ? req.body.referralCode.trim().toUpperCase()
        : undefined;

    // Check if caller already has a valid Express session
    const callerToken = extractSessionTokenFromRequest(req);
    const callerSession = callerToken ? sessionsDatabase.get(callerToken) : undefined;
    const callerSessionValid = Boolean(
      callerSession &&
        callerSession.status === 'active' &&
        !isSessionExpiredOrIdle(callerSession).invalid
    );

    let user = usersDatabase.get(rawEmail);
    let isNewUser = false;

    if (!user && isSupabaseConnected()) {
      const remoteRow = await fetchUserRowFromSupabase(rawEmail);
      if (remoteRow?.payload_json && typeof remoteRow.payload_json === 'object') {
        const rp = remoteRow.payload_json as Partial<StoredUser>;
        const randomCreds = hashPassword(crypto.randomBytes(32).toString('hex'));
        user = {
          ...(rp as StoredUser),
          id: String(rp.id || remoteRow.id || `usr-sb-${Date.now()}`),
          email: rawEmail,
          name: stripControlChars(String(rp.name || rawEmail.split('@')[0]), 120),
          passwordHash: rp.passwordHash || randomCreds.hash,
          passwordSalt: rp.passwordSalt || randomCreds.salt,
          role: remoteRow.role === 'admin' || rp.role === 'admin' ? 'admin' : 'customer',
          adminPrivileges: Array.isArray(rp.adminPrivileges)
            ? rp.adminPrivileges.filter((p): p is AdminPrivilege =>
                ALL_ADMIN_PRIVILEGES.includes(p as AdminPrivilege)
              )
            : undefined,
          updatedAt: remoteRow.updated_at || new Date().toISOString(),
        };
        usersDatabase.set(rawEmail, user);
      }
    }

    const callerMatchesUser = Boolean(
      user && callerSessionValid && callerSession && callerSession.userId === user.id
    );

    if (user && (user.accountStatus === 'banned' || user.accountStatus === 'suspended')) {
      return res.status(403).json({
        error: `Account is currently ${user.accountStatus}. Contact Aptfleet Support (support@aptfleet.store).`,
        code: 'ACCOUNT_RESTRICTED',
      });
    }

    // Strict portal separation: never allow unauthenticated admin sign-in through customer Supabase exchange
    if (user && user.role === 'admin' && !(callerMatchesUser && syncProfileOnly)) {
      return res.status(403).json({
        error: 'Administrator accounts must authenticate through the dedicated /admin gateway.',
      });
    }

    const userMeta =
      payload.user_metadata && typeof payload.user_metadata === 'object'
        ? (payload.user_metadata as Record<string, any>)
        : {};
    const emailVerifiedClaim = Boolean(
      payload.email_verified ?? payload.email_confirmed_at ?? userMeta.email_verified ?? true
    );

    if (!user) {
      isNewUser = true;
      const randomCreds = hashPassword(crypto.randomBytes(32).toString('hex'));
      const displayName =
        stripControlChars(
          String(userMeta.full_name || userMeta.name || rawEmail.split('@')[0]),
          120
        ) || rawEmail.split('@')[0].toUpperCase();
      const userCode = `APEX-${
        displayName.replace(/[^a-zA-Z0-9]/g, '').substring(0, 5).toUpperCase() || 'SBA'
      }-${Math.floor(10 + Math.random() * 90)}`;
      const safeAvatar =
        sanitizeSafeHttpUrl(String(userMeta.avatar_url || userMeta.picture || ''), false) ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

      user = {
        id: `usr-sb-${String(payload.sub || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 14) || Date.now()}`,
        name: displayName,
        email: rawEmail,
        passwordHash: randomCreds.hash,
        passwordSalt: randomCreds.salt,
        role: 'customer',
        avatar: safeAvatar,
        bio: 'Verified Aptfleet Member synchronized via Supabase Auth.',
        location: 'California, USA',
        preferredServiceCenter: 'Aptfleet Fremont Technology Center',
        phone: '',
        walletAddress: `0x${crypto.randomBytes(20).toString('hex')}`,
        twoFactorEnabled: true,
        pinSet: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        tier: 'Standard',
        referralCode: userCode,
        referredBy: referralCodeInput,
        referralEarningsUsd: 0,
        referralCount: 0,
        referredUsers: [],
        accountStatus: 'active',
        emailVerified: emailVerifiedClaim,
        emailVerifiedAt: emailVerifiedClaim ? new Date().toISOString() : undefined,
        verificationSource: 'supabase_auth',
        updatedAt: new Date().toISOString(),
      };
      usersDatabase.set(rawEmail, user);
      try {
        postSignupSpinsHook?.({ userId: user.id, email: user.email, referredBy: user.referredBy });
      } catch {
        // non-fatal
      }
      if (user.referredBy && welcomeReferralHook && !user.referralCredited) {
        user.referralCredited = true;
        welcomeReferralHook({ userId: user.id, email: user.email, referralCode: user.referredBy });
      }
    } else {
      const reconciled = await reconcileUserWithSupabaseRow(user);
      if (reconciled.revoked) {
        clearSessionCookie(req, res);
        return res.status(403).json({
          error: `Account is currently ${user.accountStatus}. Contact Aptfleet Support (support@aptfleet.store).`,
        });
      }
      if (emailVerifiedClaim && !user.emailVerified && user.verificationSource !== 'admin_manual') {
        user.emailVerified = true;
        user.emailVerifiedAt = new Date().toISOString();
        user.verificationSource = 'supabase_auth';
        user.updatedAt = new Date().toISOString();
      }
    }

    let session: ServerSession;
    if (callerMatchesUser && callerSession) {
      callerSession.lastActive = new Date().toISOString();
      callerSession.expiresAt = computeSessionExpiryIso();
      session = callerSession;
    } else {
      const token = generateToken();
      const userAgent = String(req.headers['user-agent'] || 'Web Browser');
      const clientIp = getRequestClientIp(req);
      session = {
        id: `sess-sb-${Date.now()}`,
        token,
        userId: user.id,
        device: userAgent.includes('Mobile') ? 'Mobile Browser (Supabase)' : 'Desktop Browser (Supabase)',
        ip: clientIp,
        loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
        expiresAt: computeSessionExpiryIso(),
        lastActive: new Date().toISOString(),
        status: 'active',
      };
      sessionsDatabase.set(token, session);
    }

    persistAuthStore(['users']);
    void upsertUserInSupabase(user);
    void upsertSessionInSupabase(session);
    setSessionCookie(req, res, session.token, getSessionMaxAgeSeconds());

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      isNewUser,
      token: session.token,
      user: sanitizeUser(user, session.token),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error: any) {
    console.error('Error synchronizing Supabase Auth session:', error);
    return res.status(500).json({ error: 'Failed to synchronize Supabase session.' });
  }
});

// 1C. PUBLIC SANDBOX DEMO CUSTOMER SESSION (Customer role ONLY, rate-limited, no hardcoded admin creds)
authRouter.post('/demo-customer', authBurstLimiter, (req: Request, res: Response) => {
  const demoUser =
    usersDatabase.get('alex.vance@aptfleet.store') ||
    usersDatabase.get('alex.vance@aptfleet.shop') ||
    usersDatabase.get('alex.vance@apex-tesla.io');
  if (!demoUser || demoUser.role !== 'customer') {
    return res.status(404).json({ error: 'Demo customer profile is unavailable.' });
  }

  const token = generateToken();
  const userAgent = String(req.headers['user-agent'] || 'Web Browser');
  const clientIp = getRequestClientIp(req);

  const session: ServerSession = {
    id: `sess-demo-${Date.now()}`,
    token,
    userId: demoUser.id,
    device: userAgent.includes('Mobile') ? 'Mobile Browser (Demo)' : 'Desktop Browser (Demo)',
    ip: clientIp,
    loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    expiresAt: computeSessionExpiryIso(),
    lastActive: new Date().toISOString(),
    status: 'active',
  };

  sessionsDatabase.set(token, session);
  persistAuthStore();
  void upsertSessionInSupabase(session);
  setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

  return res.json({
    success: true,
    message: `Signed in to Demo Customer Sandbox (${demoUser.name}).`,
    token,
    user: sanitizeUser(demoUser, token),
    session: {
      id: session.id,
      device: session.device,
      ip: session.ip,
      loginAt: session.loginAt,
      expiresAt: session.expiresAt,
    },
  });
});

// 2. CUSTOMER LOGIN ENDPOINT (Strictly rejects admin accounts & enforces configurable brute-force lockout + email verification)
authRouter.post('/login', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Both email and password are required.' });
    }
    if (password.length > 128) {
      return res.status(400).json({ error: 'Invalid credentials length.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const clientIp = getRequestClientIp(req);
    const maxEmailAttempts = getMaxEmailAttempts();
    const maxIpAttempts = getMaxIpAttempts();

    const ipLock = checkAttemptRecord(failedAttemptsByIp, clientIp);
    if (ipLock.locked) {
      res.setHeader('Retry-After', String(ipLock.retryAfterSec));
      return res.status(429).json({
        error: `Too many failed login attempts from your IP. Locked for ${Math.ceil(ipLock.retryAfterSec / 60)} minute(s).`,
        code: 'BRUTE_FORCE_LOCKOUT',
        retryAfterSeconds: ipLock.retryAfterSec,
      });
    }

    const acctLock = checkAttemptRecord(failedAttemptsByEmail, `cust:${normalizedEmail}`);
    if (acctLock.locked) {
      res.setHeader('Retry-After', String(acctLock.retryAfterSec));
      return res.status(429).json({
        error: `Account temporarily locked after repeated failed attempts. Retry in ${Math.ceil(acctLock.retryAfterSec / 60)} minute(s).`,
        code: 'ACCOUNT_LOCKED',
        retryAfterSeconds: acctLock.retryAfterSec,
      });
    }

    const user = usersDatabase.get(normalizedEmail);

    // Constant-time check or fail
    if (!user) {
      crypto.scryptSync(password, 'dummy_salt_for_timing', 64);
      recordAttemptFailure(failedAttemptsByIp, clientIp, maxIpAttempts);
      const emailFail = recordAttemptFailure(failedAttemptsByEmail, `cust:${normalizedEmail}`, maxEmailAttempts);
      if (emailFail.lockedNow) {
        res.setHeader('Retry-After', String(emailFail.retryAfterSec));
        return res.status(429).json({
          error: `Maximum login attempts reached (${maxEmailAttempts}). Account locked for ${authSecurityConfig.lockoutMinutes} minutes.`,
          code: 'ACCOUNT_LOCKED',
          retryAfterSeconds: emailFail.retryAfterSec,
        });
      }
      return res.status(401).json({
        error: `Invalid email or password combination. ${emailFail.attemptsRemaining} attempt(s) remaining before lockout.`,
        attemptsRemaining: emailFail.attemptsRemaining,
      });
    }

    // Strict separation: Admins must authenticate at the dedicated /admin portal
    if (user.role === 'admin') {
      return res.status(403).json({
        error: 'Admin accounts cannot sign in via the public customer portal. Please authenticate through the dedicated /admin gateway.',
      });
    }

    // Verify password strictly via scrypt hash
    const isMatch = verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!isMatch) {
      recordAttemptFailure(failedAttemptsByIp, clientIp, maxIpAttempts);
      const emailFail = recordAttemptFailure(failedAttemptsByEmail, `cust:${normalizedEmail}`, maxEmailAttempts);
      if (emailFail.lockedNow) {
        res.setHeader('Retry-After', String(emailFail.retryAfterSec));
        return res.status(429).json({
          error: `Maximum password attempts reached (${maxEmailAttempts}). Account locked for ${authSecurityConfig.lockoutMinutes} minutes.`,
          code: 'ACCOUNT_LOCKED',
          retryAfterSeconds: emailFail.retryAfterSec,
        });
      }
      return res.status(401).json({
        error: `Invalid email or password combination. ${emailFail.attemptsRemaining} attempt(s) remaining before temporary lockout.`,
        attemptsRemaining: emailFail.attemptsRemaining,
      });
    }

    if (user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
      return res.status(403).json({
        error: `This account is currently ${user.accountStatus}. Contact Apex support Concierge for review.`,
        code: 'ACCOUNT_RESTRICTED',
      });
    }

    // Successful password check clears brute-force counters
    failedAttemptsByEmail.delete(`cust:${normalizedEmail}`);

    // Email Verification Policy Gate (New signups vs Existing users)
    const isVerified = user.emailVerified !== undefined ? Boolean(user.emailVerified) : false;
    const isNewSignupAccount = user.verificationSource === 'email_otp';
    const requiresVerification =
      !isVerified &&
      ((isNewSignupAccount && authSecurityConfig.requireEmailVerificationForNewUsers) ||
        (!isNewSignupAccount && authSecurityConfig.requireEmailVerificationForExistingUsers));

    if (requiresVerification) {
      const hasValidCode =
        Boolean(user.verificationCodeHash) &&
        Boolean(user.verificationCodeExpiresAt && user.verificationCodeExpiresAt > Date.now());
      if (!hasValidCode) {
        const otp = generateSixDigitOtp();
        const ttlMinutes = authSecurityConfig.verificationCodeTtlMinutes || 20;
        user.verificationCodeHash = hashOneTimeCode(otp, user.id);
        user.verificationCodeExpiresAt = Date.now() + ttlMinutes * 60 * 1000;
        user.verificationCodeAttempts = 0;
        user.verificationLastSentAt = Date.now();
        persistAuthStore();
        void upsertUserInSupabase(user);
        try {
          await sendEmailVerificationCodeEmail({
            email: user.email,
            name: user.name,
            code: otp,
            ttlMinutes,
          });
        } catch {
          // queued
        }
      }
      return res.status(403).json({
        error: 'Email verification is required before signing in. Enter the 6-digit verification code sent to your email.',
        code: 'EMAIL_VERIFICATION_REQUIRED',
        requiresEmailVerification: true,
        verificationRequiredEmail: user.email,
        smtpChannel: 'users_otp',
      });
    }

    // Generate new active session
    const token = generateToken();
    const userAgent = String(req.headers['user-agent'] || 'Web Browser');

    const session: ServerSession = {
      id: `sess-${Date.now()}`,
      token,
      userId: user.id,
      device: userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Device',
      ip: clientIp,
      loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      expiresAt: computeSessionExpiryIso(),
      lastActive: new Date().toISOString(),
      status: 'active',
    };

    sessionsDatabase.set(token, session);
    persistAuthStore();
    void upsertSessionInSupabase(session);
    setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

    return res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: sanitizeUser(user, token),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error: any) {
    console.error('Error during login:', error);
    return res.status(500).json({ error: 'Authentication failed due to an internal error.' });
  }
});

// 2A. ADMIN SETUP STATUS & ONE-TIME FIRST-RUN ADMIN CREDENTIAL CLAIM
authRouter.get('/admin/status', (_req: Request, res: Response) => {
  const envConfigured = Boolean(getConfiguredAdminPasscode());
  const rootAdmin =
    Array.from(usersDatabase.values()).find((u) => u.id === 'usr-apex-admin-01' && u.role === 'admin') ||
    usersDatabase.get('admin@aptfleet.store') ||
    usersDatabase.get('admin@aptfleet.shop') ||
    usersDatabase.get('admin.ops@apex-tesla.io');
  const resolvedAdminEmail = rootAdmin?.email || 'admin@aptfleet.store';
  return res.json({
    success: true,
    envPasscodeConfigured: envConfigured,
    adminPasscodeClaimed: envConfigured || adminPasscodeClaimed,
    needsInitialSetup: !envConfigured && !adminPasscodeClaimed,
    adminEmail: resolvedAdminEmail,
    primaryAdminEmail: resolvedAdminEmail,
    minAdminPasswordLength: 10,
  });
});

authRouter.post('/admin/claim', authBurstLimiter, (req: Request, res: Response) => {
  const envPasscode = getConfiguredAdminPasscode();
  if (envPasscode || adminPasscodeClaimed) {
    return res.status(403).json({
      error: 'Administrator passcode has already been configured. Please sign in with your credentials.',
    });
  }

  const { email, password, name } = req.body || {};
  const rawEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : 'admin@aptfleet.store';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) || rawEmail.length > 200) {
    return res.status(400).json({ error: 'Please provide a valid administrator email address.' });
  }

  const pwError = validatePasswordStrength(password, 10);
  if (pwError) {
    return res.status(400).json({ error: pwError });
  }

  const rootAdmin =
    Array.from(usersDatabase.values()).find((u) => u.id === 'usr-apex-admin-01' && u.role === 'admin') ||
    usersDatabase.get('admin@aptfleet.store') ||
    usersDatabase.get('admin@aptfleet.shop') ||
    usersDatabase.get('admin.ops@apex-tesla.io');
  if (!rootAdmin) {
    return res.status(500).json({ error: 'Root administrator record is unavailable.' });
  }

  const existingByEmail = usersDatabase.get(rawEmail);
  if (existingByEmail && existingByEmail.id !== rootAdmin.id && existingByEmail.role !== 'admin') {
    return res.status(409).json({
      error: 'That email address is already registered to a customer account. Use a dedicated admin email or admin@aptfleet.store.',
    });
  }

  const prevEmailKey = rootAdmin.email.toLowerCase();
  const cleanName = typeof name === 'string' ? stripControlChars(name.trim(), 120) : '';
  const { salt, hash } = hashPassword(password);
  rootAdmin.passwordSalt = salt;
  rootAdmin.passwordHash = hash;
  rootAdmin.email = rawEmail;
  rootAdmin.emailVerified = true;
  rootAdmin.accountStatus = 'active';
  if (cleanName.length >= 2) {
    rootAdmin.name = cleanName;
  }
  rootAdmin.updatedAt = new Date().toISOString();

  if (prevEmailKey !== rawEmail) {
    usersDatabase.delete(prevEmailKey);
  }
  usersDatabase.set(rawEmail, rootAdmin);
  adminPasscodeClaimed = true;

  const clientIp = getRequestClientIp(req);
  failedAttemptsByEmail.delete(`adm:${prevEmailKey}`);
  failedAttemptsByEmail.delete(`adm:${rawEmail}`);
  failedAttemptsByEmail.delete('adm:admin@aptfleet.store');
  failedAttemptsByIp.delete(clientIp);

  const token = generateToken();
  const userAgent = String(req.headers['user-agent'] || 'Web Browser');
  const session: ServerSession = {
    id: `sess-adm-${Date.now()}`,
    token,
    userId: rootAdmin.id,
    device: userAgent.includes('Mobile') ? 'Mobile Admin Console' : 'Desktop Admin Console',
    ip: clientIp,
    loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    expiresAt: computeSessionExpiryIso(),
    lastActive: new Date().toISOString(),
    status: 'active',
  };

  sessionsDatabase.set(token, session);
  persistAuthStore();
  void upsertUserInSupabase(rootAdmin);
  void upsertSessionInSupabase(session);
  setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

  return res.json({
    success: true,
    message: `Root Administrator account activated for ${rootAdmin.email}.`,
    token,
    user: sanitizeUser(rootAdmin, token),
    session: {
      id: session.id,
      device: session.device,
      ip: session.ip,
      loginAt: session.loginAt,
      expiresAt: session.expiresAt,
    },
  });
});

// 2B. DEDICATED ADMIN LOGIN ENDPOINT (/api/auth/admin/login) with strict 5-attempt lockout
authRouter.post('/admin/login', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Admin email and password are required.' });
    }
    if (password.length > 128) {
      return res.status(400).json({ error: 'Invalid credentials length.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const clientIp = getRequestClientIp(req);

    const ipLock = checkAttemptRecord(failedAttemptsByIp, clientIp);
    if (ipLock.locked) {
      res.setHeader('Retry-After', String(ipLock.retryAfterSec));
      return res.status(429).json({
        error: `Too many failed administrator attempts from this IP. Locked for ${Math.ceil(ipLock.retryAfterSec / 60)} minute(s).`,
        code: 'BRUTE_FORCE_LOCKOUT',
        retryAfterSeconds: ipLock.retryAfterSec,
      });
    }

    const acctLock = checkAttemptRecord(failedAttemptsByEmail, `adm:${normalizedEmail}`);
    if (acctLock.locked) {
      res.setHeader('Retry-After', String(acctLock.retryAfterSec));
      return res.status(429).json({
        error: `Administrator portal locked after repeated failed attempts. Retry in ${Math.ceil(acctLock.retryAfterSec / 60)} minute(s).`,
        code: 'ACCOUNT_LOCKED',
        retryAfterSeconds: acctLock.retryAfterSec,
      });
    }

    const user =
      usersDatabase.get(normalizedEmail) ||
      (normalizedEmail === 'admin@aptfleet.store'
        ? usersDatabase.get('admin@aptfleet.shop') || usersDatabase.get('admin.ops@apex-tesla.io')
        : undefined);

    if (!user) {
      crypto.scryptSync(password, 'dummy_salt_for_timing', 64);
      recordAttemptFailure(failedAttemptsByIp, clientIp, getMaxIpAttempts());
      const fail = recordAttemptFailure(failedAttemptsByEmail, `adm:${normalizedEmail}`, getMaxEmailAttempts());
      if (fail.lockedNow) {
        res.setHeader('Retry-After', String(fail.retryAfterSec));
        return res.status(429).json({
          error: `Maximum administrator attempts reached (${getMaxEmailAttempts()}). Locked for ${authSecurityConfig.lockoutMinutes} minutes.`,
          code: 'ACCOUNT_LOCKED',
          retryAfterSeconds: fail.retryAfterSec,
        });
      }
      return res.status(401).json({
        error: `Invalid administrator credentials. ${fail.attemptsRemaining} attempt(s) remaining before lockout.`,
        attemptsRemaining: fail.attemptsRemaining,
      });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        error: 'Access Denied: This account does not hold administrator privileges.',
      });
    }

    const configuredPasscode = getConfiguredAdminPasscode();
    let isMatch = false;
    if (
      configuredPasscode &&
      (user.email.toLowerCase() === 'admin@aptfleet.store' ||
        user.email.toLowerCase() === 'admin@aptfleet.shop' ||
        user.email.toLowerCase() === 'admin.ops@apex-tesla.io')
    ) {
      // Configured ADMIN_ACCESS_PASSCODE overrides any seeded default passcode
      isMatch = timingSafeCompareStrings(password, configuredPasscode);
    } else {
      isMatch = verifyPassword(password, user.passwordSalt, user.passwordHash);
    }

    if (!isMatch) {
      recordAttemptFailure(failedAttemptsByIp, clientIp, getMaxIpAttempts());
      const fail = recordAttemptFailure(failedAttemptsByEmail, `adm:${normalizedEmail}`, getMaxEmailAttempts());
      if (fail.lockedNow) {
        res.setHeader('Retry-After', String(fail.retryAfterSec));
        return res.status(429).json({
          error: `Maximum administrator password attempts reached (${getMaxEmailAttempts()}). Account locked for ${authSecurityConfig.lockoutMinutes} minutes.`,
          code: 'ACCOUNT_LOCKED',
          retryAfterSeconds: fail.retryAfterSec,
        });
      }
      return res.status(401).json({
        error: `Invalid administrator credentials. ${fail.attemptsRemaining} attempt(s) remaining before lockout.`,
        attemptsRemaining: fail.attemptsRemaining,
      });
    }

    failedAttemptsByEmail.delete(`adm:${normalizedEmail}`);

    const token = generateToken();
    const userAgent = String(req.headers['user-agent'] || 'Web Browser');

    const session: ServerSession = {
      id: `sess-adm-${Date.now()}`,
      token,
      userId: user.id,
      device: userAgent.includes('Mobile') ? 'Mobile Admin Console' : 'Desktop Admin Console',
      ip: clientIp,
      loginAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      expiresAt: computeSessionExpiryIso(),
      lastActive: new Date().toISOString(),
      status: 'active',
    };

    sessionsDatabase.set(token, session);
    persistAuthStore();
    void upsertSessionInSupabase(session);
    setSessionCookie(req, res, token, getSessionMaxAgeSeconds());

    return res.json({
      success: true,
      message: `Executive Admin session authenticated (${user.adminRoleLabel || 'Administrator'}).`,
      token,
      user: sanitizeUser(user, token),
      session: {
        id: session.id,
        device: session.device,
        ip: session.ip,
        loginAt: session.loginAt,
        expiresAt: session.expiresAt,
      },
    });
  } catch (error: any) {
    console.error('Error during admin login:', error);
    return res.status(500).json({ error: 'Admin authentication failed due to an internal error.' });
  }
});

// 3. GET CURRENT AUTHENTICATED USER & SESSION (/me)
authRouter.get('/me', authenticateToken, async (req: Request, res: Response) => {
  const user = (req as any).user as StoredUser;
  const session = (req as any).session as ServerSession;

  const synced = await reconcileUserWithSupabaseRow(user);
  if (synced.revoked || user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
    session.status = 'revoked';
    clearSessionCookie(req, res);
    persistAuthStore(['users']);
    return res.status(401).json({
      error: `Account is currently ${user.accountStatus}. Session terminated.`,
      code: 'ACCOUNT_RESTRICTED',
    });
  }

  return res.json({
    success: true,
    token: session.token,
    user: sanitizeUser(user, session.token),
    session: {
      id: session.id,
      device: session.device,
      ip: session.ip,
      loginAt: session.loginAt,
      expiresAt: session.expiresAt,
    },
  });
});

// 4. LOGOUT ENDPOINT
authRouter.post('/logout', (req: Request, res: Response) => {
  const token = extractSessionTokenFromRequest(req);

  if (token && sessionsDatabase.has(token)) {
    const session = sessionsDatabase.get(token)!;
    session.status = 'revoked';
    persistAuthStore();
    void upsertSessionInSupabase(session);
  }
  clearSessionCookie(req, res);

  return res.json({ success: true, message: 'Session successfully revoked and user logged out.' });
});

// 5. REVOKE ALL SESSIONS (Session Management)
authRouter.post('/revoke-all-sessions', authenticateToken, (req: Request, res: Response) => {
  const user = (req as any).user as StoredUser;
  const currentSession = (req as any).session as ServerSession;

  for (const session of sessionsDatabase.values()) {
    if (session.userId === user.id && session.id !== currentSession.id) {
      session.status = 'revoked';
    }
  }
  persistAuthStore();
  void revokeUserSessionsInSupabase(user.id, currentSession.id);

  return res.json({
    success: true,
    message: 'All other active sessions have been terminated.',
    user: sanitizeUser(user, currentSession.token),
  });
});

// 6. UPDATE PROFILE & BIO DETAILS
authRouter.put('/profile', authenticateToken, (req: Request, res: Response) => {
  const user = (req as any).user as StoredUser;
  const session = (req as any).session as ServerSession;
  const {
    name,
    phone,
    bio,
    location,
    preferredServiceCenter,
    avatar,
    themePreference,
    referralCode,
    twoFactorEnabled,
    pin,
  } = req.body || {};

  if (name && typeof name === 'string') user.name = stripControlChars(name, 120);
  if (phone !== undefined) user.phone = stripControlChars(phone, 40);
  if (bio !== undefined) user.bio = stripControlChars(bio, 500);
  if (location !== undefined) user.location = stripControlChars(location, 120);
  if (preferredServiceCenter !== undefined) {
    user.preferredServiceCenter = stripControlChars(preferredServiceCenter, 160);
  }
  if (avatar && typeof avatar === 'string') {
    const safeAvatar = sanitizeSafeHttpUrl(avatar, true);
    if (safeAvatar) {
      user.avatar = safeAvatar;
    }
  }
  if (themePreference === 'dark' || themePreference === 'light' || themePreference === 'blue') {
    user.themePreference = themePreference;
  }
  if (typeof referralCode === 'string' && referralCode.trim()) {
    const cleanRef = referralCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanRef.length >= 3 && cleanRef.length <= 20) {
      const taken = Array.from(usersDatabase.values()).some(
        (u) => u.id !== user.id && u.referralCode?.toUpperCase() === cleanRef
      );
      if (taken) {
        return res.status(409).json({ error: 'That custom referral code is already claimed by another member.' });
      }
      user.referralCode = cleanRef;
    }
  }
  if (typeof twoFactorEnabled === 'boolean') {
    user.twoFactorEnabled = twoFactorEnabled;
  }
  if (typeof pin === 'string' && /^\d{4,8}$/.test(pin.trim())) {
    const { salt, hash } = hashPassword(pin.trim());
    user.pin = `${salt}:${hash}`;
    user.pinSet = true;
  }
  user.updatedAt = new Date().toISOString();
  persistAuthStore(['users']);
  void upsertUserInSupabase(user);

  return res.json({
    success: true,
    message: 'Profile and security settings updated successfully.',
    user: sanitizeUser(user, session.token),
  });
});

// 7. CHANGE PASSWORD (Protected with 5-attempt lockout on wrong current password)
authRouter.put('/change-password', authenticateToken, authBurstLimiter, (req: Request, res: Response) => {
  const user = (req as any).user as StoredUser;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ error: 'Both current password and new password are required.' });
  }
  if (currentPassword.length > 128) {
    return res.status(400).json({ error: 'Invalid current password length.' });
  }

  const lockStatus = checkAttemptRecord(failedPasswordChangeByUser, user.id);
  if (lockStatus.locked) {
    res.setHeader('Retry-After', String(lockStatus.retryAfterSec));
    return res.status(429).json({
      error: `Password verification locked for ${Math.ceil(lockStatus.retryAfterSec / 60)} minute(s) after repeated wrong attempts.`,
      retryAfterSeconds: lockStatus.retryAfterSec,
    });
  }

  const pwError = validatePasswordStrength(newPassword, 8);
  if (pwError) {
    return res.status(400).json({ error: pwError });
  }

  const isCurrentValid = verifyPassword(currentPassword, user.passwordSalt, user.passwordHash);
  if (!isCurrentValid) {
    const fail = recordAttemptFailure(failedPasswordChangeByUser, user.id, getMaxEmailAttempts());
    return res.status(401).json({
      error: `Current password provided is incorrect. ${fail.attemptsRemaining} attempt(s) remaining.`,
    });
  }

  failedPasswordChangeByUser.delete(user.id);
  const { salt, hash } = hashPassword(newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  persistAuthStore();
  void upsertUserInSupabase(user);

  return res.json({
    success: true,
    message: 'Password successfully changed and encrypted.',
  });
});

// 7B. REQUEST PASSWORD RESET CODE (Anti-enumeration, brute-force & cooldown protected)
authRouter.post('/password-reset/request', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    if (!authSecurityConfig.passwordResetEnabled) {
      return res.status(403).json({
        error: 'Self-service password reset is currently disabled by administrator security policy.',
      });
    }

    const emailRaw = String(req.body?.email || '').trim().toLowerCase();
    const clientIp = getRequestClientIp(req);
    if (!emailRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return res.status(400).json({ error: 'Please enter a valid registered email address.' });
    }

    const ipLock = checkAttemptRecord(failedAttemptsByIp, clientIp);
    if (ipLock.locked) {
      res.setHeader('Retry-After', String(ipLock.retryAfterSec));
      return res.status(429).json({
        error: `Too many requests from your IP. Wait ${Math.ceil(ipLock.retryAfterSec / 60)} minute(s).`,
        retryAfterSeconds: ipLock.retryAfterSec,
      });
    }

    const resetLock = checkAttemptRecord(failedOtpByEmail, `reset:${emailRaw}`);
    if (resetLock.locked) {
      res.setHeader('Retry-After', String(resetLock.retryAfterSec));
      return res.status(429).json({
        error: `Password reset temporarily locked due to repeated invalid attempts. Try again in ${Math.ceil(resetLock.retryAfterSec / 60)} minute(s).`,
        retryAfterSeconds: resetLock.retryAfterSec,
      });
    }

    const genericSuccess = {
      success: true,
      message: 'If an eligible account matches that email, a 6-digit password reset security code has been dispatched.',
    };

    const user = usersDatabase.get(emailRaw);
    // Restrict self-service recovery away from root admin accounts for defense in depth
    if (!user || user.role === 'admin') {
      return res.json(genericSuccess);
    }

    if (user.passwordResetLastSentAt && Date.now() - user.passwordResetLastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (Date.now() - user.passwordResetLastSentAt)) / 1000);
      return res.status(429).json({
        error: `Please wait ${waitSec}s before requesting another password reset code.`,
        retryAfterSeconds: waitSec,
      });
    }

    const resetCode = generateSixDigitOtp();
    const ttlMinutes = authSecurityConfig.verificationCodeTtlMinutes || 20;
    user.passwordResetCodeHash = hashOneTimeCode(resetCode, user.id);
    user.passwordResetExpiresAt = Date.now() + ttlMinutes * 60 * 1000;
    user.passwordResetAttempts = 0;
    user.passwordResetLastSentAt = Date.now();
    persistAuthStore();
    void upsertUserInSupabase(user);

    try {
      await sendPasswordResetCodeEmail({
        email: user.email,
        name: user.name,
        code: resetCode,
        ttlMinutes,
        ipAddress: clientIp,
      });
    } catch (mailErr) {
      console.warn('[Password Reset Mailer] Dispatch deferred:', mailErr);
    }

    return res.json(genericSuccess);
  } catch (err) {
    console.error('Error requesting password reset:', err);
    return res.status(500).json({ error: 'Unable to process password reset request.' });
  }
});

// 7C. CONFIRM PASSWORD RESET WITH 6-DIGIT CODE + REVOKE ALL SESSIONS
authRouter.post('/password-reset/confirm', authBurstLimiter, async (req: Request, res: Response) => {
  try {
    if (!authSecurityConfig.passwordResetEnabled) {
      return res.status(403).json({
        error: 'Self-service password reset is currently disabled by administrator security policy.',
      });
    }

    const emailRaw = String(req.body?.email || '').trim().toLowerCase();
    const codeRaw = String(req.body?.code || '').replace(/\s+/g, '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const clientIp = getRequestClientIp(req);

    if (!emailRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    if (!/^\d{6}$/.test(codeRaw)) {
      return res.status(400).json({ error: 'Enter the 6-digit password reset security code sent to your email.' });
    }
    const pwErr = validatePasswordStrength(newPassword, 8);
    if (pwErr) {
      return res.status(400).json({ error: pwErr });
    }

    const ipLock = checkAttemptRecord(failedAttemptsByIp, clientIp);
    if (ipLock.locked) {
      res.setHeader('Retry-After', String(ipLock.retryAfterSec));
      return res.status(429).json({
        error: `Too many failed reset attempts from your IP. Locked for ${Math.ceil(ipLock.retryAfterSec / 60)} minute(s).`,
        retryAfterSeconds: ipLock.retryAfterSec,
      });
    }

    const resetLock = checkAttemptRecord(failedOtpByEmail, `reset:${emailRaw}`);
    if (resetLock.locked) {
      res.setHeader('Retry-After', String(resetLock.retryAfterSec));
      return res.status(429).json({
        error: `Password reset locked after repeated invalid codes. Retry in ${Math.ceil(resetLock.retryAfterSec / 60)} minute(s).`,
        retryAfterSeconds: resetLock.retryAfterSec,
      });
    }

    const maxResetAttempts = authSecurityConfig.passwordResetMaxAttempts || 5;
    const user = usersDatabase.get(emailRaw);
    if (!user || user.role === 'admin' || !user.passwordResetCodeHash || !user.passwordResetExpiresAt) {
      recordAttemptFailure(failedAttemptsByIp, clientIp, getMaxIpAttempts());
      const fail = recordAttemptFailure(failedOtpByEmail, `reset:${emailRaw}`, maxResetAttempts);
      return res.status(400).json({
        error: fail.lockedNow
          ? 'Too many failed reset attempts. Account recovery locked temporarily.'
          : 'Invalid or expired password reset code. Please request a fresh code.',
      });
    }

    if (Date.now() > user.passwordResetExpiresAt) {
      user.passwordResetCodeHash = undefined;
      user.passwordResetExpiresAt = undefined;
      persistAuthStore();
      return res.status(400).json({
        error: 'This password reset code has expired. Request a new code.',
      });
    }

    const providedHash = hashOneTimeCode(codeRaw, user.id);
    if (!timingSafeCompareStrings(providedHash, user.passwordResetCodeHash)) {
      user.passwordResetAttempts = (user.passwordResetAttempts || 0) + 1;
      recordAttemptFailure(failedAttemptsByIp, clientIp, getMaxIpAttempts());
      const fail = recordAttemptFailure(failedOtpByEmail, `reset:${emailRaw}`, maxResetAttempts);
      if (user.passwordResetAttempts >= maxResetAttempts || fail.lockedNow) {
        user.passwordResetCodeHash = undefined;
        user.passwordResetExpiresAt = undefined;
      }
      persistAuthStore();
      return res.status(400).json({
        error: fail.lockedNow
          ? `Maximum reset attempts reached (${maxResetAttempts}). Recovery locked for ${authSecurityConfig.lockoutMinutes} minutes.`
          : `Incorrect reset code. ${fail.attemptsRemaining} attempt(s) remaining before recovery token invalidation.`,
        attemptsRemaining: fail.attemptsRemaining,
      });
    }

    if (user.accountStatus === 'banned' || user.accountStatus === 'suspended') {
      return res.status(403).json({
        error: `Account is currently ${user.accountStatus}. Contact Aptfleet Support (support@aptfleet.store).`,
      });
    }

    // Verified OTP — update password with fresh scrypt salt, invalidate code, clear lockouts, and revoke ALL active sessions!
    const { salt, hash } = hashPassword(newPassword);
    user.passwordHash = hash;
    user.passwordSalt = salt;
    user.passwordResetCodeHash = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetAttempts = 0;
    if (!user.emailVerified && user.verificationSource !== 'admin_manual') {
      user.emailVerified = true;
      user.emailVerifiedAt = new Date().toISOString();
      user.verificationSource = 'email_otp';
    }
    failedOtpByEmail.delete(`reset:${emailRaw}`);
    failedAttemptsByEmail.delete(`cust:${emailRaw}`);

    for (const sess of sessionsDatabase.values()) {
      if (sess.userId === user.id) {
        sess.status = 'revoked';
      }
    }
    persistAuthStore();
    void upsertUserInSupabase(user);
    void revokeUserSessionsInSupabase(user.id);

    return res.json({
      success: true,
      message: 'Password has been securely reset and all previous device sessions were revoked. You can now sign in with your new password.',
    });
  } catch (err) {
    console.error('Error confirming password reset:', err);
    return res.status(500).json({ error: 'Unable to reset password right now.' });
  }
});

// 7D. PUBLIC SAFE SECURITY POLICY & ADMIN SECURITY / VERIFICATION CONTROLS
authRouter.get('/security-policy', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    policy: getAuthSecurityConfig(),
  });
});

authRouter.get(
  '/admin/security-settings',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  (_req: Request, res: Response) => {
    const lockedAccounts: Array<{ key: string; retryAfterSec: number }> = [];
    const now = Date.now();
    failedAttemptsByEmail.forEach((rec, key) => {
      if (rec.lockedUntil && rec.lockedUntil > now) {
        lockedAccounts.push({ key, retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000) });
      }
    });
    const usersVerificationMap: Record<
      string,
      {
        emailVerified: boolean;
        emailVerificationWaivedByAdmin: boolean;
        verificationSource?: string;
        accountStatus?: string;
      }
    > = {};
    usersDatabase.forEach((u) => {
      const entry = {
        emailVerified: u.emailVerified !== undefined ? Boolean(u.emailVerified) : true,
        emailVerificationWaivedByAdmin: Boolean(u.emailVerificationWaivedByAdmin),
        verificationSource: u.verificationSource || 'legacy',
        accountStatus: u.accountStatus || 'active',
      };
      usersVerificationMap[u.id] = entry;
      usersVerificationMap[u.email.toLowerCase()] = entry;
    });
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const hasBundledFirebaseConfig = fs.existsSync(configPath);
    return res.json({
      success: true,
      policy: getAuthSecurityConfig(),
      lockedAccounts,
      lockedIpCount: Array.from(failedAttemptsByIp.values()).filter((r) => r.lockedUntil && r.lockedUntil > now).length,
      usersVerificationMap,
      cookieSecurity: getCookieSecuritySummary(_req),
      googleAuthMeta: {
        hasEnvApiKey: Boolean(String(process.env.FIREBASE_API_KEY || '').trim()),
        hasBundledFirebaseConfig,
        hasCustomApiKey: Boolean(String(authSecurityConfig.googleAuthConfig?.apiKey || '').trim()),
        hasClientSecretConfigured: isGoogleClientSecretConfigured(),
        secretSource: String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim()
          ? 'env'
          : storedGoogleClientSecret.trim()
          ? 'server_store'
          : 'none',
      },
    });
  }
);

authRouter.put(
  '/admin/security-settings',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  (req: Request, res: Response) => {
    const actor = (req as any).user as StoredUser;
    const body = (req.body || {}) as Partial<AuthSecurityConfig> & {
      googleClientSecret?: string;
      clearGoogleClientSecret?: boolean;
    };
    if (body.clearGoogleClientSecret === true) {
      storedGoogleClientSecret = '';
    } else if (typeof body.googleClientSecret === 'string' && body.googleClientSecret.trim().length > 0) {
      storedGoogleClientSecret = stripControlChars(body.googleClientSecret.trim(), 300);
    }
    const updated = updateAuthSecurityConfig(body, actor.email);
    return res.json({
      success: true,
      policy: updated,
      cookieSecurity: getCookieSecuritySummary(req),
      googleAuthMeta: {
        hasEnvApiKey: Boolean(String(process.env.FIREBASE_API_KEY || '').trim()),
        hasBundledFirebaseConfig: fs.existsSync(path.resolve(process.cwd(), 'firebase-applet-config.json')),
        hasCustomApiKey: Boolean(String(authSecurityConfig.googleAuthConfig?.apiKey || '').trim()),
        hasClientSecretConfigured: isGoogleClientSecretConfigured(),
        secretSource: String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim()
          ? 'env'
          : storedGoogleClientSecret.trim()
          ? 'server_store'
          : 'none',
      },
      message: 'Authentication, Google Sign-In, session & email verification policies updated.',
    });
  }
);

authRouter.patch(
  '/admin/users/:userId/email-verification',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  (req: Request, res: Response) => {
    const actor = (req as any).user as StoredUser;
    const targetIdOrEmail = String(req.params.userId || '').trim();
    const { emailVerified, waiveVerification, email, name } = req.body || {};
    const desired = Boolean(emailVerified);
    const waived = typeof waiveVerification === 'boolean' ? waiveVerification : desired;

    let target =
      Array.from(usersDatabase.values()).find((u) => u.id === targetIdOrEmail) ||
      (email ? usersDatabase.get(String(email).trim().toLowerCase()) : undefined) ||
      usersDatabase.get(targetIdOrEmail.toLowerCase());

    if (!target) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(404).json({ error: 'User account record not found.' });
      }
      const { salt, hash } = hashPassword(crypto.randomBytes(24).toString('hex'));
      target = {
        id: isValidIdentifierParam(targetIdOrEmail) ? targetIdOrEmail : `usr-${Date.now()}`,
        name: stripControlChars(String(name || cleanEmail.split('@')[0]), 120),
        email: cleanEmail,
        passwordHash: hash,
        passwordSalt: salt,
        role: 'customer',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        bio: '',
        location: 'United States',
        preferredServiceCenter: 'Apex Fremont Technology Center',
        phone: '',
        walletAddress: `0x${crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 40)}`,
        twoFactorEnabled: false,
        pinSet: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        tier: 'Standard',
        referralCode: `APEX-${Math.floor(1000 + Math.random() * 8999)}`,
        referralEarningsUsd: 0,
        referralCount: 0,
        referredUsers: [],
        accountStatus: 'active',
        emailVerified: desired,
        emailVerifiedAt: desired ? new Date().toISOString() : undefined,
        emailVerificationWaivedByAdmin: waived,
        verificationOverrideByAdminEmail: actor.email,
        verificationSource: 'admin_manual',
      };
      usersDatabase.set(cleanEmail, target);
    } else {
      target.emailVerified = desired;
      target.emailVerifiedAt = desired ? new Date().toISOString() : undefined;
      target.emailVerificationWaivedByAdmin = waived;
      target.verificationOverrideByAdminEmail = actor.email;
      target.verificationSource = 'admin_manual';
      if (desired || waived) {
        target.verificationCodeHash = undefined;
        target.verificationCodeExpiresAt = undefined;
        target.verificationCodeAttempts = 0;
      }
    }

    persistAuthStore(['users', 'security_policy']);
    void upsertUserInSupabase(target);

    return res.json({
      success: true,
      user: sanitizeUser(target),
      message: `${target.name} (${target.email}) marked as ${
        desired ? 'Email Verified (Admin Override)' : waived ? 'Restrictions Waived by Admin' : 'Unverified'
      }.`,
    });
  }
);

authRouter.post(
  '/admin/users/:userId/override-verification',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  async (req: Request, res: Response) => {
    const actor = (req as any).user as StoredUser;
    const targetIdOrEmail = String(req.params.userId || '').trim();
    const { action, email, name } = req.body || {};

    let target =
      Array.from(usersDatabase.values()).find((u) => u.id === targetIdOrEmail) ||
      (email ? usersDatabase.get(String(email).trim().toLowerCase()) : undefined) ||
      usersDatabase.get(targetIdOrEmail.toLowerCase());

    if (!target) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(404).json({ error: 'User account record not found.' });
      }
      const { salt, hash } = hashPassword(crypto.randomBytes(24).toString('hex'));
      target = {
        id: isValidIdentifierParam(targetIdOrEmail) ? targetIdOrEmail : `usr-${Date.now()}`,
        name: stripControlChars(String(name || cleanEmail.split('@')[0]), 120),
        email: cleanEmail,
        passwordHash: hash,
        passwordSalt: salt,
        role: 'customer',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        bio: '',
        location: 'United States',
        preferredServiceCenter: 'Apex Fremont Technology Center',
        phone: '',
        walletAddress: `0x${crypto.createHash('sha256').update(cleanEmail).digest('hex').slice(0, 40)}`,
        twoFactorEnabled: false,
        pinSet: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        tier: 'Standard',
        referralCode: `APEX-${Math.floor(1000 + Math.random() * 8999)}`,
        referralEarningsUsd: 0,
        referralCount: 0,
        referredUsers: [],
        accountStatus: 'active',
        emailVerified: false,
        verificationSource: 'email_otp',
      };
      usersDatabase.set(cleanEmail, target);
    }

    const clean = target.email.toLowerCase();
    if (action === 'verify_now') {
      target.emailVerified = true;
      target.emailVerifiedAt = new Date().toISOString();
      target.emailVerificationWaivedByAdmin = true;
      target.verificationOverrideByAdminEmail = actor.email;
      target.verificationSource = 'admin_manual';
      target.verificationCodeHash = undefined;
      target.verificationCodeExpiresAt = undefined;
      failedOtpByEmail.delete(`verify:${clean}`);
    } else if (action === 'waive_only') {
      target.emailVerificationWaivedByAdmin = true;
      target.verificationOverrideByAdminEmail = actor.email;
    } else if (action === 'revoke_verification') {
      target.emailVerified = false;
      target.emailVerifiedAt = undefined;
      target.emailVerificationWaivedByAdmin = false;
      target.verificationOverrideByAdminEmail = actor.email;
      target.verificationSource = 'email_otp';
    } else if (action === 'send_fresh_otp') {
      const otp = generateSixDigitOtp();
      const ttlMinutes = authSecurityConfig.verificationCodeTtlMinutes || 20;
      target.verificationCodeHash = hashOneTimeCode(otp, target.id);
      target.verificationCodeExpiresAt = Date.now() + ttlMinutes * 60 * 1000;
      target.verificationCodeAttempts = 0;
      target.verificationLastSentAt = Date.now();
      failedOtpByEmail.delete(`verify:${clean}`);
      persistAuthStore();
      void upsertUserInSupabase(target);
      try {
        await sendEmailVerificationCodeEmail({
          email: target.email,
          name: target.name,
          code: otp,
          ttlMinutes,
        });
      } catch {
        // queued
      }
      return res.json({
        success: true,
        user: sanitizeUser(target),
        message: `Fresh 6-digit OTP (20-min expiry) dispatched to ${target.email}.`,
      });
    } else {
      return res.status(400).json({ error: 'Unknown verification override action.' });
    }

    persistAuthStore(['users', 'security_policy']);
    void upsertUserInSupabase(target);

    return res.json({
      success: true,
      user: sanitizeUser(target),
      message: `Admin override applied (${action}) for ${target.email}.`,
    });
  }
);

authRouter.patch(
  '/admin/users/:userId/status',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  (req: Request, res: Response) => {
    const targetIdOrEmail = String(req.params.userId || '').trim();
    const { accountStatus, email } = req.body || {};
    if (!['active', 'suspended', 'flagged', 'banned'].includes(accountStatus)) {
      return res.status(400).json({ error: 'Invalid accountStatus.' });
    }
    const target =
      Array.from(usersDatabase.values()).find((u) => u.id === targetIdOrEmail) ||
      (email ? usersDatabase.get(String(email).trim().toLowerCase()) : undefined);
    if (!target) {
      return res.json({ success: true, skipped: true });
    }
    target.accountStatus = accountStatus;
    if (accountStatus === 'banned' || accountStatus === 'suspended') {
      for (const sess of sessionsDatabase.values()) {
        if (sess.userId === target.id) sess.status = 'revoked';
      }
      void revokeUserSessionsInSupabase(target.id);
    }
    target.updatedAt = new Date().toISOString();
    persistAuthStore(['users']);
    void upsertUserInSupabase(target);
    return res.json({ success: true, user: sanitizeUser(target) });
  }
);

authRouter.post(
  '/admin/unlock',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_users'),
  (req: Request, res: Response) => {
    const { email, clearAll } = req.body || {};
    if (clearAll) {
      failedAttemptsByEmail.clear();
      failedAttemptsByIp.clear();
      failedOtpByEmail.clear();
      failedPasswordChangeByUser.clear();
      try {
        authStateChangeHook?.(['users', 'security_policy']);
      } catch {
        // non-fatal
      }
      return res.json({ success: true, message: 'All IP and account password lockouts cleared.' });
    }
    if (email && typeof email === 'string') {
      const clean = email.trim().toLowerCase();
      failedAttemptsByEmail.delete(`cust:${clean}`);
      failedAttemptsByEmail.delete(`adm:${clean}`);
      failedOtpByEmail.delete(`verify:${clean}`);
      failedOtpByEmail.delete(`reset:${clean}`);
      try {
        authStateChangeHook?.(['users', 'security_policy']);
      } catch {
        // non-fatal
      }
      return res.json({ success: true, message: `Cleared password & OTP lockouts for ${clean}.` });
    }
    return res.status(400).json({ error: 'Provide an email or set clearAll: true.' });
  }
);

// 8. LIST ALL ADMIN ACCOUNTS & PRIVILEGES (Protected: requireAdmin + manage_admins)
authRouter.get(
  '/admins',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_admins'),
  (_req: Request, res: Response) => {
    const admins = Array.from(usersDatabase.values())
      .filter((u) => u.role === 'admin')
      .map((u) => sanitizeUser(u));

    return res.json({
      success: true,
      admins,
      availablePrivileges: ALL_ADMIN_PRIVILEGES,
    });
  }
);

// 9. CREATE NEW ADMIN WITH ASSIGNED PRIVILEGES
authRouter.post(
  '/admins',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_admins'),
  (req: Request, res: Response) => {
    try {
      const { name, email, password, adminRoleLabel, adminPrivileges, location, phone } = req.body;

      if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Admin full name is required.' });
      }
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        return res.status(400).json({ error: 'A valid administrator email address is required.' });
      }
      if (!password || typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      }

      const normalizedEmail = email.trim().toLowerCase();
      if (usersDatabase.has(normalizedEmail)) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      const requestedPrivileges: AdminPrivilege[] = Array.isArray(adminPrivileges)
        ? adminPrivileges.filter((p): p is AdminPrivilege => ALL_ADMIN_PRIVILEGES.includes(p))
        : [];

      if (requestedPrivileges.length === 0) {
        return res.status(400).json({ error: 'Select at least one admin privilege for the new administrator.' });
      }

      const actor = (req as any).user as StoredUser;
      const actorIsSuper = actor.adminPrivileges?.includes('super_admin');
      if (requestedPrivileges.includes('super_admin') && !actorIsSuper) {
        return res.status(403).json({ error: 'Only a Super-Admin can grant super_admin privilege.' });
      }

      const { salt, hash } = hashPassword(password);
      const adminAvatars = [
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
        'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
      ];
      const avatar = adminAvatars[Math.floor(Math.random() * adminAvatars.length)];

      const newAdmin: StoredUser = {
        id: `usr-adm-${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        passwordHash: hash,
        passwordSalt: salt,
        role: 'admin',
        adminRoleLabel: (adminRoleLabel && String(adminRoleLabel).trim()) || 'Delegated Administrator',
        adminPrivileges: Array.from(new Set(requestedPrivileges)),
        avatar,
        bio: `${(adminRoleLabel && String(adminRoleLabel).trim()) || 'Delegated Administrator'} at Aptfleet.`,
        location: (location && String(location).trim()) || 'Austin Gigafactory Hub',
        preferredServiceCenter: 'Apex Austin Gigafactory Hub',
        phone: (phone && String(phone).trim()) || '',
        walletAddress: `0xADM${crypto.randomBytes(18).toString('hex')}`,
        twoFactorEnabled: true,
        pinSet: false,
        memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        tier: 'Founders Club',
        referralCode: `APEX-ADM-${Math.floor(100 + Math.random() * 899)}`,
        referralEarningsUsd: 0,
        referralCount: 0,
        referredUsers: [],
      };

      usersDatabase.set(normalizedEmail, newAdmin);
      persistAuthStore();
      void upsertUserInSupabase(newAdmin);

      return res.status(201).json({
        success: true,
        message: `New administrator "${newAdmin.name}" (${newAdmin.adminRoleLabel}) created.`,
        admin: sanitizeUser(newAdmin),
      });
    } catch (error: any) {
      console.error('Error creating admin:', error);
      return res.status(500).json({ error: 'Failed to create administrator account.' });
    }
  }
);

// 10. UPDATE ADMIN PRIVILEGES & ROLE TITLE
authRouter.put(
  '/admins/:id/privileges',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_admins'),
  (req: Request, res: Response) => {
    const { id } = req.params;
    const { adminRoleLabel, adminPrivileges } = req.body;

    const targetAdmin = Array.from(usersDatabase.values()).find((u) => u.id === id && u.role === 'admin');
    if (!targetAdmin) {
      return res.status(404).json({ error: 'Administrator account not found.' });
    }

    const filteredPrivileges: AdminPrivilege[] = Array.isArray(adminPrivileges)
      ? Array.from(new Set(adminPrivileges.filter((p): p is AdminPrivilege => ALL_ADMIN_PRIVILEGES.includes(p))))
      : [];

    if (filteredPrivileges.length === 0) {
      return res.status(400).json({ error: 'Administrator must retain at least one privilege.' });
    }

    // Protect root admin from losing core control
    if (targetAdmin.id === 'usr-apex-admin-01') {
      if (!filteredPrivileges.includes('super_admin')) filteredPrivileges.unshift('super_admin');
      if (!filteredPrivileges.includes('manage_admins')) filteredPrivileges.push('manage_admins');
    }

    targetAdmin.adminPrivileges = filteredPrivileges;
    if (adminRoleLabel && typeof adminRoleLabel === 'string' && adminRoleLabel.trim()) {
      targetAdmin.adminRoleLabel = adminRoleLabel.trim();
    }
    targetAdmin.updatedAt = new Date().toISOString();
    persistAuthStore(['users']);
    void upsertUserInSupabase(targetAdmin);

    return res.json({
      success: true,
      message: `Updated privileges for ${targetAdmin.name}.`,
      admin: sanitizeUser(targetAdmin),
    });
  }
);

// 11. DELETE / REVOKE DELEGATED ADMIN
authRouter.delete(
  '/admins/:id',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_admins'),
  (req: Request, res: Response) => {
    const { id } = req.params;
    const actor = (req as any).user as StoredUser;

    if (id === 'usr-apex-admin-01') {
      return res.status(403).json({ error: 'Root Super-Admin account cannot be deleted.' });
    }
    if (id === actor.id) {
      return res.status(403).json({ error: 'You cannot delete your own active administrator account.' });
    }

    const targetAdmin = Array.from(usersDatabase.values()).find((u) => u.id === id && u.role === 'admin');
    if (!targetAdmin) {
      return res.status(404).json({ error: 'Administrator account not found.' });
    }

    // Revoke all active sessions belonging to removed admin
    for (const sess of sessionsDatabase.values()) {
      if (sess.userId === targetAdmin.id) {
        sess.status = 'revoked';
      }
    }

    usersDatabase.delete(targetAdmin.email.toLowerCase());
    persistAuthStore();
    void revokeUserSessionsInSupabase(targetAdmin.id);
    void deleteUserInSupabase(targetAdmin.email);

    return res.json({
      success: true,
      message: `Administrator "${targetAdmin.name}" removed and active sessions revoked.`,
    });
  }
);

// 12. UPGRADE EXISTING USER TO ADMIN WITH ASSIGNED PRIVILEGES
authRouter.post(
  '/admins/upgrade',
  authenticateToken,
  requireAdmin,
  requirePrivilege('manage_admins'),
  (req: Request, res: Response) => {
    try {
      const {
        userId,
        email,
        name,
        avatar,
        location,
        phone,
        preferredServiceCenter,
        tier,
        adminRoleLabel,
        adminPrivileges,
        newPassword,
      } = req.body;

      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      let target =
        (normalizedEmail ? usersDatabase.get(normalizedEmail) : undefined) ||
        Array.from(usersDatabase.values()).find((u) => u.id === userId);

      const requestedPrivileges: AdminPrivilege[] = Array.isArray(adminPrivileges)
        ? Array.from(new Set(adminPrivileges.filter((p): p is AdminPrivilege => ALL_ADMIN_PRIVILEGES.includes(p))))
        : [];

      if (requestedPrivileges.length === 0) {
        return res.status(400).json({ error: 'Select at least one admin privilege when upgrading a user.' });
      }

      const actor = (req as any).user as StoredUser;
      const actorIsSuper = actor.adminPrivileges?.includes('super_admin');
      if (requestedPrivileges.includes('super_admin') && !actorIsSuper) {
        return res.status(403).json({ error: 'Only a Super-Admin can grant super_admin privilege.' });
      }

      if (!target) {
        if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
          return res.status(404).json({ error: 'Target user email not found.' });
        }
        const pwErr = validatePasswordStrength(newPassword, 8);
        if (pwErr) {
          return res.status(400).json({ error: `New administrator account requires a valid password: ${pwErr}` });
        }
        const { salt, hash } = hashPassword(newPassword);
        target = {
          id: isValidIdentifierParam(userId) ? String(userId) : `usr-adm-${Date.now()}`,
          name: (name && String(name).trim()) || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          passwordHash: hash,
          passwordSalt: salt,
          role: 'admin',
          adminRoleLabel: (adminRoleLabel && String(adminRoleLabel).trim()) || 'Upgraded Administrator',
          adminPrivileges: requestedPrivileges,
          avatar: avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
          bio: `${(adminRoleLabel && String(adminRoleLabel).trim()) || 'Upgraded Administrator'} at Aptfleet.`,
          location: location || 'United States',
          preferredServiceCenter: preferredServiceCenter || 'Apex Austin Gigafactory Hub',
          phone: phone || '',
          walletAddress: `0x${crypto.createHash('sha256').update(normalizedEmail).digest('hex').slice(0, 40)}`,
          twoFactorEnabled: true,
          pinSet: false,
          memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          tier: tier || 'Founders Club',
          referralCode: `APEX-ADM-${Math.floor(100 + Math.random() * 899)}`,
          referralEarningsUsd: 0,
          referralCount: 0,
          referredUsers: [],
        };
        usersDatabase.set(normalizedEmail, target);
      } else {
        target.role = 'admin';
        target.adminRoleLabel = (adminRoleLabel && String(adminRoleLabel).trim()) || target.adminRoleLabel || 'Upgraded Administrator';
        target.adminPrivileges = requestedPrivileges;
        if (typeof newPassword === 'string' && newPassword.length >= 8) {
          const { salt, hash } = hashPassword(newPassword);
          target.passwordHash = hash;
          target.passwordSalt = salt;
        }
        // Revoke existing customer portal sessions when elevating to admin
        for (const sess of sessionsDatabase.values()) {
          if (sess.userId === target.id && actor.id !== target.id) {
            sess.status = 'revoked';
          }
        }
        if (actor.id !== target.id) {
          void revokeUserSessionsInSupabase(target.id);
        }
      }
      target.updatedAt = new Date().toISOString();
      persistAuthStore(['users']);
      void upsertUserInSupabase(target);

      return res.json({
        success: true,
        message: `${target.name} has been upgraded to Administrator (${target.adminRoleLabel}).`,
        admin: sanitizeUser(target),
      });
    } catch (error: any) {
      console.error('Error upgrading user to admin:', error);
      return res.status(500).json({ error: 'Failed to upgrade user to administrator.' });
    }
  }
);

export function getPrimaryAdminEmail(): string | null {
  for (const user of usersDatabase.values()) {
    if (user.role === 'admin' && user.email) {
      return user.email.toLowerCase();
    }
  }
  return null;
}

export function getStoredUserById(userId: string): StoredUser | null {
  if (!userId) return null;
  for (const user of usersDatabase.values()) {
    if (user.id === userId) return user;
  }
  return null;
}

export function findReferrerByCodeOrId(refCodeOrId?: string | null): StoredUser | null {
  if (!refCodeOrId) return null;
  const clean = String(refCodeOrId).trim().toLowerCase();
  if (!clean) return null;
  for (const user of usersDatabase.values()) {
    if (
      String(user.referralCode || '').trim().toLowerCase() === clean ||
      String(user.id || '').trim().toLowerCase() === clean
    ) {
      return user;
    }
  }
  return null;
}

export function creditStoredUserReferralEarnings(
  referrerId: string,
  commissionUsd: number,
  opts?: { incrementCount?: boolean; referredUserSummary?: any }
): StoredUser | null {
  const referrer = getStoredUserById(referrerId);
  if (!referrer) return null;
  const cleanUsd = Math.max(0, Number(Number(commissionUsd).toFixed(2)));
  referrer.referralEarningsUsd = Number(((Number(referrer.referralEarningsUsd) || 0) + cleanUsd).toFixed(2));
  if (opts?.incrementCount) {
    referrer.referralCount = (Number(referrer.referralCount) || 0) + 1;
  }
  if (opts?.referredUserSummary) {
    const arr = Array.isArray(referrer.referredUsers) ? [...referrer.referredUsers] : [];
    const idx = arr.findIndex((u: any) => u?.id === opts.referredUserSummary.id);
    if (idx >= 0) {
      arr[idx] = { ...arr[idx], ...opts.referredUserSummary };
    } else {
      arr.unshift(opts.referredUserSummary);
    }
    referrer.referredUsers = arr.slice(0, 100);
  }
  persistAuthStore();
  void upsertUserInSupabase(referrer);
  if (authStateChangeHook) {
    authStateChangeHook(['users']);
  }
  return referrer;
}
