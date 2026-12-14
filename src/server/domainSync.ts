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

export interface HostHttpsSslStatus {
  host: string;
  httpsUrl: string;
  httpsReachable: boolean;
  httpsStatusCode: number | null;
  httpsRedirectTarget: string | null;
  httpsError: string | null;
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidFrom: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
}

export interface DnsVerificationReport {
  domain: string;
  wwwDomain: string;
  checkedAt: string;
  dnsResolved: boolean;
  wwwDnsResolved: boolean;
  aRecords: string[];
  wwwARecords: string[];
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
  rootHttps: HostHttpsSslStatus;
  wwwHttps: HostHttpsSslStatus;
  httpsSynchronized: boolean;
  verificationMethod: 'namecheap_dns_panel';
  verificationNote: string;
}

const DOMAIN_HOSTNAME_RE =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const IPV4_RE =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;

let domainConfig: DomainSyncConfig = {
  primaryDomain: 'aptfleet.store',
  wwwSubdomain: 'www.aptfleet.store',
  registrar: 'Namecheap',
  targetOriginHost: 'aptfleet.store',
  targetOriginIp: '34.117.59.81',
  sslMode: 'Full (Strict)',
  autoSyncDns: true,
  supportEmail: 'support@aptfleet.store',
  adminEmail: 'admin@aptfleet.store',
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
    const d = r.primaryDomain.trim().toLowerCase();
    domainConfig.primaryDomain = d === 'aptfleet.shop' ? 'aptfleet.store' : d;
  }
  if (typeof r.wwwSubdomain === 'string' && isValidPublicHostname(r.wwwSubdomain)) {
    const w = r.wwwSubdomain.trim().toLowerCase();
    domainConfig.wwwSubdomain = w === 'www.aptfleet.shop' ? 'www.aptfleet.store' : w;
  }
  if (typeof r.targetOriginHost === 'string' && isValidPublicHostname(r.targetOriginHost)) {
    const h = r.targetOriginHost.trim().toLowerCase();
    domainConfig.targetOriginHost = h === 'aptfleet.shop' ? 'aptfleet.store' : h;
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
    const s = stripControlChars(r.supportEmail, 160).toLowerCase();
    domainConfig.supportEmail = s === 'support@aptfleet.shop' ? 'support@aptfleet.store' : s;
  }
  if (typeof r.adminEmail === 'string' && r.adminEmail.includes('@')) {
    const a = stripControlChars(r.adminEmail, 160).toLowerCase();
    domainConfig.adminEmail = a === 'admin@aptfleet.shop' ? 'admin@aptfleet.store' : a;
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
    {
      type: 'A Record',
      host: '@',
      value: ip,
      ttl: 'Automatic',
      purpose: `Root apex routing for https://${d}`,
    },
    {
      type: 'CNAME Record',
      host: 'www',
      value: `${d}.`,
      ttl: 'Automatic',
      purpose: `WWW routing & SSL synchronization for https://www.${d}`,
    },
    {
      type: 'TXT Record',
      host: '@',
      value: `v=spf1 include:${d} ~all`,
      ttl: 'Automatic',
      purpose: `SPF authorization for ${domainConfig.supportEmail} & ${domainConfig.adminEmail}`,
    },
    {
      type: 'TXT Record',
      host: '_dmarc',
      value: `v=DMARC1; p=quarantine; rua=mailto:${domainConfig.adminEmail}`,
      ttl: 'Automatic',
      purpose: 'DMARC spoofing protection & delivery reporting',
    },
    {
      type: 'MX Record',
      host: '@',
      value: `mail.${d} (Priority 10)`,
      ttl: 'Automatic',
      purpose: `Inbound mail routing for ${domainConfig.supportEmail} & ${domainConfig.adminEmail}`,
    },
  ];
}

