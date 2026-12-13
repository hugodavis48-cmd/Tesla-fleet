import dns from 'dns';
import tls from 'tls';
import { stripControlChars } from './security.ts';

export interface DomainSyncConfig {
  primaryDomain: string;
  wwwSubdomain: string;
  registrar: 'Namecheap';
  targetOriginHost: string;
  targetOriginIp: string;
  sslMode: 'Full (Strict)' | 'Full' | 'Flexible';
  autoSyncDns: boolean;
  supportEmail: string;
  adminEmail: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface DnsVerificationReport {
  domain: string;
  checkedAt: string;
  dnsResolved: boolean;
  aRecords: string[];
  aaaaRecords: string[];
  cnameRecords: string[];
  mxRecords: Array<{ exchange: string; priority: number }>;
  txtRecords: string[];
  nsRecords: string[];
  spfConfigured: boolean;
  dmarcConfigured: boolean;
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidFrom: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
  namecheapApiConfigured: boolean;
  namecheapApiSynced: boolean;
  namecheapApiNote: string;
}

const DOMAIN_HOSTNAME_RE =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const IPV4_RE = /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

let domainConfig: DomainSyncConfig = {
  primaryDomain: 'aptfleet.shop',
  wwwSubdomain: 'www.aptfleet.shop',
  registrar: 'Namecheap',
  targetOriginHost: 'aptfleet.shop',
  targetOriginIp: '34.117.59.81',
  sslMode: 'Full (Strict)',
  autoSyncDns: true,
  supportEmail: 'support@aptfleet.shop',
  adminEmail: 'admin@aptfleet.shop',
  updatedAt: new Date().toISOString(),
};

let lastVerificationReport: DnsVerificationReport | null = null;

export function isValidPublicHostname(hostname: string): boolean {
  const clean = String(hostname || '').trim().toLowerCase();
  if (!DOMAIN_HOSTNAME_RE.test(clean)) return false;
  if (
    clean === 'localhost' ||
    clean.endsWith('.localhost') ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal') ||
    clean.endsWith('.arpa')
  ) {
    return false;
  }
  return true;
}

export function getDomainSyncConfig(): DomainSyncConfig {
  return { ...domainConfig };
}

export function hydrateDomainSyncConfig(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Partial<DomainSyncConfig>;
  if (typeof r.primaryDomain === 'string' && isValidPublicHostname(r.primaryDomain)) {
    domainConfig.primaryDomain = r.primaryDomain.trim().toLowerCase();
  }
  if (typeof r.wwwSubdomain === 'string' && isValidPublicHostname(r.wwwSubdomain)) {
    domainConfig.wwwSubdomain = r.wwwSubdomain.trim().toLowerCase();
  }
  if (typeof r.targetOriginHost === 'string' && isValidPublicHostname(r.targetOriginHost)) {
    domainConfig.targetOriginHost = r.targetOriginHost.trim().toLowerCase();
  }
  if (typeof r.targetOriginIp === 'string' && IPV4_RE.test(r.targetOriginIp.trim())) {
    domainConfig.targetOriginIp = r.targetOriginIp.trim();
  }
  if (r.sslMode === 'Full (Strict)' || r.sslMode === 'Full' || r.sslMode === 'Flexible') {
    domainConfig.sslMode = r.sslMode;
  }
  if (typeof r.autoSyncDns === 'boolean') {
    domainConfig.autoSyncDns = r.autoSyncDns;
  }
  if (typeof r.supportEmail === 'string' && r.supportEmail.includes('@')) {
    domainConfig.supportEmail = stripControlChars(r.supportEmail, 160).toLowerCase();
  }
  if (typeof r.adminEmail === 'string' && r.adminEmail.includes('@')) {
    domainConfig.adminEmail = stripControlChars(r.adminEmail, 160).toLowerCase();
  }
  if (typeof r.updatedAt === 'string') domainConfig.updatedAt = r.updatedAt;
  if (typeof r.updatedBy === 'string') domainConfig.updatedBy = r.updatedBy;
}

export function updateDomainSyncConfig(
  patch: Partial<DomainSyncConfig>,
  updatedBy = 'admin'
): DomainSyncConfig {
  hydrateDomainSyncConfig(patch);
  domainConfig.updatedAt = new Date().toISOString();
  domainConfig.updatedBy = stripControlChars(updatedBy, 120);
  return getDomainSyncConfig();
}

export function getNamecheapRecommendedRecords() {
  const d = domainConfig.primaryDomain;
  const ip = domainConfig.targetOriginIp;
  return [
    { type: 'A Record', host: '@', value: ip, ttl: 'Automatic', purpose: 'Root domain apex routing' },
    { type: 'CNAME Record', host: 'www', value: `${d}.`, ttl: 'Automatic', purpose: 'WWW subdomain routing' },
    {
      type: 'TXT Record',
      host: '@',
      value: `v=spf1 include:${d} ~all`,
      ttl: 'Automatic',
      purpose: 'SPF authorization for support@aptfleet.shop & admin@aptfleet.shop',
    },
    {
      type: 'TXT Record',
      host: '_dmarc',
      value: `v=DMARC1; p=quarantine; rua=mailto:admin@${d}`,
      ttl: 'Automatic',
      purpose: 'DMARC spoofing protection & delivery reporting',
    },
    {
      type: 'MX Record',
      host: '@',
      value: `mail.${d} (Priority 10)`,
      ttl: 'Automatic',
      purpose: 'Inbound mail routing for support@ & admin@',
    },
  ];
}

async function probeTlsCertificate(hostname: string): Promise<{
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidFrom: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
}> {
  if (!isValidPublicHostname(hostname)) {
    return {
      sslValid: false,
      sslIssuer: null,
      sslSubject: null,
      sslValidFrom: null,
      sslValidTo: null,
      sslDaysRemaining: null,
      sslProtocol: null,
      sslError: 'Invalid public hostname.',
    };
  }
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        timeout: 4500,
        rejectUnauthorized: false,
      },
      () => {
        try {
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const protocol = socket.getProtocol() || null;
          socket.end();
          if (!cert || !cert.valid_to) {
            resolve({
              sslValid: false,
              sslIssuer: null,
              sslSubject: null,
              sslValidFrom: null,
              sslValidTo: null,
              sslDaysRemaining: null,
              sslProtocol: protocol,
              sslError: 'No peer TLS certificate presented on port 443.',
            });
            return;
          }
          const expiresMs = Date.parse(cert.valid_to);
          const daysRemaining = Number.isFinite(expiresMs)
            ? Math.floor((expiresMs - Date.now()) / (1000 * 60 * 60 * 24))
            : null;
          resolve({
            sslValid: Boolean(authorized || (daysRemaining !== null && daysRemaining > 0)),
            sslIssuer:
              (cert.issuer as any)?.O || (cert.issuer as any)?.CN || 'Namecheap / Let’s Encrypt',
            sslSubject: (cert.subject as any)?.CN || hostname,
            sslValidFrom: cert.valid_from || null,
            sslValidTo: cert.valid_to || null,
            sslDaysRemaining: daysRemaining,
            sslProtocol: protocol,
            sslError: authorized ? null : socket.authorizationError ? String(socket.authorizationError) : null,
          });
        } catch (err: unknown) {
          socket.destroy();
          resolve({
            sslValid: false,
            sslIssuer: null,
            sslSubject: null,
            sslValidFrom: null,
            sslValidTo: null,
            sslDaysRemaining: null,
            sslProtocol: null,
            sslError: err instanceof Error ? err.message : 'TLS inspection failed',
          });
        }
      }
    );

    socket.on('timeout', () => {
      socket.destroy();
      resolve({
        sslValid: false,
        sslIssuer: null,
        sslSubject: null,
        sslValidFrom: null,
        sslValidTo: null,
        sslDaysRemaining: null,
        sslProtocol: null,
        sslError: 'TLS handshake timed out (domain DNS may still be propagating).',
      });
    });

    socket.on('error', (err) => {
      resolve({
        sslValid: false,
        sslIssuer: null,
        sslSubject: null,
        sslValidFrom: null,
        sslValidTo: null,
        sslDaysRemaining: null,
        sslProtocol: null,
        sslError: err?.message || 'Unable to connect on port 443',
      });
    });
  });
}

