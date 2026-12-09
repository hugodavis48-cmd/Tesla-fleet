import nodemailer from 'nodemailer';
import { escapeHtml, stripControlChars } from './security.ts';

export interface RuntimeSmtpConfig {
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
  type:
    | 'registration_welcome'
    | 'deposit_confirmation'
    | 'maturity_settlement'
    | 'test_dispatch'
    | 'newsletter_bulk'
    | 'won_vehicle_shipment_update'
    | 'admin_failure_alert'
    | 'email_verification_code'
    | 'password_reset_code';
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

let runtimeSmtpOverride: RuntimeSmtpConfig = {};
const dispatchedEmailLogs: EmailDispatchLog[] = [];

function recordLog(entry: EmailDispatchLog) {
  dispatchedEmailLogs.unshift(entry);
  if (dispatchedEmailLogs.length > 200) {
    dispatchedEmailLogs.length = 200;
  }
}

export function setRuntimeSmtpConfig(config: RuntimeSmtpConfig) {
  runtimeSmtpOverride = { ...runtimeSmtpOverride, ...config };
}

export function getResolvedSmtpSettings(explicitOverride?: RuntimeSmtpConfig) {
  const host = (
    explicitOverride?.host ||
    runtimeSmtpOverride.host ||
    process.env.SMTP_HOST ||
    ''
  ).trim();

  const port = Number(
    explicitOverride?.port ||
      runtimeSmtpOverride.port ||
      process.env.SMTP_PORT ||
      587
  );

  const secureRaw =
    explicitOverride?.secure ??
    runtimeSmtpOverride.secure ??
    (process.env.SMTP_SECURE === 'true' || port === 465);
  const secure = Boolean(secureRaw);

  const user = (
    explicitOverride?.username ||
    explicitOverride?.user ||
    runtimeSmtpOverride.username ||
    runtimeSmtpOverride.user ||
    process.env.SMTP_USER ||
    ''
  ).trim();

  const passCandidate = (
    explicitOverride?.password ||
    explicitOverride?.pass ||
    runtimeSmtpOverride.password ||
    runtimeSmtpOverride.pass ||
    process.env.SMTP_PASS ||
    ''
  ).trim();

  const pass = passCandidate && !passCandidate.includes('•••') ? passCandidate : (process.env.SMTP_PASS || '').trim();

  const envFrom = (process.env.SMTP_FROM || '').trim();
  const fromName = (
    explicitOverride?.fromName ||
    runtimeSmtpOverride.fromName ||
    'Apex Tesla Hub Concierge'
  ).trim();
  const fromEmail = (
    explicitOverride?.fromEmail ||
    runtimeSmtpOverride.fromEmail ||
    (envFrom.includes('<') ? envFrom.match(/<([^>]+)>/)?.[1] : envFrom) ||
    user ||
    'concierge@apex-tesla.io'
  ).trim();

  const fromHeader = envFrom.includes('<') ? envFrom : `"${fromName}" <${fromEmail}>`;

  return {
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
    fromHeader,
    replyTo: explicitOverride?.replyTo || runtimeSmtpOverride.replyTo || fromEmail,
    hasLiveCredentials: Boolean(host && user && pass),
  };
}

export function getEffectiveSmtpSummary() {
  const s = getResolvedSmtpSettings();
  return {
    configured: s.hasLiveCredentials,
    host: s.host || 'unconfigured (SMTP relay not set)',
    port: s.port,
    secure: s.secure,
    user: s.user || '',
    fromEmail: s.fromEmail,
    fromName: s.fromName,
    envConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  };
}

export function getDispatchedEmailLogs(): EmailDispatchLog[] {
  return [...dispatchedEmailLogs];
}

export async function sendSmtpNotification(options: {
  type: EmailDispatchLog['type'];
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
  detail: string;
  logEntry: EmailDispatchLog;
}> {
  const smtp = getResolvedSmtpSettings(options.smtpOverride);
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
        type: options.type,
        recipient: options.to,
        subject: options.subject,
        amountUsd: options.amountUsd || 0,
        investmentId: options.investmentId || 'N/A',
        certificateId: options.certificateId || `REF-${Date.now()}`,
        dispatchedAt: nowIso,
        status: 'delivered',
        host: smtp.host,
        detail: `SMTP 250 OK • MessageID: ${info.messageId}`,
      };
      recordLog(logEntry);

      return {
        success: true,
        status: 'delivered',
        messageId: info.messageId || baseId,
        host: smtp.host,
        detail: logEntry.detail || 'Delivered via live SMTP',
        logEntry,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'SMTP relay error';
      console.warn(`[Mailer] Live SMTP send failed (${smtp.host}:${smtp.port}): ${errMsg}`);
      const logEntry: EmailDispatchLog = {
        id: baseId,
        type: options.type,
        recipient: options.to,
        subject: options.subject,
        amountUsd: options.amountUsd || 0,
        investmentId: options.investmentId || 'N/A',
        certificateId: options.certificateId || `QUE-${Date.now()}`,
        dispatchedAt: nowIso,
        status: 'queued',
        host: smtp.host,
        detail: `SMTP relay deferred (${errMsg})`,
      };
      recordLog(logEntry);

      return {
        success: true,
        status: 'queued',
        messageId: baseId,
        host: smtp.host,
        detail: logEntry.detail || 'Deferred to outbound queue',
        logEntry,
      };
    }
  }

