import dns from 'dns';
import tls from 'tls';
import { stripControlChars } from './security.ts';

export interface DomainSyncConfig {
  primaryDomain: string;
  wwwSubdomain: string;
  registrar: 'Namecheap';
  targetOriginHost: string;
  targetOriginIp: string;
  firebaseTxtToken?: string;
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
  reachable: boolean;
  httpsReachable: boolean;
  httpsStatusCode: number | null;
  statusCode: number | null;
  httpsRedirectTarget: string | null;
  httpsError: string | null;
  error: string | null;
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidFrom: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
}

export interface DnsPropagationResolverCheck {
  resolverName: string;
  resolverIp: string;
  aRecords: string[];
  wwwCnameRecords: string[];
  wwwARecords: string[];
  aMatched: boolean;
  wwwMatched: boolean;
  conflictDetected: boolean;
  error: string | null;
}

export interface FirebaseSslStatus {
  projectId: string;
  defaultHostingHost: string;
  defaultHostingHttpsOk: boolean;
  defaultHostingStatusCode: number | null;
  defaultSslValid: boolean;
  defaultSslIssuer: string | null;
  defaultSslDaysRemaining: number | null;
  customDomainStatus: 'active' | 'mismatched_cert' | 'pending_dns' | 'error';
  customDomainIssuer: string | null;
  customDomainSanMatched: boolean;
  customDomainValidTo: string | null;
  customDomainDaysRemaining: number | null;
  customDomainProtocol: string | null;
  wwwSanMatched: boolean;
  statusNote: string;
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
  wwwCnameRecords: string[];
  mxRecords: Array<{ exchange: string; priority: number }>;
  txtRecords: string[];
  nsRecords: string[];
  spfConfigured: boolean;
  dmarcConfigured: boolean;
  firebaseTxtVerified: boolean;
  targetIpMatched: boolean;
  wwwRecordMatched: boolean;
  propagationProgressPct: number;
  propagationChecks: DnsPropagationResolverCheck[];
  conflictingRecords: string[];
  sslValid: boolean;
  sslIssuer: string | null;
  sslSubject: string | null;
  sslValidFrom: string | null;
  sslValidTo: string | null;
  sslDaysRemaining: number | null;
  sslProtocol: string | null;
  sslError: string | null;
  wwwSslValid: boolean;
  wwwSslIssuer: string | null;
  wwwSslSubject: string | null;
  wwwSslValidTo: string | null;
  wwwSslDaysRemaining: number | null;
  wwwSslProtocol: string | null;
  wwwSslError: string | null;
  rootHttps: HostHttpsSslStatus;
  wwwHttps: HostHttpsSslStatus;
  firebaseSsl: FirebaseSslStatus;
  httpsSynchronized: boolean;
  verificationMethod: 'namecheap_dns_panel';
  verificationNote: string;
  verificationSummary: string;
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
  targetOriginIp: '199.36.158.100',
  firebaseTxtToken: '',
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

export function hydrateDomainVerificationReport(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const r = raw as Partial<DnsVerificationReport>;
  if (typeof r.domain === 'string' && typeof r.checkedAt === 'string') {
    lastVerificationReport = r as DnsVerificationReport;
  }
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
  if (typeof r.firebaseTxtToken === 'string') {
    domainConfig.firebaseTxtToken = stripControlChars(r.firebaseTxtToken, 180);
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
  const ip = domainConfig.targetOriginIp || '199.36.158.100';
  const records = [
    {
      type: 'A Record',
      host: '@',
      value: ip,
      ttl: 'Automatic',
      purpose: `Root apex routing (Firebase Hosting / Origin) for https://${d}`,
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
  if (domainConfig.firebaseTxtToken) {
    records.splice(2, 0, {
      type: 'TXT Record',
      host: '@',
      value: domainConfig.firebaseTxtToken,
      ttl: 'Automatic',
      purpose: `Firebase Hosting custom domain ownership verification for ${d}`,
    });
  }
  return records;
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
  sslAuthorized: boolean;
  sslSanMatched: boolean;
  sslSubjectAltNames: string[];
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
      sslAuthorized: false,
      sslSanMatched: false,
      sslSubjectAltNames: [],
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
              sslAuthorized: false,
              sslSanMatched: false,
              sslSubjectAltNames: [],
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
          const sanRaw = String((cert as any).subjectaltname || '');
          const sanList = sanRaw
            .split(',')
            .map((entry) => entry.trim().replace(/^DNS:/i, '').toLowerCase())
            .filter(Boolean);
          const lowerHost = hostname.toLowerCase();
          const sslSanMatched = sanList.some((san) => {
            if (san === lowerHost) return true;
            if (san.startsWith('*.')) {
              const base = san.slice(2);
              return lowerHost.endsWith(`.${base}`) && lowerHost.split('.').length === base.split('.').length + 1;
            }
            return false;
          }) || String((cert.subject as any)?.CN || '').toLowerCase() === lowerHost;

          const expiresMs = Date.parse(cert.valid_to);
          const daysRemaining = Number.isFinite(expiresMs)
            ? Math.floor((expiresMs - Date.now()) / (1000 * 60 * 60 * 24))
            : null;
          resolve({
            sslValid: Boolean(authorized || (sslSanMatched && daysRemaining !== null && daysRemaining > 0)),
            sslAuthorized: Boolean(authorized),
            sslSanMatched,
            sslSubjectAltNames: sanList.slice(0, 12),
            sslIssuer:
              (cert.issuer as any)?.O || (cert.issuer as any)?.CN || 'Google Trust Services / Let’s Encrypt',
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
            sslAuthorized: false,
            sslSanMatched: false,
            sslSubjectAltNames: [],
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
        sslAuthorized: false,
        sslSanMatched: false,
        sslSubjectAltNames: [],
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
        sslAuthorized: false,
        sslSanMatched: false,
        sslSubjectAltNames: [],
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

async function probeHttpsUrl(hostname: string): Promise<
  HostHttpsSslStatus & { sslAuthorized: boolean; sslSanMatched: boolean }
> {
  if (!isValidPublicHostname(hostname)) {
    return {
      host: hostname,
      httpsUrl: '',
      reachable: false,
      httpsReachable: false,
      httpsStatusCode: null,
      statusCode: null,
      httpsRedirectTarget: null,
      httpsError: 'Invalid public hostname.',
      error: 'Invalid public hostname.',
      sslValid: false,
      sslAuthorized: false,
      sslSanMatched: false,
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
    reachable: httpRes.ok,
    httpsReachable: httpRes.ok,
    httpsStatusCode: httpRes.statusCode,
    statusCode: httpRes.statusCode,
    httpsRedirectTarget: httpRes.redirectTarget,
    httpsError: httpRes.error,
    error: httpRes.error,
    sslValid: tlsInfo.sslValid,
    sslAuthorized: tlsInfo.sslAuthorized,
    sslSanMatched: tlsInfo.sslSanMatched,
    sslIssuer: tlsInfo.sslIssuer,
    sslSubject: tlsInfo.sslSubject,
    sslValidFrom: tlsInfo.sslValidFrom,
    sslValidTo: tlsInfo.sslValidTo,
    sslDaysRemaining: tlsInfo.sslDaysRemaining,
    sslProtocol: tlsInfo.sslProtocol,
    sslError: tlsInfo.sslError,
  };
}

function withDnsTimeout<T>(promise: Promise<T>, fallback: T, ms = 3000): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

async function queryPropagationResolver(params: {
  resolverName: string;
  resolverIp: string;
  targetDomain: string;
  wwwDomain: string;
  targetIp: string;
}): Promise<DnsPropagationResolverCheck> {
  const { resolverName, resolverIp, targetDomain, wwwDomain, targetIp } = params;
  const r = new dns.promises.Resolver();
  if (resolverIp !== 'system') {
    r.setServers([resolverIp]);
  }
  try {
    const [aRecords, wwwCnameRecords, wwwARecords] = await Promise.all([
      withDnsTimeout(r.resolve4(targetDomain), [] as string[], 3200),
      withDnsTimeout(r.resolveCname(wwwDomain), [] as string[], 3200),
      withDnsTimeout(r.resolve4(wwwDomain), [] as string[], 3200),
    ]);
    const aMatched = Boolean(targetIp && aRecords.includes(targetIp));
    const expectedCnameTarget = targetDomain.toLowerCase();
    const wwwCnameMatched = wwwCnameRecords.some((c) => {
      const clean = c.toLowerCase().replace(/\.$/, '');
      return clean === expectedCnameTarget || clean.endsWith('.web.app') || clean.endsWith('.firebaseapp.com');
    });
    const wwwIpMatched = Boolean(targetIp && wwwARecords.includes(targetIp));
    const wwwMatched = wwwCnameMatched || wwwIpMatched;
    const conflictDetected =
      aRecords.some((ip) => ip === '192.64.119.0' || ip.startsWith('162.255.119.')) ||
      wwwARecords.some((ip) => ip === '192.64.119.0' || ip.startsWith('162.255.119.')) ||
      wwwCnameRecords.some((c) => c.toLowerCase().includes('parkingpage.namecheap.com'));
    return {
      resolverName,
      resolverIp,
      aRecords,
      wwwCnameRecords,
      wwwARecords,
      aMatched,
      wwwMatched,
      conflictDetected,
      error: null,
    };
  } catch (err: unknown) {
    return {
      resolverName,
      resolverIp,
      aRecords: [],
      wwwCnameRecords: [],
      wwwARecords: [],
      aMatched: false,
      wwwMatched: false,
      conflictDetected: false,
      error: err instanceof Error ? err.message : 'Resolver lookup failed',
    };
  }
}

export async function verifyDomainDnsAndSsl(
  overrideDomain?: string,
  firebaseProjectId = 'optimal-bongo-ncf5x'
): Promise<DnsVerificationReport> {
  const rawInput =
    overrideDomain && isValidPublicHostname(overrideDomain)
      ? overrideDomain.trim().toLowerCase()
      : domainConfig.primaryDomain;
  const targetDomain = rawInput.replace(/^www\./, '');
  const wwwDomain = `www.${targetDomain}`;
  const cleanProjectId = /^[a-z][a-z0-9-]{3,62}$/.test(firebaseProjectId)
    ? firebaseProjectId
    : 'optimal-bongo-ncf5x';
  const defaultHostingHost = `${cleanProjectId}.web.app`;
  const targetIp = String(domainConfig.targetOriginIp || '').trim();

  const resolver = dns.promises;
  const [
    aRes,
    wwwARes,
    aaaaRes,
    cnameRes,
    mxRes,
    txtRes,
    nsRes,
    rootHttps,
    wwwHttps,
    firebaseHostProbe,
    sysProp,
    cfProp,
    ggProp,
  ] = await Promise.all([
    resolver.resolve4(targetDomain).catch(() => [] as string[]),
    resolver.resolve4(wwwDomain).catch(() => [] as string[]),
    resolver.resolve6(targetDomain).catch(() => [] as string[]),
    resolver.resolveCname(wwwDomain).catch(() => [] as string[]),
    resolver.resolveMx(targetDomain).catch(() => []),
    resolver.resolveTxt(targetDomain).catch(() => [] as string[][]),
    resolver.resolveNs(targetDomain).catch(() => [] as string[]),
    probeHttpsUrl(targetDomain),
    probeHttpsUrl(wwwDomain),
    probeHttpsUrl(defaultHostingHost),
    queryPropagationResolver({
      resolverName: 'System DNS',
      resolverIp: 'system',
      targetDomain,
      wwwDomain,
      targetIp,
    }),
    queryPropagationResolver({
      resolverName: 'Cloudflare',
      resolverIp: '1.1.1.1',
      targetDomain,
      wwwDomain,
      targetIp,
    }),
    queryPropagationResolver({
      resolverName: 'Google Public DNS',
      resolverIp: '8.8.8.8',
      targetDomain,
      wwwDomain,
      targetIp,
    }),
  ]);

  const flatTxt = txtRes.map((chunks) => chunks.join('')).filter(Boolean);
  const dmarcTxt = await resolver
    .resolveTxt(`_dmarc.${targetDomain}`)
    .catch(() => [] as string[][]);
  const flatDmarc = dmarcTxt.map((c) => c.join('')).join(' ');

  const spfConfigured = flatTxt.some((t) => t.toLowerCase().includes('v=spf1'));
  const dmarcConfigured = flatDmarc.toLowerCase().includes('v=dmarc1');

  const expectedTxt = String(domainConfig.firebaseTxtToken || '').trim().toLowerCase();
  const firebaseTxtVerified = expectedTxt
    ? flatTxt.some((t) => t.toLowerCase().includes(expectedTxt))
    : flatTxt.some((t) => t.toLowerCase().includes('firebase=') || t.toLowerCase().includes('google-site-verification='));

  const targetIpMatched = Boolean(targetIp && aRes.includes(targetIp));
  const wwwRecordMatched = Boolean(
    cnameRes.some((c) => {
      const clean = c.toLowerCase().replace(/\.$/, '');
      return clean === targetDomain || clean.endsWith('.web.app') || clean.endsWith('.firebaseapp.com');
    }) || (targetIp && wwwARes.includes(targetIp))
  );

  const propagationChecks = [sysProp, cfProp, ggProp];
  const propScoreParts = propagationChecks.reduce(
    (acc, check) => acc + (check.aMatched ? 1 : 0) + (check.wwwMatched ? 1 : 0),
    0
  );
  const propagationProgressPct = Math.round((propScoreParts / (propagationChecks.length * 2)) * 100);

  const conflictingRecords: string[] = [];
  for (const ip of aRes) {
    if (ip === '192.64.119.0' || ip.startsWith('162.255.119.')) {
      conflictingRecords.push(`Default Namecheap Parking Page A record detected on @ (${ip}). Delete it in Advanced DNS.`);
    } else if (targetIp && ip !== targetIp) {
      conflictingRecords.push(`A record @ resolves to ${ip} instead of configured target ${targetIp}.`);
    }
  }
  for (const ip of wwwARes) {
    if (ip === '192.64.119.0' || ip.startsWith('162.255.119.')) {
      conflictingRecords.push(`Default Namecheap Parking Page / Redirect detected on www (${ip}).`);
    }
  }
  if (cnameRes.some((c) => c.toLowerCase().includes('parkingpage.namecheap.com'))) {
    conflictingRecords.push('www CNAME points to Namecheap parkingpage.namecheap.com. Remove conflicting default redirect.');
  }

  let customDomainStatus: FirebaseSslStatus['customDomainStatus'] = 'pending_dns';
  let firebaseStatusNote = `Firebase Hosting default endpoint (${defaultHostingHost}) SSL is ${firebaseHostProbe.sslValid ? 'active' : 'pending'}. `;
  if (rootHttps.sslValid && rootHttps.sslSanMatched) {
    customDomainStatus = 'active';
    firebaseStatusNote += `Custom domain certificate for ${targetDomain} is active (${rootHttps.sslIssuer || 'TLS'}, ${rootHttps.sslDaysRemaining ?? '?'} days remaining).`;
  } else if (rootHttps.sslIssuer && !rootHttps.sslSanMatched) {
    customDomainStatus = 'mismatched_cert';
    firebaseStatusNote += `Port 443 responded with ${rootHttps.sslIssuer} certificate (${rootHttps.sslSubject || 'unknown CN'}), which does not yet list ${targetDomain} in SANs — confirm A record points to ${targetIp || '199.36.158.100'} and wait for Firebase SSL provisioning.`;
  } else if (!targetIpMatched) {
    customDomainStatus = 'pending_dns';
    firebaseStatusNote += `Waiting for Namecheap A (@ -> ${targetIp || '199.36.158.100'}) and CNAME (www -> ${targetDomain}.) propagation before Firebase issues the custom domain TLS certificate.`;
  } else {
    customDomainStatus = 'error';
    firebaseStatusNote += rootHttps.sslError || 'Firebase custom domain TLS provisioning is still in progress (typically 15-60 mins after DNS points to Firebase).';
  }

  const firebaseSsl: FirebaseSslStatus = {
    projectId: cleanProjectId,
    defaultHostingHost,
    defaultHostingHttpsOk: firebaseHostProbe.httpsReachable,
    defaultHostingStatusCode: firebaseHostProbe.statusCode,
    defaultSslValid: firebaseHostProbe.sslValid,
    defaultSslIssuer: firebaseHostProbe.sslIssuer,
    defaultSslDaysRemaining: firebaseHostProbe.sslDaysRemaining,
    customDomainStatus,
    customDomainIssuer: rootHttps.sslIssuer,
    customDomainSanMatched: rootHttps.sslSanMatched,
    customDomainValidTo: rootHttps.sslValidTo,
    customDomainDaysRemaining: rootHttps.sslDaysRemaining,
    customDomainProtocol: rootHttps.sslProtocol,
    wwwSanMatched: wwwHttps.sslSanMatched,
    statusNote: firebaseStatusNote,
  };

  const dnsResolved = aRes.length > 0 || aaaaRes.length > 0 || nsRes.length > 0;
  const wwwDnsResolved = cnameRes.length > 0 || wwwARes.length > 0;
  const httpsSynchronized = Boolean(
    rootHttps.sslValid &&
      wwwHttps.sslValid &&
      (rootHttps.httpsReachable || wwwHttps.httpsReachable)
  );

  const verificationNote = httpsSynchronized
    ? `DNS & HTTPS SSL synchronized for https://${targetDomain} and https://${wwwDomain}.`
    : conflictingRecords.length > 0
    ? `Detected ${conflictingRecords.length} conflicting Namecheap record(s). Remove default Parking Page / Redirect records in Namecheap Advanced DNS.`
    : `Namecheap propagation ${propagationProgressPct}% across System / Cloudflare (1.1.1.1) / Google (8.8.8.8). Update A/CNAME/TXT/MX records in Namecheap -> Advanced DNS if any check is pending.`;

  const report: DnsVerificationReport = {
    domain: targetDomain,
    wwwDomain,
    checkedAt: new Date().toISOString(),
    dnsResolved,
    wwwDnsResolved,
    aRecords: aRes,
    wwwARecords: wwwARes,
    aaaaRecords: aaaaRes,
    cnameRecords: cnameRes,
    wwwCnameRecords: cnameRes,
    mxRecords: mxRes.map((m) => ({ exchange: m.exchange, priority: m.priority })),
    txtRecords: flatTxt,
    nsRecords: nsRes,
    spfConfigured,
    dmarcConfigured,
    firebaseTxtVerified,
    targetIpMatched,
    wwwRecordMatched,
    propagationProgressPct,
    propagationChecks,
    conflictingRecords,
    sslValid: rootHttps.sslValid,
    sslIssuer: rootHttps.sslIssuer,
    sslSubject: rootHttps.sslSubject,
    sslValidFrom: rootHttps.sslValidFrom,
    sslValidTo: rootHttps.sslValidTo,
    sslDaysRemaining: rootHttps.sslDaysRemaining,
    sslProtocol: rootHttps.sslProtocol,
    sslError: rootHttps.sslError,
    wwwSslValid: wwwHttps.sslValid,
    wwwSslIssuer: wwwHttps.sslIssuer,
    wwwSslSubject: wwwHttps.sslSubject,
    wwwSslValidTo: wwwHttps.sslValidTo,
    wwwSslDaysRemaining: wwwHttps.sslDaysRemaining,
    wwwSslProtocol: wwwHttps.sslProtocol,
    wwwSslError: wwwHttps.sslError,
    rootHttps,
    wwwHttps,
    firebaseSsl,
    httpsSynchronized,
    verificationMethod: 'namecheap_dns_panel',
    verificationNote,
    verificationSummary: verificationNote,
  };

  lastVerificationReport = report;
  return report;
}

export function getDomainStatusSnapshot() {
  return {
    config: getDomainSyncConfig(),
    recommendedRecords: getNamecheapRecommendedRecords(),
    namecheapGuide: getNamecheapDashboardGuide(),
    lastReport: lastVerificationReport,
  };
}