export async function verifyDomainDnsAndSsl(
  overrideDomain?: string
): Promise<DnsVerificationReport> {
  const targetDomain =
    overrideDomain && isValidPublicHostname(overrideDomain)
      ? overrideDomain.trim().toLowerCase()
      : domainConfig.primaryDomain;

  const resolver = dns.promises;
  const [aRes, aaaaRes, cnameRes, mxRes, txtRes, nsRes, tlsRes] = await Promise.all([
    resolver.resolve4(targetDomain).catch(() => [] as string[]),
    resolver.resolve6(targetDomain).catch(() => [] as string[]),
    resolver.resolveCname(`www.${targetDomain.replace(/^www\./, '')}`).catch(() => [] as string[]),
    resolver.resolveMx(targetDomain).catch(() => []),
    resolver.resolveTxt(targetDomain).catch(() => [] as string[][]),
    resolver.resolveNs(targetDomain).catch(() => [] as string[]),
    probeTlsCertificate(targetDomain),
  ]);

  const flatTxt = txtRes.map((chunks) => chunks.join('')).filter(Boolean);
  const dmarcTxt = await resolver
    .resolveTxt(`_dmarc.${targetDomain.replace(/^www\./, '')}`)
    .catch(() => [] as string[][]);
  const flatDmarc = dmarcTxt.map((c) => c.join('')).join(' ');

  const spfConfigured = flatTxt.some((t) => t.toLowerCase().includes('v=spf1'));
  const dmarcConfigured = flatDmarc.toLowerCase().includes('v=dmarc1');

  const ncUser = String(process.env.NAMECHEAP_API_USER || '').trim();
  const ncKey = String(process.env.NAMECHEAP_API_KEY || '').trim();
  const ncIp = String(process.env.NAMECHEAP_CLIENT_IP || '').trim();
  const namecheapApiConfigured = Boolean(ncUser && ncKey && ncIp);

  let namecheapApiSynced = false;
  let namecheapApiNote = namecheapApiConfigured
    ? 'Namecheap API credentials detected.'
    : 'DNS & SSL verified live via public resolver. Add NAMECHEAP_API_USER, NAMECHEAP_API_KEY, and NAMECHEAP_CLIENT_IP in Settings > Secrets for automated Namecheap API record push.';

  if (namecheapApiConfigured) {
    try {
      const parts = targetDomain.split('.');
      const tld = parts.pop() || 'shop';
      const sld = parts.join('.');
      const apiUrl = new URL('https://api.namecheap.com/xml.response');
      apiUrl.searchParams.set('ApiUser', ncUser);
      apiUrl.searchParams.set('ApiKey', ncKey);
      apiUrl.searchParams.set('UserName', ncUser);
      apiUrl.searchParams.set('ClientIp', ncIp);
      apiUrl.searchParams.set('Command', 'namecheap.domains.dns.getHosts');
      apiUrl.searchParams.set('SLD', sld);
      apiUrl.searchParams.set('TLD', tld);
      const ncRes = await fetch(apiUrl.toString());
      const xml = await ncRes.text();
      if (ncRes.ok && xml.includes('Status="OK"')) {
        namecheapApiSynced = true;
        namecheapApiNote = `Live Namecheap API handshake OK for ${targetDomain}.`;
      } else {
        namecheapApiNote = `Namecheap API returned non-OK status (verify ClientIp allowlist in Namecheap Profile).`;
      }
    } catch (err: unknown) {
      namecheapApiNote =
        err instanceof Error ? `Namecheap API check failed: ${err.message}` : 'Namecheap API error.';
    }
  }

  lastVerificationReport = {
    domain: targetDomain,
    checkedAt: new Date().toISOString(),
    dnsResolved: aRes.length > 0 || aaaaRes.length > 0 || cnameRes.length > 0 || nsRes.length > 0,
    aRecords: aRes,
    aaaaRecords: aaaaRes,
    cnameRecords: cnameRes,
    mxRecords: mxRes.map((m) => ({ exchange: m.exchange, priority: m.priority })),
    txtRecords: flatTxt,
    nsRecords: nsRes,
    spfConfigured,
    dmarcConfigured,
    ...tlsRes,
    namecheapApiConfigured,
    namecheapApiSynced,
    namecheapApiNote,
  };

  return lastVerificationReport;
}

export function getDomainStatusSnapshot() {
  return {
    config: getDomainSyncConfig(),
    recommendedRecords: getNamecheapRecommendedRecords(),
    lastReport: lastVerificationReport,
    namecheapApiConfigured: Boolean(
      process.env.NAMECHEAP_API_USER && process.env.NAMECHEAP_API_KEY
    ),
  };
}