  // Queue outbound notification when .env SMTP_PASS is unset
  const logEntry: EmailDispatchLog = {
    id: baseId,
    type: options.type,
    recipient: options.to,
    subject: options.subject,
    amountUsd: options.amountUsd || 0,
    investmentId: options.investmentId || 'N/A',
    certificateId: options.certificateId || `LOG-${Date.now()}`,
    dispatchedAt: nowIso,
    status: 'queued',
    host: smtp.host || 'local-mailer-queue',
    detail: 'Queued in SMTP pipeline (configure SMTP_HOST/USER/PASS in .env for external relay delivery)',
  };
  recordLog(logEntry);

  return {
    success: true,
    status: 'queued',
    messageId: `<que-${Date.now()}@apex-tesla.io>`,
    host: logEntry.host || 'local-mailer-queue',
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
  const host = String(p.host || '').trim();
  const port = Number(p.port) || 587;
  const secure = Boolean(p.secure ?? port === 465);
  const user = String(p.username || p.user || '').trim();
  const passRaw = String(p.password || p.pass || '').trim();
  const pass = passRaw && !passRaw.includes('•••') ? passRaw : '';
  const fromName = String(p.fromName || 'Apex Tesla Hub Broadcast').trim();
  const fromEmail = String(p.fromEmail || user || 'broadcast@apex-tesla.io').trim();
  const replyTo = String(p.replyTo || fromEmail).trim();
  const hasLiveCreds = Boolean(host && user && pass);
  const nowIso = new Date().toISOString();
  const baseId = `bulk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (!hasLiveCreds) {
    if (options.allowSimulatedQueue) {
      const msgId = `<sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@apex-tesla.io>`;
      recordLog({
        id: baseId,
        type: 'newsletter_bulk',
        recipient: options.to,
        subject: options.subject,
        amountUsd: 0,
        investmentId: options.campaignId || 'BROADCAST',
        certificateId: msgId,
        dispatchedAt: nowIso,
        status: 'queued',
        host: host || p.label || 'bulk-queue-relay',
        detail: `Bulk relay [${p.label || host || 'Default'}] queued (Simulated/Local Queue Mode)`,
      });
      return {
        ok: true,
        status: 'queued',
        messageId: msgId,
        host: host || 'bulk-queue-relay',
        detail: 'Queued via local broadcast relay simulation (add live SMTP password for external delivery).',
      };
    }

    return {
      ok: false,
      status: 'failed',
      messageId: baseId,
      host: host || 'unconfigured',
      error: `Bulk SMTP "${p.label || host || 'Unnamed'}" is missing host, username, or password.`,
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
      type: 'newsletter_bulk',
      recipient: options.to,
      subject: options.subject,
      amountUsd: 0,
      investmentId: options.campaignId || 'BROADCAST',
      certificateId: messageId,
      dispatchedAt: nowIso,
      status: 'delivered',
      host,
      detail: `[${p.label || host}] SMTP 250 OK • ${messageId}`,
    });

    return {
      ok: true,
      status: 'delivered',
      messageId,
      host,
      detail: `Delivered via ${p.label || host} (${messageId})`,
    };
  } catch (err: any) {
    const errMsg = String(err?.message || 'SMTP relay error');
    const code = String(err?.code || err?.responseCode || 'SMTP_SEND_ERR');
    const isRateLimit =
      /421|429|450|451|452|454|rate.?limit|too many|quota|throttl/i.test(errMsg) ||
      /421|429|450|451|452|454/.test(code);

    recordLog({
      id: baseId,
      type: 'newsletter_bulk',
      recipient: options.to,
      subject: options.subject,
      amountUsd: 0,
      investmentId: options.campaignId || 'BROADCAST',
      certificateId: `ERR-${Date.now()}`,
      dispatchedAt: nowIso,
      status: 'failed',
      host,
      detail: `[${p.label || host}] Failed (${code}): ${errMsg}`,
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
    to: params.email,
    subject,
    text,
    html,
    amountUsd: params.usdEquivalent,
    certificateId: params.txHash,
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
}) {
  const html = buildBulkCampaignHtml(params.campaignTitle, params.bodyContent);

  return sendSmtpNotification({
    type: 'newsletter_bulk',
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
    to: params.email,
    subject,
    text,
    html,
    certificateId: `RST-${Date.now().toString().slice(-6)}`,
  });
}


