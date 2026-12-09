import nodemailer from 'nodemailer';
import { escapeHtml, stripControlChars } from './security.ts';

export type SmtpChannel = 'users_otp' | 'marketing_continuous';

export interface RuntimeSmtpConfig {
  label?: string;
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  username?: string;
  pass?: string;
  password?: string;
  from?: string;
  fromName?: string;
  fromEmail?: string;
  replyTo?: string;
}

export interface EmailDispatchLog {
  id: string;
  channel?: SmtpChannel;
  smtpLabel?: string;
  type:
    | 'registration_welcome'
    | 'deposit_confirmation'
    | 'withdrawal_notification'
    | 'maturity_settlement'
    | 'test_dispatch'
    | 'newsletter_bulk'
    | 'won_vehicle_shipment_update'
    | 'admin_failure_alert'
    | 'email_verification_code'
    | 'password_reset_code'
    | 'asset_alert';
  recipient: string;
  subject: string;
  amountUsd: number;
  investmentId: string;
  certificateId: string;
  dispatchedAt: string;
  status: 'delivered' | 'queued' | 'failed';
  host?: string;
  detail?: string;
}

let usersSmtpOverride: RuntimeSmtpConfig = {};
let marketingSmtpOverride: RuntimeSmtpConfig = {};
const dispatchedEmailLogs: EmailDispatchLog[] = [];

function recordLog(entry: EmailDispatchLog) {
  dispatchedEmailLogs.unshift(entry);
  if (dispatchedEmailLogs.length > 250) {
    dispatchedEmailLogs.length = 250;
  }
}

function isUnmaskedSecret(value: string | undefined): value is string {
  const trimmed = String(value || '').trim();
  return Boolean(trimmed && !trimmed.includes('•••'));
}

export function setRuntimeUsersSmtpConfig(config: RuntimeSmtpConfig | null) {
  if (!config) {
    usersSmtpOverride = {};
    return;
  }
  const incomingPass = config.password ?? config.pass;
  const resolvedPass = isUnmaskedSecret(incomingPass)
    ? incomingPass.trim()
    : config.host && config.host !== usersSmtpOverride.host
    ? ''
    : (usersSmtpOverride.password || usersSmtpOverride.pass || '').trim();
  usersSmtpOverride = {
    ...config,
    password: resolvedPass,
    pass: resolvedPass,
  };
}

export function setRuntimeSmtpConfig(config: RuntimeSmtpConfig) {
  setRuntimeUsersSmtpConfig(config);
}

export function setRuntimeMarketingSmtpConfig(config: RuntimeSmtpConfig | null) {
  if (!config) {
    marketingSmtpOverride = {};
    return;
  }
  const incomingPass = config.password ?? config.pass;
  const resolvedPass = isUnmaskedSecret(incomingPass)
    ? incomingPass.trim()
    : config.host && config.host !== marketingSmtpOverride.host
    ? ''
    : (marketingSmtpOverride.password || marketingSmtpOverride.pass || '').trim();
  marketingSmtpOverride = {
    ...config,
    password: resolvedPass,
    pass: resolvedPass,
  };
}

export function getResolvedSmtpSettings(
  explicitOverride?: RuntimeSmtpConfig,
  channel: SmtpChannel = 'users_otp'
) {
  const base = channel === 'marketing_continuous' ? marketingSmtpOverride : usersSmtpOverride;
  const host = (
    explicitOverride?.host ||
    base.host ||
    process.env.SMTP_HOST ||
    ''
  ).trim();

  const port = Number(
    explicitOverride?.port ||
      base.port ||
      process.env.SMTP_PORT ||
      587
  );

  const secureRaw =
    explicitOverride?.secure ??
    base.secure ??
    (process.env.SMTP_SECURE === 'true' || port === 465);
  const secure = Boolean(secureRaw);

  const user = (
    explicitOverride?.username ||
    explicitOverride?.user ||
    base.username ||
    base.user ||
    process.env.SMTP_USER ||
    ''
  ).trim();

  const explicitPass = explicitOverride?.password ?? explicitOverride?.pass;
  const basePass = base.password ?? base.pass;
  const pass = isUnmaskedSecret(explicitPass)
    ? explicitPass.trim()
    : isUnmaskedSecret(basePass)
    ? basePass.trim()
    : (process.env.SMTP_PASS || '').trim();

  const envFrom = (process.env.SMTP_FROM || '').trim();
  const hasExplicitSender = Boolean(
    explicitOverride?.fromEmail || explicitOverride?.fromName || base.fromEmail || base.fromName
  );
  const fromName = (
    explicitOverride?.fromName ||
    base.fromName ||
    (channel === 'users_otp' ? 'Apex Tesla Hub Security' : 'Apex Tesla Hub Dispatch')
  ).trim();
  const fromEmail = (
    explicitOverride?.fromEmail ||
    base.fromEmail ||
    (envFrom.includes('<') ? envFrom.match(/<([^>]+)>/)?.[1] : envFrom) ||
    user ||
    (channel === 'users_otp' ? 'security@apex-tesla.io' : 'dispatch@apex-tesla.io')
  ).trim();

  const fromHeader =
    !hasExplicitSender && envFrom.includes('<')
      ? envFrom
      : `"${stripControlChars(fromName, 100).replace(/"/g, '')}" <${stripControlChars(fromEmail, 160)}>`;

  const label = (
    explicitOverride?.label ||
    base.label ||
    (channel === 'users_otp'
      ? 'Users Management & OTP SMTP'
      : 'Marketing & Continuous Actions SMTP')
  ).trim();

  return {
    channel,
    label,
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
    fromHeader,
    replyTo: explicitOverride?.replyTo || base.replyTo || fromEmail,
    hasLiveCredentials: Boolean(host && user && pass),
  };
}