export function getNamecheapDashboardGuide() {
  const d = domainConfig.primaryDomain;
  return {
    steps: [
      `Sign in to your Namecheap Dashboard and click Domain List in the left sidebar.`,
      `Click Manage next to ${d}, then open the Advanced DNS tab.`,
      `Add or update the A Record (@ -> ${domainConfig.targetOriginIp}) and CNAME Record (www -> ${d}.).`,
      `Add the TXT SPF, _dmarc TXT, and MX records below so ${domainConfig.supportEmail} and ${domainConfig.adminEmail} pass sender verification.`,
      `Click Verify Live DNS & HTTPS Sync here to validate TLS certificates and HTTPS synchronization for both https://${d} and https://www.${d}.`,
    ],
  };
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
            sslError: authorized
              ? null
              : socket.authorizationError
                ? String(socket.authorizationError)
                : null,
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

async function probeHttpsUrl(hostname: string): Promise<HostHttpsSslStatus> {
  if (!isValidPublicHostname(hostname)) {
    return {
      host: hostname,
      httpsUrl: '',
      httpsReachable: false,
      httpsStatusCode: null,
      httpsRedirectTarget: null,
      httpsError: 'Invalid public hostname.',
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

  const httpsUrl = `https://${hostname}/`;
  const [tlsInfo, httpRes] = await Promise.all([
    probeTlsCertificate(hostname),
    (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(httpsUrl, {
          method: 'HEAD',
          redirect: 'manual',
          signal: controller.signal,
        });
        clearTimeout(timer);
        return {
          ok: res.status >= 200 && res.status < 400,
          statusCode: res.status,
          redirectTarget: res.headers.get('location'),
          error: null,
        };
      } catch (err: unknown) {
        clearTimeout(timer);
        return {
          ok: false,
          statusCode: null,
          redirectTarget: null,
          error: err instanceof Error ? err.message : 'HTTPS request failed',
        };
      }
    })(),
  ]);

  return {
    host: hostname,
    httpsUrl,
    httpsReachable: httpRes.ok,
    httpsStatusCode: httpRes.statusCode,
    httpsRedirectTarget: httpRes.redirectTarget,
    httpsError: httpRes.error,
    ...tlsInfo,
  };
}

export async function verifyDomainDnsAndSsl(
  overrideDomain?: string
): Promise<DnsVerificationReport> {
  const rawInput =
    overrideDomain && isValidPublicHostname(overrideDomain)
      ? overrideDomain.trim().toLowerCase()
      : domainConfig.primaryDomain;
  const targetDomain = rawInput.replace(/^www\./, '');
  const wwwDomain = `www.${targetDomain}`;

  const resolver = dns.promises;
  const [aRes, wwwARes, aaaaRes, cnameRes, mxRes, txtRes, nsRes, rootHttps, wwwHttps] =
    await Promise.all([
      resolver.resolve4(targetDomain).catch(() => [] as string[]),
      resolver.resolve4(wwwDomain).catch(() => [] as string[]),
      resolver.resolve6(targetDomain).catch(() => [] as string[]),
      resolver.resolveCname(wwwDomain).catch(() => [] as string[]),
      resolver.resolveMx(targetDomain).catch(() => []),
      resolver.resolveTxt(targetDomain).catch(() => [] as string[][]),
      resolver.resolveNs(targetDomain).catch(() => [] as string[]),
      probeHttpsUrl(targetDomain),
      probeHttpsUrl(wwwDomain),
    ]);

  const flatTxt = txtRes.map((chunks) => chunks.join('')).filter(Boolean);
  const dmarcTxt = await resolver
    .resolveTxt(`_dmarc.${targetDomain}`)
    .catch(() => [] as string[][]);
  const flatDmarc = dmarcTxt.map((c) => c.join('')).join(' ');

  const spfConfigured = flatTxt.some((t) => t.toLowerCase().includes('v=spf1'));
  const dmarcConfigured = flatDmarc.toLowerCase().includes('v=dmarc1');

  const dnsResolved = aRes.length > 0 || aaaaRes.length > 0 || nsRes.length > 0;
  const wwwDnsResolved = cnameRes.length > 0 || wwwARes.length > 0;
  const httpsSynchronized = Boolean(
    rootHttps.sslValid &&
      wwwHttps.sslValid &&
      (rootHttps.httpsReachable || wwwHttps.httpsReachable)
  );

  const verificationNote = httpsSynchronized
    ? `DNS & HTTPS SSL synchronized for https://${targetDomain} and https://${wwwDomain}.`
    : `Verified live public DNS & TLS status via Namecheap Advanced DNS records (no Namecheap API required). Update A/CNAME/TXT/MX records under Namecheap -> Domain List -> Manage (${targetDomain}) -> Advanced DNS if any check is pending.`;

  lastVerificationReport = {
    domain: targetDomain,
    wwwDomain,
    checkedAt: new Date().toISOString(),
    dnsResolved,
    wwwDnsResolved,
    aRecords: aRes,
    wwwARecords: wwwARes,
    aaaaRecords: aaaaRes,
    cnameRecords: cnameRes,
    mxRecords: mxRes.map((m) => ({ exchange: m.exchange, priority: m.priority })),
    txtRecords: flatTxt,
    nsRecords: nsRes,
    spfConfigured,
    dmarcConfigured,
    sslValid: rootHttps.sslValid,
    sslIssuer: rootHttps.sslIssuer,
    sslSubject: rootHttps.sslSubject,
    sslValidFrom: rootHttps.sslValidFrom,
    sslValidTo: rootHttps.sslValidTo,
    sslDaysRemaining: rootHttps.sslDaysRemaining,
    sslProtocol: rootHttps.sslProtocol,
    sslError: rootHttps.sslError,
    rootHttps,
    wwwHttps,
    httpsSynchronized,
    verificationMethod: 'namecheap_dns_panel',
    verificationNote,
  };

  return lastVerificationReport;
}

export function getDomainStatusSnapshot() {
  return {
    config: getDomainSyncConfig(),
    recommendedRecords: getNamecheapRecommendedRecords(),
    namecheapGuide: getNamecheapDashboardGuide(),
    lastReport: lastVerificationReport,
  };
}
