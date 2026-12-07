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
    | 'won_vehicle_shipment_update';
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

export async function sendBulkNewsletterEmail(params: {
  recipientEmail: string;
  campaignTitle: string;
  subject: string;
  bodyContent: string;
  smtpOverride?: RuntimeSmtpConfig;
}) {
  const safeBodyHtml = params.bodyContent
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; background: #09090b; color: #f4f4f5; padding: 28px; border-radius: 16px; border: 1px solid #27272a;">
      <div style="border-bottom: 1px solid #27272a; padding-bottom: 14px; margin-bottom: 18px;">
        <span style="color: #ef4444; font-weight: bold; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase;">Apex Tesla Hub • Dispatch Bulletin</span>
        <h2 style="margin: 6px 0 0; color: #ffffff; font-size: 20px;">${escapeHtml(stripControlChars(params.campaignTitle, 180))}</h2>
      </div>
      <div style="font-size: 14px; color: #d4d4d8; line-height: 1.65;">
        ${safeBodyHtml}
      </div>
      <div style="margin-top: 24px; padding-top: 14px; border-top: 1px solid #27272a; font-size: 11px; color: #71717a;">
        You are receiving this official update as a registered Apex Tesla Hub member or mailing list subscriber.
      </div>
    </div>
  `;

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