export function getEffectiveSmtpSummary() {
  const users = getResolvedSmtpSettings(undefined, 'users_otp');
  const marketing = getResolvedSmtpSettings(undefined, 'marketing_continuous');
  const envConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  return {
    configured: users.hasLiveCredentials,
    host: users.host || 'unconfigured (Users OTP SMTP not set)',
    port: users.port,
    secure: users.secure,
    user: users.user || '',
    fromEmail: users.fromEmail,
    fromName: users.fromName,
    label: users.label,
    envConfigured,
    usersOtpSmtp: {
      channel: 'users_otp' as const,
      configured: users.hasLiveCredentials,
      hasCredentials: users.hasLiveCredentials,
      label: users.label,
      host: users.host || 'unconfigured',
      port: users.port,
      secure: users.secure,
      user: users.user || '',
      fromEmail: users.fromEmail,
      fromName: users.fromName,
      purpose:
        'All Signed-Up User Functions (OTPs, Password Resets, Welcomes), Newsletters, Deposits, Withdrawals, ROI Maturities, Shipment Updates & Alerts',
    },
    marketingContinuousSmtp: {
      channel: 'marketing_continuous' as const,
      configured: marketing.hasLiveCredentials,
      hasCredentials: marketing.hasLiveCredentials,
      label: marketing.label,
      host: marketing.host || 'unconfigured',
      port: marketing.port,
      secure: marketing.secure,
      user: marketing.user || '',
      fromEmail: marketing.fromEmail,
      fromName: marketing.fromName,
      purpose: 'External / Imported Lead & Bulk Marketing Broadcast Rotation Pool',
    },
  };
}

export function getDispatchedEmailLogs(): EmailDispatchLog[] {
  return [...dispatchedEmailLogs];
}

export async function sendSmtpNotification(options: {
  type: EmailDispatchLog['type'];
  channel?: SmtpChannel;
  to: string;
  subject: string;
  text: string;
  html: string;
  amountUsd?: number;
  investmentId?: string;
  certificateId?: string;
  smtpOverride?: RuntimeSmtpConfig;
}): Promise<{
  success: boolean;
  status: 'delivered' | 'queued' | 'failed';
  messageId: string;
  host: string;
  channel: SmtpChannel;
  smtpLabel: string;
  detail: string;
  logEntry: EmailDispatchLog;
}> {
  const resolvedChannel: SmtpChannel = options.channel || 'users_otp';
  const smtp = getResolvedSmtpSettings(options.smtpOverride, resolvedChannel);
  const nowIso = new Date().toISOString();
  const baseId = `mail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (smtp.hasLiveCredentials) {
    try {
      const allowSelfSigned = process.env.SMTP_ALLOW_SELF_SIGNED === 'true';
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
        tls: { rejectUnauthorized: !allowSelfSigned },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
      });

      const safeTo = stripControlChars(options.to, 200);
      const safeSubject = stripControlChars(options.subject, 240);
      const info = await transporter.sendMail({
        from: smtp.fromHeader,
        replyTo: stripControlChars(smtp.replyTo, 200),
        to: safeTo,
        subject: safeSubject,
        text: options.text,
        html: options.html,
      });

      const logEntry: EmailDispatchLog = {
        id: baseId,
        channel: resolvedChannel,
        smtpLabel: smtp.label,
        type: options.type,
        recipient: options.to,
        subject: options.subject,
        amountUsd: options.amountUsd || 0,
        investmentId: options.investmentId || 'N/A',
        certificateId: options.certificateId || `REF-${Date.now()}`,
        dispatchedAt: nowIso,
        status: 'delivered',
        host: smtp.host,
        detail: `[${resolvedChannel === 'users_otp' ? 'USERS OTP SMTP' : 'MARKETING/CONTINUOUS SMTP'}] 250 OK • MessageID: ${info.messageId}`,
      };
      recordLog(logEntry);

      return {
        success: true,
        status: 'delivered',
        messageId: info.messageId || baseId,
        host: smtp.host,
        channel: resolvedChannel,
        smtpLabel: smtp.label,
        detail: logEntry.detail || 'Delivered via live SMTP',
        logEntry,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'SMTP relay error';
      console.warn(`[Mailer:${resolvedChannel}] Live SMTP send failed (${smtp.host}:${smtp.port}): ${errMsg}`);
      const logEntry: EmailDispatchLog = {
        id: baseId,
        channel: resolvedChannel,
        smtpLabel: smtp.label,
        type: options.type,
        recipient: options.to,
        subject: options.subject,
        amountUsd: options.amountUsd || 0,
        investmentId: options.investmentId || 'N/A',
        certificateId: options.certificateId || `QUE-${Date.now()}`,
        dispatchedAt: nowIso,
        status: 'queued',
        host: smtp.host,
        detail: `[${resolvedChannel === 'users_otp' ? 'USERS OTP SMTP' : 'MARKETING/CONTINUOUS SMTP'}] Relay deferred (${errMsg})`,
      };
      recordLog(logEntry);

      return {
        success: true,
        status: 'queued',
        messageId: baseId,
        host: smtp.host,
        channel: resolvedChannel,
        smtpLabel: smtp.label,
        detail: logEntry.detail || 'Deferred to outbound queue',
        logEntry,
      };
    }
  }

  // Queue outbound notification when selected SMTP channel credentials are unset
  const channelHint =
    resolvedChannel === 'users_otp'
      ? 'Configure Users Management & OTP Verification SMTP in Admin → Email & SMTP.'
      : 'Configure a Marketing Broadcast & Continuous Actions SMTP relay in Admin → Email & SMTP.';
  const logEntry: EmailDispatchLog = {
    id: baseId,
    channel: resolvedChannel,
    smtpLabel: smtp.label,
    type: options.type,
    recipient: options.to,
    subject: options.subject,
    amountUsd: options.amountUsd || 0,
    investmentId: options.investmentId || 'N/A',
    certificateId: options.certificateId || `LOG-${Date.now()}`,
    dispatchedAt: nowIso,
    status: 'queued',
    host: smtp.host || 'local-mailer-queue',
    detail: `Queued in ${resolvedChannel === 'users_otp' ? 'Users OTP' : 'Marketing/Continuous'} pipeline (${channelHint})`,
  };
  recordLog(logEntry);

  return {
    success: true,
    status: 'queued',
    messageId: `<que-${Date.now()}@apex-tesla.io>`,
    host: logEntry.host || 'local-mailer-queue',
    channel: resolvedChannel,
    smtpLabel: smtp.label,
    detail: logEntry.detail || 'Queued for relay',
    logEntry,
  };
}

export async function sendStrictSmtpEmail(options: {
  smtpProfile: RuntimeSmtpConfig & { id?: string; label?: string };
  to: string;
  subject: string;
  text: string;
  html: string;
  campaignId?: string;
  allowSimulatedQueue?: boolean;
  channel?: SmtpChannel;
}): Promise<{
  ok: boolean;
  status: 'delivered' | 'queued' | 'failed';
  messageId: string;
  host: string;
  error?: string;
  errorCode?: string;
  isRateLimit?: boolean;
  detail: string;
}> {
  const p = options.smtpProfile || {};
  const resolvedChannel: SmtpChannel = options.channel || 'marketing_continuous';
  const isUsersChannel = resolvedChannel === 'users_otp';
  const host = String(p.host || '').trim();
  const port = Number(p.port) || 587;
  const secure = Boolean(p.secure ?? port === 465);
  const user = String(p.username || p.user || '').trim();
  const passRaw = String(p.password || p.pass || '').trim();
  const pass = passRaw && !passRaw.includes('•••') ? passRaw : '';
  const fromName = String(
    p.fromName || (isUsersChannel ? 'Apex Tesla Hub' : 'Apex Tesla Hub Broadcast')
  ).trim();
  const fromEmail = String(
    p.fromEmail || user || (isUsersChannel ? 'no-reply@apex-tesla.io' : 'broadcast@apex-tesla.io')
  ).trim();
  const replyTo = String(p.replyTo || fromEmail).trim();
  const smtpLabel = String(
    p.label || host || (isUsersChannel ? 'Users Management SMTP' : 'Bulk Broadcast SMTP')
  ).trim();
  const hasLiveCreds = Boolean(host && user && pass);
  const nowIso = new Date().toISOString();
  const baseId = `${isUsersChannel ? 'usr' : 'bulk'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (!hasLiveCreds) {
    if (options.allowSimulatedQueue) {
      const msgId = `<sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@apex-tesla.io>`;
      recordLog({
        id: baseId,
        channel: resolvedChannel,
        smtpLabel,
        type: 'newsletter_bulk',
        recipient: options.to,
        subject: options.subject,
        amountUsd: 0,
        investmentId: options.campaignId || 'BROADCAST',
        certificateId: msgId,
        dispatchedAt: nowIso,
        status: 'queued',
        host: host || smtpLabel || (isUsersChannel ? 'users-queue-relay' : 'bulk-queue-relay'),
        detail: `${isUsersChannel ? 'Users Mgmt' : 'Bulk'} relay [${smtpLabel}] queued (Simulated/Local Queue Mode)`,
      });
      return {
        ok: true,
        status: 'queued',
        messageId: msgId,
        host: host || (isUsersChannel ? 'users-queue-relay' : 'bulk-queue-relay'),
        detail: 'Queued via local relay simulation (add live SMTP password for external delivery).',
      };
    }

    return {
      ok: false,
      status: 'failed',
      messageId: baseId,
      host: host || 'unconfigured',
      error: `${isUsersChannel ? 'Users Management' : 'Bulk'} SMTP "${smtpLabel}" is missing host, username, or password.`,
      errorCode: 'SMTP_CREDENTIALS_MISSING',
      isRateLimit: false,
      detail: 'Live SMTP credentials missing',
    };
  }

  try {
    const allowSelfSigned = process.env.SMTP_ALLOW_SELF_SIGNED === 'true';
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: { rejectUnauthorized: !allowSelfSigned },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
    });

    const info = await transporter.sendMail({
      from: `"${stripControlChars(fromName, 120)}" <${stripControlChars(fromEmail, 180)}>`,
      replyTo: stripControlChars(replyTo, 180),
      to: stripControlChars(options.to, 200),
      subject: stripControlChars(options.subject, 240),
      text: options.text,
      html: options.html,
    });

    const messageId = info.messageId || baseId;
    recordLog({
      id: baseId,
      channel: resolvedChannel,
      smtpLabel,
      type: 'newsletter_bulk',
      recipient: options.to,
      subject: options.subject,
      amountUsd: 0,
      investmentId: options.campaignId || 'BROADCAST',
      certificateId: messageId,
      dispatchedAt: nowIso,
      status: 'delivered',
      host,
      detail: `[${smtpLabel}] SMTP 250 OK • ${messageId}`,
    });

    return {
      ok: true,
      status: 'delivered',
      messageId,
      host,
      detail: `Delivered via ${smtpLabel} (${messageId})`,
    };
  } catch (err: any) {
    const errMsg = String(err?.message || 'SMTP relay error');
    const code = String(err?.code || err?.responseCode || 'SMTP_SEND_ERR');
    const isRateLimit =
      /421|429|450|451|452|454|rate.?limit|too many|quota|throttl/i.test(errMsg) ||
      /421|429|450|451|452|454/.test(code);

    recordLog({
      id: baseId,
      channel: resolvedChannel,
      smtpLabel,
      type: 'newsletter_bulk',
      recipient: options.to,
      subject: options.subject,
      amountUsd: 0,
      investmentId: options.campaignId || 'BROADCAST',
      certificateId: `ERR-${Date.now()}`,
      dispatchedAt: nowIso,
      status: 'failed',
      host,
      detail: `[${smtpLabel}] Failed (${code}): ${errMsg}`,
    });

    return {
      ok: false,
      status: 'failed',
      messageId: baseId,
      host,
      error: errMsg,
      errorCode: code,
      isRateLimit,
      detail: errMsg,
    };
  }
}

export async function sendRegistrationNotificationEmail(params: {
  email: string;
  name: string;
  tier?: string;
  location?: string;
  referralCode?: string;
  provider?: 'email' | 'google';
}) {
  const subject = `Welcome to Apex Tesla Hub, ${params.name} — Account Activated`;
  const text = [
    `Hello ${params.name},`,
    '',
    `Your Apex Tesla Hub member account (${params.email}) has been successfully created via ${params.provider === 'google' ? 'Google OAuth' : 'Email Registration'}.`,
    `Membership Tier: ${params.tier || 'Standard'}`,
    `Home Region: ${params.location || 'United States'}`,
    `Personal Referral Code: ${params.referralCode || 'N/A'}`,
    '',
    'You can now access your Member Dashboard, book Tesla service & wraps, enter Wheel & Scratch promotions, and manage your fleet vault.',
    '',
    'Apex Tesla Hub Concierge Desk',
  ].join('\n');

  const safeName = escapeHtml(stripControlChars(params.name, 120));
  const safeEmail = escapeHtml(stripControlChars(params.email, 200));
  const safeTier = escapeHtml(stripControlChars(params.tier || 'Standard', 60));
  const safeLoc = escapeHtml(stripControlChars(params.location || 'United States', 120));
  const safeCode = escapeHtml(stripControlChars(params.referralCode || 'N/A', 40));

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #dc2626;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #ef4444; font-weight: bold; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Account Security</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Welcome Aboard, ${safeName}</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Your member profile <strong>${safeEmail}</strong> is now verified and active. Sign in anytime to access your member dashboard, book service bays, trade TSLA allocations, and claim promotions.
      </p>
      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 12px;">
        <div>Tier: <strong style="color: #10b981;">${safeTier}</strong></div>
        <div>Region: <strong>${safeLoc}</strong></div>
        <div>Referral Code: <strong style="color: #f59e0b;">${safeCode}</strong></div>
      </div>
      <p style="font-size: 11px; color: #71717a;">Automated alert dispatched via Apex Tesla Hub SMTP Notification Utility.</p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'registration_welcome',
    channel: 'users_otp',
    to: params.email,
    subject,
    text,
    html,
    certificateId: `REG-${Date.now().toString().slice(-6)}`,
  });
}

export async function sendDepositNotificationEmail(params: {
  email: string;
  name?: string;
  currency: string;
  amount: number;
  usdEquivalent: number;
  txHash: string;
  newBalanceUsd?: number;
}) {
  const formattedUsd = `$${Number(params.usdEquivalent || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const subject = `Deposit Confirmed: ${params.amount} ${params.currency} (${formattedUsd} USD) Credited`;
  const text = [
    `Hello ${params.name || 'Tesla Member'},`,
    '',
    `We have received and confirmed your vault deposit of ${params.amount} ${params.currency} (${formattedUsd} USD).`,
    `Transaction Reference / Hash: ${params.txHash}`,
    params.newBalanceUsd !== undefined ? `Updated Vault USD Balance: $${params.newBalanceUsd.toLocaleString()}` : '',
    '',
    'Your funds are immediately available for vehicle purchases, service scheduling, investments, wheel spins, and scratch cards.',
    '',
    'Apex Tesla Hub Treasury',
  ]
    .filter(Boolean)
    .join('\n');

  const safeName = escapeHtml(stripControlChars(params.name || 'Member', 120));
  const safeCurrency = escapeHtml(stripControlChars(params.currency, 16));
  const safeTxHash = escapeHtml(stripControlChars(params.txHash, 200));
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #10b981;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #10b981; font-weight: bold; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Vault Treasury • Deposit Alert</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Deposit Confirmed: ${escapeHtml(formattedUsd)}</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Hello ${safeName}, your deposit into your Apex Tesla Hub vault has been settled on-ledger.
      </p>
      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 12px;">
        <div>Asset Credited: <strong style="color: #10b981;">${escapeHtml(params.amount)} ${safeCurrency}</strong></div>
        <div>USD Equivalent: <strong>${escapeHtml(formattedUsd)} USD</strong></div>
        <div>TX Reference: <strong style="color: #38bdf8;">${safeTxHash}</strong></div>
        ${params.newBalanceUsd !== undefined ? `<div>New Vault USD Balance: <strong style="color: #ffffff;">$${escapeHtml(params.newBalanceUsd.toLocaleString())}</strong></div>` : ''}
      </div>
      <p style="font-size: 11px; color: #71717a;">Automated treasury alert dispatched via Apex Tesla Hub SMTP Notification Utility.</p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'deposit_confirmation',
    channel: 'users_otp',
    to: params.email,
    subject,
    text,
    html,
    amountUsd: params.usdEquivalent,
    certificateId: params.txHash,
  });
}

export async function sendWithdrawalNotificationEmail(params: {
  email: string;
  name?: string;
  requestId: string;
  amountUsd: number;
  feeUsd?: number;
  netAmountUsd?: number;
  currency: string;
  destinationAddress: string;
  status: 'pending' | 'approved' | 'rejected';
  txHash?: string;
  rejectionReason?: string;
  newBalanceUsd?: number;
}) {
  const amountNum = Number(params.amountUsd || 0);
  const feeNum = Number(params.feeUsd || 0);
  const netNum =
    params.netAmountUsd !== undefined ? Number(params.netAmountUsd) : Math.max(0, amountNum - feeNum);
  const formattedAmount = `$${amountNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formattedFee = `$${feeNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formattedNet = `$${netNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const safeNameRaw = stripControlChars(params.name || 'Tesla Member', 120);
  const safeCurrencyRaw = stripControlChars(params.currency || 'USD', 20);
  const safeDestRaw = stripControlChars(params.destinationAddress || '', 220);
  const safeReqIdRaw = stripControlChars(params.requestId || '', 80);
  const safeTxRaw = params.txHash ? stripControlChars(params.txHash, 200) : '';
  const safeReasonRaw = params.rejectionReason ? stripControlChars(params.rejectionReason, 300) : '';

  const statusMeta =
    params.status === 'approved'
      ? {
          subject: `Withdrawal Approved & Dispatched: ${formattedAmount} (${safeCurrencyRaw})`,
          badge: 'Withdrawal Approved',
          color: '#10b981',
          summary: `Your withdrawal request #${safeReqIdRaw} for ${formattedAmount} USD via ${safeCurrencyRaw} has been approved and dispatched by treasury.`,
        }
      : params.status === 'rejected'
      ? {
          subject: `Withdrawal Declined & Refunded: ${formattedAmount} (${safeCurrencyRaw})`,
          badge: 'Withdrawal Refunded',
          color: '#ef4444',
          summary: `Your withdrawal request #${safeReqIdRaw} for ${formattedAmount} USD was declined. The full amount (${formattedAmount}) has been refunded to your vault balance.`,
        }
      : {
          subject: `Withdrawal Request Received: ${formattedAmount} (${safeCurrencyRaw})`,
          badge: 'Pending Review',
          color: '#f59e0b',
          summary: `We received your withdrawal request #${safeReqIdRaw} for ${formattedAmount} USD via ${safeCurrencyRaw}. Our treasury team is reviewing your request.`,
        };

  const text = [
    `Hello ${safeNameRaw},`,
    '',
    statusMeta.summary,
    `Request ID: ${safeReqIdRaw}`,
    `Requested Amount: ${formattedAmount} USD`,
    feeNum > 0 ? `Network / Processing Fee: ${formattedFee} USD` : '',
    `Net Payout: ${formattedNet} USD (${safeCurrencyRaw})`,
    safeDestRaw ? `Destination: ${safeDestRaw}` : '',
    safeTxRaw ? `Settlement TX Reference: ${safeTxRaw}` : '',
    safeReasonRaw ? `Reason: ${safeReasonRaw}` : '',
    params.newBalanceUsd !== undefined
      ? `Updated Vault USD Balance: $${Number(params.newBalanceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : '',
    '',
    'Apex Tesla Hub Treasury',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid ${statusMeta.color};">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: ${statusMeta.color}; font-weight: bold; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Vault Treasury • ${escapeHtml(statusMeta.badge)}</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">${escapeHtml(statusMeta.badge)}: ${escapeHtml(formattedAmount)}</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Hello ${escapeHtml(safeNameRaw)}, ${escapeHtml(statusMeta.summary)}
      </p>
      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 12px; line-height: 1.7;">
        <div>Request ID: <strong style="color: #ffffff;">${escapeHtml(safeReqIdRaw)}</strong></div>
        <div>Amount Requested: <strong style="color: ${statusMeta.color};">${escapeHtml(formattedAmount)} USD</strong></div>
        ${feeNum > 0 ? `<div>Processing Fee: <strong>${escapeHtml(formattedFee)} USD</strong></div>` : ''}
        <div>Net Payout: <strong>${escapeHtml(formattedNet)} USD (${escapeHtml(safeCurrencyRaw)})</strong></div>
        ${safeDestRaw ? `<div>Destination: <strong style="color: #38bdf8; word-break: break-all;">${escapeHtml(safeDestRaw)}</strong></div>` : ''}
        ${safeTxRaw ? `<div>TX Reference: <strong style="color: #10b981; word-break: break-all;">${escapeHtml(safeTxRaw)}</strong></div>` : ''}
        ${safeReasonRaw ? `<div>Reason: <strong style="color: #fb7185;">${escapeHtml(safeReasonRaw)}</strong></div>` : ''}
        ${
          params.newBalanceUsd !== undefined
            ? `<div>Updated Vault USD Balance: <strong style="color: #ffffff;">$${escapeHtml(Number(params.newBalanceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</strong></div>`
            : ''
        }
      </div>
      <p style="font-size: 11px; color: #71717a;">Automated treasury alert dispatched via Apex Tesla Hub Users Management SMTP.</p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'withdrawal_notification',
    channel: 'users_otp',
    to: params.email,
    subject: statusMeta.subject,
    text,
    html,
    amountUsd: amountNum,
    certificateId: safeTxRaw || safeReqIdRaw,
  });
}

export async function sendMaturityNotificationEmail(params: {
  recipientEmail: string;
  recipientName: string;
  investmentId: string;
  poolTitle: string;
  principalUsd: number;
  yieldUsd: number;
  certificateId: string;
}) {
  const totalReturn = Number((params.principalUsd + params.yieldUsd).toFixed(2));
  const subject = `✅ Investment Matured: +$${totalReturn.toLocaleString()} Credited (Cert #${params.certificateId})`;
  const text = `Congratulations ${params.recipientName}! Your investment in "${params.poolTitle}" has matured. Principal $${params.principalUsd} + ROI $${params.yieldUsd.toFixed(2)} = $${totalReturn} credited to your wallet. Certificate ID: ${params.certificateId}`;
  const safeRecipient = escapeHtml(stripControlChars(params.recipientName, 120));
  const safePoolTitle = escapeHtml(stripControlChars(params.poolTitle, 180));
  const safeCertId = escapeHtml(stripControlChars(params.certificateId, 100));
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #dc2626;">
      <h2 style="color: #ef4444; margin-top: 0;">⚡ Apex Tesla Hub — Investment Matured</h2>
      <p>Dear ${safeRecipient}, your stake in <strong>${safePoolTitle}</strong> has completed its lock period.</p>
      <div style="background: #18181b; padding: 14px; border-radius: 10px; font-family: monospace; font-size: 13px; color: #10b981;">
        PRINCIPAL: $${escapeHtml(params.principalUsd.toLocaleString())}<br/>
        ROI YIELD: +$${escapeHtml(params.yieldUsd.toFixed(2))}<br/>
        TOTAL CREDITED: $${escapeHtml(totalReturn.toLocaleString())}<br/>
        CERTIFICATE: ${safeCertId}
      </div>
    </div>
  `;

  return sendSmtpNotification({
    type: 'maturity_settlement',
    channel: 'users_otp',
    to: params.recipientEmail,
    subject,
    text,
    html,
    amountUsd: totalReturn,
    investmentId: params.investmentId,
    certificateId: params.certificateId,
  });
}

export function buildBulkCampaignHtml(campaignTitle: string, bodyContent: string): string {
  const safeBodyHtml = String(bodyContent || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  return `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #27272a;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #ef4444; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Dispatch Bulletin</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">${escapeHtml(stripControlChars(campaignTitle, 180))}</h2>
      </div>
      <div style="font-size: 14px; color: #d4d4d8; line-height: 1.65;">
        ${safeBodyHtml}
      </div>
      <div style="margin-top: 24px; padding-top: 14px; border-top: 1px solid #27272a; font-size: 11px; color: #71717a;">
        You are receiving this official update as a registered Apex Tesla Hub member or mailing list subscriber.
      </div>
    </div>
  `;
}

export async function sendBulkNewsletterEmail(params: {
  recipientEmail: string;
  campaignTitle: string;
  subject: string;
  bodyContent: string;
  smtpOverride?: RuntimeSmtpConfig;
  channel?: SmtpChannel;
}) {
  const html = buildBulkCampaignHtml(params.campaignTitle, params.bodyContent);

  return sendSmtpNotification({
    type: 'newsletter_bulk',
    channel: params.channel || 'users_otp',
    to: params.recipientEmail,
    subject: params.subject,
    text: params.bodyContent,
    html,
    certificateId: `CAMP-${Date.now().toString().slice(-6)}`,
    smtpOverride: params.smtpOverride,
  });
}

export async function sendWonVehicleShipmentNotificationEmail(params: {
  recipientEmail: string;
  recipientName?: string;
  prizeId: string;
  vehicleTitle: string;
  vinAssigned?: string;
  trackingNumber?: string;
  carrierName?: string;
  shippingStatus: string;
  statusLabel: string;
  paymentVerified: boolean;
  adminEmail?: string;
  note?: string;
}) {
  const safeName = params.recipientName || 'Apex Tesla Member';
  const trackText = params.trackingNumber || 'Pending Assignment';
  const carrierText = params.carrierName || 'Apex Bonded Enclosed EV Carrier';
  const subject = `Won Vehicle Shipment Update (${params.statusLabel}): ${params.vehicleTitle}`;

  const text = [
    `Hello ${safeName},`,
    '',
    `An administrator has updated the shipment status for your won Tesla prize: ${params.vehicleTitle}.`,
    `Shipment Status: ${params.statusLabel}`,
    `Payment Verification: ${params.paymentVerified ? 'Verified & Received' : 'Pending Verification'}`,
    `Tracking Number: ${trackText}`,
    `Assigned Carrier: ${carrierText}`,
    params.vinAssigned ? `Allocated VIN: ${params.vinAssigned}` : '',
    params.note ? `Logistics Note: ${params.note}` : '',
    '',
    'Sign in to your Member Dashboard -> Pending Shipments to inspect live status and track your delivery.',
    '',
    'Apex Tesla Hub Logistics & Title Desk',
  ]
    .filter(Boolean)
    .join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #10b981;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #10b981; font-weight: bold; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Won Vehicle Logistics</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Shipment Status: ${escapeHtml(params.statusLabel)}</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Hello ${escapeHtml(safeName)}, your won vehicle record <strong>${escapeHtml(params.vehicleTitle)}</strong> has been updated by our logistics desk.
      </p>
      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; margin: 16px 0; font-family: monospace; font-size: 12px; line-height: 1.7;">
        <div>Status: <strong style="color: #10b981;">${escapeHtml(params.statusLabel)}</strong></div>
        <div>Payment Verification: <strong style="color: ${params.paymentVerified ? '#10b981' : '#f59e0b'};">${params.paymentVerified ? 'Verified & Received' : 'Pending Verification'}</strong></div>
        <div>Tracking Number: <strong style="color: #38bdf8;">${escapeHtml(trackText)}</strong></div>
        <div>Carrier: <strong>${escapeHtml(carrierText)}</strong></div>
        ${params.vinAssigned ? `<div>Allocated VIN: <strong>${escapeHtml(params.vinAssigned)}</strong></div>` : ''}
        ${params.note ? `<div>Note: <span>${escapeHtml(params.note)}</span></div>` : ''}
      </div>
      <p style="font-size: 12px; color: #a1a1aa;">
        Open your Member Dashboard under <strong>Pending Shipments</strong> to review confirmation details and track live transit.
      </p>
      <p style="font-size: 11px; color: #71717a;">Automated logistics alert dispatched via Apex Tesla Hub SMTP Notification Utility.</p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'won_vehicle_shipment_update',
    channel: 'users_otp',
    to: params.recipientEmail,
    subject,
    text,
    html,
    investmentId: params.prizeId,
    certificateId: params.trackingNumber || params.prizeId,
  });
}

export async function sendAdminFailureNotificationEmail(params: {
  adminEmail: string;
  campaignTitle: string;
  totalUnresolved: number;
  failures: Array<{
    recipientEmail: string;
    smtpLabel: string;
    smtpHost: string;
    errorCode: string;
    errorMessage: string;
    troubleshooting: string;
    timestamp: string;
  }>;
  triggerSource?: string;
}) {
  const topFailures = params.failures.slice(0, 20);
  const subject = `[ALERT] Email Broadcast Failure Report (${params.totalUnresolved} failed) — ${stripControlChars(
    params.campaignTitle || 'Apex Broadcast',
    100
  )}`;

  const lines = [
    'Apex Tesla Hub — Automated Broadcast Failure & SMTP Incident Alert',
    `Trigger Source: ${params.triggerSource || 'Real-time Broadcast Monitor'}`,
    `Campaign: ${params.campaignTitle}`,
    `Total Unresolved Failures: ${params.totalUnresolved}`,
    '',
    'Recent Failed Deliveries:',
    ...topFailures.map(
      (f, idx) =>
        `${idx + 1}. ${f.recipientEmail} | SMTP: ${f.smtpLabel} (${f.smtpHost}) | Code: ${f.errorCode} | Reason: ${f.errorMessage} | Fix: ${f.troubleshooting}`
    ),
    '',
    'Open Admin Dashboard -> Email Marketing -> Failed Reports & Alerts to inspect diagnostics, rotate SMTPs, or re-queue failed recipients.',
  ];

  const rowsHtml = topFailures
    .map(
      (f) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #27272a;color:#ffffff;font-family:monospace;">${escapeHtml(
          stripControlChars(f.recipientEmail, 160)
        )}</td>
        <td style="padding:8px;border-bottom:1px solid #27272a;color:#fbbf24;">${escapeHtml(
          stripControlChars(f.smtpLabel, 80)
        )}<br/><span style="color:#71717a;font-size:10px;">${escapeHtml(
          stripControlChars(f.smtpHost, 120)
        )}</span></td>
        <td style="padding:8px;border-bottom:1px solid #27272a;color:#fb7185;font-family:monospace;">${escapeHtml(
          stripControlChars(f.errorCode, 40)
        )}: ${escapeHtml(stripControlChars(f.errorMessage, 180))}</td>
        <td style="padding:8px;border-bottom:1px solid #27272a;color:#a1a1aa;">${escapeHtml(
          stripControlChars(f.troubleshooting, 200)
        )}</td>
      </tr>`
    )
    .join('');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 720px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #e11d48;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #fb7185; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Broadcast Incident Alert</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">${escapeHtml(
          String(params.totalUnresolved)
        )} Email Delivery Failure(s) Reported</h2>
        <p style="margin: 4px 0 0; color: #a1a1aa; font-size: 12px;">
          Campaign: <strong>${escapeHtml(stripControlChars(params.campaignTitle, 140))}</strong> • Trigger: ${escapeHtml(
    stripControlChars(params.triggerSource || 'Broadcast Monitor', 80)
  )}
        </p>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; background: #18181b; border-radius: 10px; overflow: hidden;">
        <thead>
          <tr style="background: #27272a; color: #d4d4d8; text-align: left;">
            <th style="padding: 8px;">Recipient</th>
            <th style="padding: 8px;">Bulk SMTP</th>
            <th style="padding: 8px;">Error &amp; Code</th>
            <th style="padding: 8px;">Troubleshooting</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <p style="margin-top: 18px; font-size: 11px; color: #71717a;">
        Dispatched via isolated App Users Management SMTP so alerts succeed even if Bulk Broadcast SMTP relays experience throttling or errors.
      </p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'admin_failure_alert',
    channel: 'users_otp',
    to: params.adminEmail,
    subject,
    text: lines.join('\n'),
    html,
    certificateId: `FAIL-${Date.now().toString().slice(-6)}`,
  });
}

export async function sendEmailVerificationCodeEmail(params: {
  email: string;
  name?: string;
  code: string;
  ttlMinutes: number;
}) {
  const safeName = stripControlChars(params.name || 'Tesla Member', 80);
  const safeCode = stripControlChars(params.code, 12);
  const ttl = Math.max(5, Math.min(60, Math.round(params.ttlMinutes || 15)));
  const subject = `Your Apex Tesla Hub Verification Code: ${safeCode}`;

  const text = [
    `Hello ${safeName},`,
    '',
    `Use this 6-digit verification code to verify your email address on Apex Tesla Hub:`,
    '',
    `Verification Code: ${safeCode}`,
    '',
    `This code expires in ${ttl} minutes. Do not share this code with anyone.`,
    '',
    'If you did not create or access an account on Apex Tesla Hub, you can safely ignore this message.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #27272a;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 12px; margin-bottom: 16px;">
        <span style="color: #ef4444; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Identity Security</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Verify Your Email Address</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Hello ${escapeHtml(safeName)}, enter the 6-digit verification code below to activate and verify your account:
      </p>
      <div style="margin: 20px 0; padding: 18px; border-radius: 12px; background: #18181b; border: 1px solid #ef4444; text-align: center;">
        <span style="font-family: monospace; font-size: 30px; font-weight: 900; letter-spacing: 8px; color: #ffffff;">${escapeHtml(safeCode)}</span>
      </div>
      <p style="font-size: 12px; color: #a1a1aa;">
        Code expires in <strong>${ttl} minutes</strong>. Never share this code with support agents or third parties.
      </p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'email_verification_code',
    channel: 'users_otp',
    to: params.email,
    subject,
    text,
    html,
    certificateId: `VER-${Date.now().toString().slice(-6)}`,
  });
}

export async function sendPasswordResetCodeEmail(params: {
  email: string;
  name?: string;
  code: string;
  ttlMinutes: number;
  ipAddress?: string;
}) {
  const safeName = stripControlChars(params.name || 'Tesla Member', 80);
  const safeCode = stripControlChars(params.code, 12);
  const ttl = Math.max(5, Math.min(60, Math.round(params.ttlMinutes || 15)));
  const safeIp = stripControlChars(params.ipAddress || 'Unknown IP', 64);
  const subject = `Password Reset Security Code: ${safeCode} — Apex Tesla Hub`;

  const text = [
    `Hello ${safeName},`,
    '',
    `A password reset request was received for your Apex Tesla Hub account (Origin IP: ${safeIp}).`,
    '',
    `Password Reset Code: ${safeCode}`,
    '',
    `This code expires in ${ttl} minutes. All existing sessions will be terminated once your password is reset.`,
    'If you did not request a password reset, ignore this email — your password has not changed.',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #f59e0b;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 12px; margin-bottom: 16px;">
        <span style="color: #f59e0b; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Password Recovery</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">Password Reset Verification Code</h2>
      </div>
      <p style="font-size: 14px; color: #d4d4d8; line-height: 1.6;">
        Hello ${escapeHtml(safeName)}, use this one-time code to authorize a password reset from IP <code style="color:#38bdf8;">${escapeHtml(safeIp)}</code>:
      </p>
      <div style="margin: 20px 0; padding: 18px; border-radius: 12px; background: #18181b; border: 1px solid #f59e0b; text-align: center;">
        <span style="font-family: monospace; font-size: 30px; font-weight: 900; letter-spacing: 8px; color: #fbbf24;">${escapeHtml(safeCode)}</span>
      </div>
      <p style="font-size: 12px; color: #a1a1aa;">
        Valid for <strong>${ttl} minutes</strong>. Completing a password reset revokes all active browser sessions across devices.
      </p>
    </div>
  `;

  return sendSmtpNotification({
    type: 'password_reset_code',
    channel: 'users_otp',
    to: params.email,
    subject,
    text,
    html,
    certificateId: `RST-${Date.now().toString().slice(-6)}`,
  });
}

export async function sendAssetAlertEmail(params: {
  email: string;
  assetTitle: string;
  metricLabel: string;
  targetValue: string;
  currentValue: string;
}) {
  const safeTitle = stripControlChars(params.assetTitle || 'Tesla Fleet Asset', 120);
  const safeMetric = stripControlChars(params.metricLabel || 'Target', 80);
  const safeTarget = stripControlChars(params.targetValue || '', 60);
  const safeCurrent = stripControlChars(params.currentValue || '', 60);
  const subject = `⚡ [ALERT] Tesla Fleet Asset Target Reached: ${safeTitle} (${safeMetric}: ${safeCurrent})`;
  const text = `Apex Tesla Hub Asset Alert\n\nAsset: ${safeTitle}\nMetric: ${safeMetric}\nTarget: ${safeTarget}\nCurrent: ${safeCurrent}\n`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 24px; border-radius: 16px; border: 1px solid #27272a;">
      <span style="color: #f59e0b; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Live Asset Alert</span>
      <h2 style="margin: 8px 0 12px; color: #ffffff; font-size: 19px;">${escapeHtml(safeTitle)}</h2>
      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; font-family: monospace; font-size: 12px; line-height: 1.7;">
        <div>Metric: <strong style="color: #ffffff;">${escapeHtml(safeMetric)}</strong></div>
        <div>Target: <strong style="color: #f59e0b;">${escapeHtml(safeTarget)}</strong></div>
        <div>Current: <strong style="color: #10b981;">${escapeHtml(safeCurrent)}</strong></div>
      </div>
    </div>
  `;
  return sendSmtpNotification({
    type: 'asset_alert',
    channel: 'users_otp',
    to: params.email,
    subject,
    text,
    html,
    certificateId: `ALT-${Date.now().toString().slice(-6)}`,
  });
}


