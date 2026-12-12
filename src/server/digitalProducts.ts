import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import type { GoogleGenAI } from '@google/genai';
import type { DigitalProduct, DigitalProductCategory } from '../types/index.ts';
import {
  DIGITAL_PRODUCT_CATEGORIES,
  INITIAL_DIGITAL_PRODUCTS,
} from '../data/digitalProducts.ts';
import {
  generateContentWithQuotaGuard,
  getFriendlyGeminiQuotaMessage,
  isGeminiTextQuotaHealthy,
  isModelOnCooldown,
  isQuotaOrRateLimitError,
  markModelCooldown,
} from './geminiHelper.ts';
import { escapeHtml, stripControlChars } from './security.ts';

export const DIGITAL_COVERS_PUBLIC_DIR = path.resolve(
  process.cwd(),
  'public',
  'digital-products'
);

export const PRIVATE_DIGITAL_FILES_DIR = path.resolve(
  process.cwd(),
  'private_digital_files'
);

const SVG_VERSION_STAMP = '<!-- apex-svg-v3 -->';

const ALLOWED_DIGITAL_UPLOAD_EXTS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.zip',
  '.xlsx',
  '.xls',
  '.csv',
  '.svg',
  '.dxf',
  '.eps',
  '.exe',
  '.dmg',
  '.apk',
  '.json',
  '.dbc',
  '.txt',
  '.md',
]);

export function ensureDigitalProductDirs(): void {
  if (!fs.existsSync(DIGITAL_COVERS_PUBLIC_DIR)) {
    fs.mkdirSync(DIGITAL_COVERS_PUBLIC_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRIVATE_DIGITAL_FILES_DIR)) {
    fs.mkdirSync(PRIVATE_DIGITAL_FILES_DIR, { recursive: true });
  }
}

interface PaletteSpec {
  accent: string;
  accentSoft: string;
  secondary: string;
  badge: string;
  grid: string;
}

const PRODUCT_ACCENT_VARIANTS: Record<string, { accent: string; secondary: string; motifLabel: string }> = {
  'dp-01': { accent: '#E82127', secondary: '#F97316', motifLabel: '800V PYRO-FUSE LOOP' },
  'dp-02': { accent: '#EF4444', secondary: '#38BDF8', motifLabel: 'HW4 TRI-CAM FOV' },
  'dp-03': { accent: '#F43F5E', secondary: '#FBBF24', motifLabel: 'TORQUE SPEC MATRIX' },
  'dp-04': { accent: '#FB7185', secondary: '#22D3EE', motifLabel: '48V ETHERLOOP BUS' },
  'dp-05': { accent: '#DC2626', secondary: '#34D399', motifLabel: 'NEC 625 V4 RISER' },
  'dp-06': { accent: '#06B6D4', secondary: '#3B82F6', motifLabel: 'CAN-FD BITSTREAM' },
  'dp-07': { accent: '#0EA5E9', secondary: '#10B981', motifLabel: '96-BRICK MV MATRIX' },
  'dp-08': { accent: '#14B8A6', secondary: '#F59E0B', motifLabel: 'UDS DTC TREE' },
  'dp-09': { accent: '#22D3EE', secondary: '#A855F7', motifLabel: 'DYNO TORQUE PLOT' },
  'dp-10': { accent: '#0284C7', secondary: '#FB7185', motifLabel: 'OCTOVALVE LOOP' },
  'dp-11': { accent: '#3B82F6', secondary: '#34D399', motifLabel: 'SOH CAPACITY CURVE' },
  'dp-12': { accent: '#6366F1', secondary: '#F43F5E', motifLabel: '4-CAM SENTRY HUD' },
  'dp-13': { accent: '#2563EB', secondary: '#14B8A6', motifLabel: 'MTLS DOCKER STACK' },
  'dp-14': { accent: '#4F46E5', secondary: '#F59E0B', motifLabel: 'TRACK MODE V2 HUD' },
  'dp-15': { accent: '#60A5FA', secondary: '#22C55E', motifLabel: '140-PT PDI AUDIT' },
  'dp-16': { accent: '#A855F7', secondary: '#22D3EE', motifLabel: 'CYBERTRUCK DXF NEST' },
  'dp-17': { accent: '#9333EA', secondary: '#FB7185', motifLabel: 'JUNIPER FASCIA CAD' },
  'dp-18': { accent: '#C084FC', secondary: '#38BDF8', motifLabel: 'HIGHLAND TRIM SVG' },
  'dp-19': { accent: '#8B5CF6', secondary: '#34D399', motifLabel: 'FALCON WING SEAL' },
  'dp-20': { accent: '#7E22CE', secondary: '#FBBF24', motifLabel: 'IR CURE QC MAP' },
  'dp-21': { accent: '#10B981', secondary: '#22D3EE', motifLabel: '5-YR FLEET IRR' },
  'dp-22': { accent: '#059669', secondary: '#F59E0B', motifLabel: 'PEAK DEMAND SHAVE' },
  'dp-23': { accent: '#34D399', secondary: '#60A5FA', motifLabel: 'NPV LEASE VS BUY' },
  'dp-24': { accent: '#14B8A6', secondary: '#A855F7', motifLabel: 'IRS 30C CAPEX' },
  'dp-25': { accent: '#22C55E', secondary: '#38BDF8', motifLabel: 'DAILY APY LADDER' },
  'dp-26': { accent: '#F59E0B', secondary: '#34D399', motifLabel: 'TSLA OPTIONS 8949' },
  'dp-27': { accent: '#D97706', secondary: '#22D3EE', motifLabel: 'ON-CHAIN RECON' },
  'dp-28': { accent: '#FBBF24', secondary: '#FB7185', motifLabel: 'SEC 179 GVWR SHIELD' },
  'dp-29': { accent: '#EA580C', secondary: '#60A5FA', motifLabel: 'SYNDICATE WATERFALL' },
  'dp-30': { accent: '#EAB308', secondary: '#10B981', motifLabel: 'PRE-OWNED VIN AUDIT' },
};

function getCategoryPalette(category: string, id = ''): PaletteSpec {
  const v = PRODUCT_ACCENT_VARIANTS[id];
  switch (category) {
    case 'PDF Guides & Manuals':
      return {
        accent: v?.accent || '#E82127',
        accentSoft: '#FB7185',
        secondary: v?.secondary || '#F97316',
        badge: v?.motifLabel || 'ENGINEERING MANUAL',
        grid: '#27272A',
      };
    case 'Diagnostics & CAN Tools':
      return {
        accent: v?.accent || '#06B6D4',
        accentSoft: '#22D3EE',
        secondary: v?.secondary || '#3B82F6',
        badge: v?.motifLabel || 'TELEMETRY & CAN',
        grid: '#164E63',
      };
    case 'Software & Firmware Utilities':
      return {
        accent: v?.accent || '#3B82F6',
        accentSoft: '#60A5FA',
        secondary: v?.secondary || '#10B981',
        badge: v?.motifLabel || 'UTILITY SUITE',
        grid: '#1E3A8A',
      };
    case 'PPF & Wrap Templates':
      return {
        accent: v?.accent || '#A855F7',
        accentSoft: '#C084FC',
        secondary: v?.secondary || '#22D3EE',
        badge: v?.motifLabel || 'PLOTTER VECTOR CAD',
        grid: '#3B0764',
      };
    case 'Fleet & Staking Calculators':
      return {
        accent: v?.accent || '#10B981',
        accentSoft: '#34D399',
        secondary: v?.secondary || '#38BDF8',
        badge: v?.motifLabel || 'YIELD & FLEET MODEL',
        grid: '#064E3B',
      };
    case 'EV Innovation Art (PDF)':
      return {
        accent: v?.accent || '#06B6D4',
        accentSoft: '#22D3EE',
        secondary: v?.secondary || '#A855F7',
        badge: v?.motifLabel || '8K EV ART COMPENDIUM',
        grid: '#164E63',
      };
    case 'EV NFT Art Editions':
      return {
        accent: v?.accent || '#EC4899',
        accentSoft: '#F472B6',
        secondary: v?.secondary || '#8B5CF6',
        badge: v?.motifLabel || '1/1 NFT ARCHIVE',
        grid: '#4C1D95',
      };
    case 'Success & Finance eBooks':
      return {
        accent: v?.accent || '#EAB308',
        accentSoft: '#FDE047',
        secondary: v?.secondary || '#10B981',
        badge: v?.motifLabel || 'APEX PRESS EBOOK',
        grid: '#713F12',
      };
    case 'TSLA & Crypto Tax Kits':
    default:
      return {
        accent: v?.accent || '#F59E0B',
        accentSoft: '#FBBF24',
        secondary: v?.secondary || '#34D399',
        badge: v?.motifLabel || 'TAX & AUDIT KIT',
        grid: '#78350F',
      };
  }
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = stripControlChars(text, 300).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function buildDomainSvgArt(params: {
  id: string;
  category: string;
  variant: 'cover' | 'spec';
  pal: PaletteSpec;
  hash: string;
}): string {
  const { id, category, variant, pal, hash } = params;
  const numMatch = id.match(/dp-(\d+)/);
  const num = numMatch ? parseInt(numMatch[1], 10) : parseInt(hash.slice(0, 2), 16) % 30 + 1;
  const variantOffset = variant === 'spec' ? 1 : 0;

  // Box region: x=680..1120, y=166..456 (width 440, height 290)
  // Generates distinct bespoke engineering vector art tailored per product/domain
  if (category === 'PDF Guides & Manuals' || (num >= 1 && num <= 5)) {
    const mode = (num + variantOffset) % 5;
    if (mode === 1) {
      // HV Battery Modules & Contactor Schematic
      const modules = Array.from({ length: 6 }, (_, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const mx = 716 + col * 124;
        const my = 204 + row * 92;
        return `<g>
          <rect x="${mx}" y="${my}" width="106" height="68" rx="8" fill="#131620" stroke="${i === 0 ? pal.accent : '#3F3F46'}" stroke-width="2"/>
          <rect x="${mx + 10}" y="${my + 12}" width="86" height="10" rx="3" fill="${pal.accent}" opacity="0.7"/>
          <rect x="${mx + 10}" y="${my + 28}" width="64" height="8" rx="3" fill="${pal.secondary}" opacity="0.5"/>
          <text x="${mx + 10}" y="${my + 54}" fill="#A1A1AA" font-family="monospace" font-size="11">MOD-0${i + 1} · 133V</text>
        </g>`;
      }).join('');
      return `<g>
        ${modules}
        <path d="M 822 238 L 840 238 M 946 238 L 964 238 M 822 330 L 840 330 M 946 330 L 964 330" stroke="${pal.secondary}" stroke-width="3" stroke-dasharray="4 3"/>
        <circle cx="900" cy="408" r="18" fill="${pal.accent}" fill-opacity="0.22" stroke="${pal.accent}" stroke-width="2"/>
        <text x="928" y="413" fill="#E4E4E7" font-family="monospace" font-size="12" font-weight="700">PYRO-FUSE ISOLATION · 800V DC</text>
      </g>`;
    }
    if (mode === 2) {
      // Optical FOV Frustum Triangles (HW4 Camera Alignment)
      return `<g>
        <polygon points="720,380 885,205 940,380" fill="${pal.accent}" fill-opacity="0.16" stroke="${pal.accent}" stroke-width="2"/>
        <polygon points="815,380 945,205 1030,380" fill="${pal.secondary}" fill-opacity="0.14" stroke="${pal.secondary}" stroke-width="2"/>
        <circle cx="900" cy="205" r="12" fill="#0F172A" stroke="${pal.secondary}" stroke-width="3"/>
        <circle cx="900" cy="205" r="4" fill="${pal.accent}"/>
        <line x1="710" y1="380" x2="1090" y2="380" stroke="#3F3F46" stroke-width="2"/>
        <line x1="900" y1="205" x2="900" y2="410" stroke="#52525B" stroke-dasharray="6 4"/>
        <text x="720" y="416" fill="${pal.secondary}" font-family="monospace" font-size="12">FOV 120° WIDE</text>
        <text x="960" y="416" fill="${pal.accentSoft}" font-family="monospace" font-size="12">250M TELE LENS</text>
      </g>`;
    }
    if (mode === 3) {
      // Torque Spec Concentric Dial + Chassis Linkage
      return `<g>
        <circle cx="835" cy="300" r="82" fill="none" stroke="#27272A" stroke-width="14"/>
        <circle cx="835" cy="300" r="82" fill="none" stroke="${pal.accent}" stroke-width="14" stroke-dasharray="360 155" stroke-linecap="round"/>
        <circle cx="835" cy="300" r="56" fill="none" stroke="${pal.secondary}" stroke-width="4" stroke-dasharray="10 6"/>
        <text x="795" y="298" fill="#FFFFFF" font-family="monospace" font-size="22" font-weight="800">115 Nm</text>
        <text x="792" y="322" fill="#A1A1AA" font-family="monospace" font-size="11">SUBFRAME M14</text>
        <rect x="945" y="218" width="145" height="32" rx="6" fill="#18181B" stroke="#3F3F46"/>
        <text x="957" y="238" fill="#E4E4E7" font-family="monospace" font-size="11">CAMBER -0.45°</text>
        <rect x="945" y="264" width="145" height="32" rx="6" fill="#18181B" stroke="#3F3F46"/>
        <text x="957" y="284" fill="#34D399" font-family="monospace" font-size="11">HUB NUT 245 Nm</text>
        <rect x="945" y="310" width="145" height="32" rx="6" fill="#18181B" stroke="#3F3F46"/>
        <text x="957" y="330" fill="${pal.accentSoft}" font-family="monospace" font-size="11">BLEED 1.8 BAR</text>
      </g>`;
    }
    if (mode === 4) {
      // Etherloop Ring + 4-Wheel Steering Vector
      return `<g>
        <rect x="750" y="215" width="300" height="145" rx="28" fill="none" stroke="${pal.secondary}" stroke-width="3"/>
        <rect x="730" y="200" width="60" height="28" rx="6" fill="#18181B" stroke="${pal.accent}" stroke-width="2" transform="rotate(-12 760 214)"/>
        <rect x="1010" y="200" width="60" height="28" rx="6" fill="#18181B" stroke="${pal.accent}" stroke-width="2" transform="rotate(-12 1040 214)"/>
        <rect x="730" y="346" width="60" height="28" rx="6" fill="#18181B" stroke="${pal.secondary}" stroke-width="2" transform="rotate(10 760 360)"/>
        <rect x="1010" y="346" width="60" height="28" rx="6" fill="#18181B" stroke="${pal.secondary}" stroke-width="2" transform="rotate(10 1040 360)"/>
        <text x="812" y="286" fill="#FFFFFF" font-family="monospace" font-size="16" font-weight="800">48V ETHERLOOP</text>
        <text x="802" y="308" fill="${pal.secondary}" font-family="monospace" font-size="11">STEER-BY-WIRE · DUAL ECU</text>
      </g>`;
    }
    // NEC 625 V4 Riser Diagram
    return `<g>
      <rect x="735" y="206" width="84" height="175" rx="10" fill="#141820" stroke="${pal.accent}" stroke-width="2"/>
      <rect x="858" y="206" width="84" height="175" rx="10" fill="#141820" stroke="${pal.secondary}" stroke-width="2"/>
      <rect x="982" y="206" width="84" height="175" rx="10" fill="#141820" stroke="#3F3F46" stroke-width="2"/>
      <path d="M 777 381 L 777 412 L 1024 412 L 1024 381 M 900 381 L 900 412" stroke="${pal.secondary}" stroke-width="3" fill="none"/>
      <text x="748" y="242" fill="#FFFFFF" font-family="monospace" font-size="12" font-weight="700">V4-A</text>
      <text x="871" y="242" fill="#FFFFFF" font-family="monospace" font-size="12" font-weight="700">V4-B</text>
      <text x="995" y="242" fill="#FFFFFF" font-family="monospace" font-size="12" font-weight="700">GRID</text>
      <text x="745" y="352" fill="${pal.secondary}" font-family="monospace" font-size="11">350kW</text>
      <text x="868" y="352" fill="${pal.secondary}" font-family="monospace" font-size="11">800V</text>
      <text x="992" y="352" fill="#FBBF24" font-family="monospace" font-size="11">625-A</text>
    </g>`;
  }

  if (category === 'Diagnostics & CAN Tools' || (num >= 6 && num <= 10)) {
    const mode = (num + variantOffset) % 4;
    if (mode === 0) {
      // Multi-Channel CAN Waveform Oscilloscope
      return `<g>
        <path d="M 716 250 L 750 250 L 760 205 L 795 205 L 805 250 L 845 250 L 855 205 L 910 205 L 920 250 L 965 250 L 975 205 L 1025 205 L 1035 250 L 1086 250" fill="none" stroke="${pal.accent}" stroke-width="3"/>
        <path d="M 716 320 Q 765 270 815 320 T 915 320 T 1015 320 T 1086 320" fill="none" stroke="${pal.secondary}" stroke-width="2.5"/>
        <path d="M 716 368 L 765 368 L 772 342 L 798 342 L 805 368 L 880 368 L 888 342 L 945 342 L 952 368 L 1086 368" fill="none" stroke="#34D399" stroke-width="2"/>
        <text x="718" y="408" fill="#A1A1AA" font-family="monospace" font-size="12">ID: 0x132 [BMS_HV] · 500 KBPS CAN-FD</text>
      </g>`;
    }
    if (mode === 1) {
      // 96-Brick Heatmap Cell Matrix
      const cells = Array.from({ length: 24 }, (_, idx) => {
        const cx = 718 + (idx % 6) * 62;
        const cy = 204 + Math.floor(idx / 6) * 44;
        const seed = parseInt(hash[(idx % 8)], 16) || 5;
        const color = seed > 11 ? '#F59E0B' : seed > 4 ? '#10B981' : pal.accent;
        return `<rect x="${cx}" y="${cy}" width="54" height="34" rx="5" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.5"/>
        <text x="${cx + 7}" y="${cy + 21}" fill="#E4E4E7" font-family="monospace" font-size="10">3.${80 + (seed % 9)}V</text>`;
      }).join('');
      return `<g>${cells}<text x="718" y="410" fill="#34D399" font-family="monospace" font-size="12">MAX DELTA: 2.4 mV · PASS</text></g>`;
    }
    if (mode === 2) {
      // UDS Fault Code Triage Nodes
      const alerts = ['BMS_a079', 'DI_a138', 'VCF_a192', 'PCS_a024'];
      return `<g>
        ${alerts.map((code, i) => `
          <rect x="720" y="${200 + i * 48}" width="175" height="36" rx="8" fill="#18181B" stroke="${i === 0 ? pal.accent : '#3F3F46'}"/>
          <text x="735" y="${223 + i * 48}" fill="#FFFFFF" font-family="monospace" font-size="13" font-weight="700">${code}</text>
          <line x1="895" y1="${218 + i * 48}" x2="945" y2="${218 + i * 48}" stroke="${pal.secondary}" stroke-width="2"/>
          <rect x="945" y="${200 + i * 48}" width="140" height="36" rx="8" fill="#0F172A" stroke="${pal.secondary}"/>
          <text x="957" y="${223 + i * 48}" fill="${pal.secondary}" font-family="monospace" font-size="11">${i === 0 ? 'ISOLATION OHM' : i === 1 ? 'STATOR TEMP' : i === 2 ? 'LOUVER ACT' : 'PCS PHASE'}</text>
        `).join('')}
      </g>`;
    }
    // Octovalve Thermal Cooling Loop
    return `<g>
      <circle cx="900" cy="296" r="54" fill="#111827" stroke="${pal.accent}" stroke-width="3"/>
      <circle cx="900" cy="296" r="22" fill="${pal.secondary}" fill-opacity="0.3" stroke="${pal.secondary}" stroke-width="2"/>
      <path d="M 730 232 L 856 266 M 730 360 L 856 326 M 1070 232 L 944 266 M 1070 360 L 944 326" stroke="${pal.secondary}" stroke-width="4" stroke-linecap="round"/>
      <text x="725" y="220" fill="#E4E4E7" font-family="monospace" font-size="11">CHILLER 14°C</text>
      <text x="995" y="220" fill="#E4E4E7" font-family="monospace" font-size="11">PACK 36°C</text>
      <text x="725" y="388" fill="${pal.accentSoft}" font-family="monospace" font-size="11">RADIATOR LOOP</text>
      <text x="985" y="388" fill="#34D399" font-family="monospace" font-size="11">COP 3.8x</text>
    </g>`;
  }

  if (category === 'Software & Firmware Utilities' || (num >= 11 && num <= 15)) {
    const mode = (num + variantOffset) % 4;
    if (mode === 1) {
      // SoH Degradation Retention Curve
      return `<g>
        <line x1="726" y1="204" x2="726" y2="376" stroke="#3F3F46" stroke-width="2"/>
        <line x1="726" y1="376" x2="1084" y2="376" stroke="#3F3F46" stroke-width="2"/>
        <path d="M 726 220 C 785 250, 880 268, 1084 282" fill="none" stroke="${pal.accent}" stroke-width="4"/>
        <path d="M 726 220 C 795 268, 900 302, 1084 326" fill="none" stroke="${pal.secondary}" stroke-width="2.5" stroke-dasharray="6 4"/>
        <circle cx="940" cy="272" r="7" fill="${pal.accent}"/>
        <text x="892" y="256" fill="#FFFFFF" font-family="monospace" font-size="13" font-weight="700">94.8% SoH</text>
        <text x="736" y="408" fill="#A1A1AA" font-family="monospace" font-size="11">0 MI · FLEET BENCHMARK CURVE · 200K MI</text>
      </g>`;
    }
    if (mode === 2) {
      // 4-Camera Sentry Quadrant Grid
      const cams = ['FRONT MAIN', 'REAR VIEW', 'LEFT REPEATER', 'RIGHT REPEATER'];
      return `<g>
        ${cams.map((label, i) => {
          const x = 720 + (i % 2) * 188;
          const y = 200 + Math.floor(i / 2) * 96;
          return `<rect x="${x}" y="${y}" width="176" height="84" rx="8" fill="#0F172A" stroke="${i === 0 ? pal.accent : '#334155'}" stroke-width="2"/>
          <circle cx="${x + 20}" cy="${y + 20}" r="5" fill="${pal.accent}"/>
          <text x="${x + 32}" y="${y + 24}" fill="#E4E4E7" font-family="monospace" font-size="10">${label}</text>
          <rect x="${x + 54}" y="${y + 38}" width="64" height="32" rx="4" fill="none" stroke="${pal.secondary}" stroke-dasharray="4 3"/>`;
        }).join('')}
      </g>`;
    }
    if (mode === 3) {
      // Docker -> MQTT -> Grafana Telemetry Pipeline
      return `<g>
        <rect x="720" y="246" width="98" height="72" rx="10" fill="#18181B" stroke="${pal.accent}" stroke-width="2"/>
        <text x="736" y="286" fill="#FFFFFF" font-family="monospace" font-size="12" font-weight="700">mTLS CAR</text>
        <path d="M 818 282 L 852 282" stroke="${pal.secondary}" stroke-width="3"/>
        <rect x="852" y="246" width="98" height="72" rx="10" fill="#18181B" stroke="${pal.secondary}" stroke-width="2"/>
        <text x="866" y="286" fill="${pal.secondary}" font-family="monospace" font-size="12" font-weight="700">MQTT BUS</text>
        <path d="M 950 282 L 984 282" stroke="${pal.secondary}" stroke-width="3"/>
        <rect x="984" y="246" width="102" height="72" rx="10" fill="#18181B" stroke="#34D399" stroke-width="2"/>
        <text x="998" y="286" fill="#34D399" font-family="monospace" font-size="12" font-weight="700">GRAFANA</text>
        <text x="722" y="376" fill="#A1A1AA" font-family="monospace" font-size="12">DOCKER COMPOSE · TIMESCALEDB LIVE</text>
      </g>`;
    }
    // Track HUD / PDI Concentric Vector Gauge
    return `<g>
      <circle cx="825" cy="296" r="76" fill="#0B101D" stroke="${pal.accent}" stroke-width="3"/>
      <circle cx="825" cy="296" r="48" fill="none" stroke="#334155" stroke-dasharray="5 5"/>
      <line x1="749" y1="296" x2="901" y2="296" stroke="#27272A"/>
      <line x1="825" y1="220" x2="825" y2="372" stroke="#27272A"/>
      <circle cx="852" cy="264" r="10" fill="${pal.secondary}"/>
      <text x="928" y="254" fill="#FFFFFF" font-family="monospace" font-size="22" font-weight="800">1.38 G</text>
      <text x="928" y="284" fill="${pal.secondary}" font-family="monospace" font-size="13">DELTA -0.42s</text>
      <text x="928" y="314" fill="#34D399" font-family="monospace" font-size="13">760 kW PEAK</text>
      <text x="928" y="344" fill="#A1A1AA" font-family="monospace" font-size="11">4K 60FPS OVERLAY</text>
    </g>`;
  }

  if (category === 'PPF & Wrap Templates' || (num >= 16 && num <= 20)) {
    const mode = (num + variantOffset) % 3;
    if (mode === 1) {
      // Cybertruck Exoskeleton Nested Cutline Polygons
      return `<g>
        <polygon points="722,340 835,215 992,215 1085,302 1085,360 722,360" fill="${pal.accent}" fill-opacity="0.14" stroke="${pal.accent}" stroke-width="2.5"/>
        <line x1="835" y1="215" x2="862" y2="360" stroke="${pal.secondary}" stroke-width="1.5" stroke-dasharray="5 3"/>
        <line x1="948" y1="215" x2="965" y2="360" stroke="${pal.secondary}" stroke-width="1.5" stroke-dasharray="5 3"/>
        <rect x="735" y="376" width="160" height="24" rx="5" fill="none" stroke="#3F3F46" stroke-dasharray="3 2"/>
        <text x="745" y="392" fill="${pal.secondary}" font-family="monospace" font-size="11">+8MM WRAPPED EDGE</text>
        <text x="915" y="392" fill="#E4E4E7" font-family="monospace" font-size="11">60" ROLL NESTED</text>
      </g>`;
    }
    if (mode === 2) {
      // Sedan/SUV Multi-Panel Wireframe Cut Mesh
      return `<g>
        <path d="M 730 330 Q 780 230 905 225 Q 1020 225 1078 308 L 1078 352 L 730 352 Z" fill="${pal.accent}" fill-opacity="0.14" stroke="${pal.accent}" stroke-width="2.5"/>
        <path d="M 800 296 Q 890 250 995 296" fill="none" stroke="${pal.secondary}" stroke-width="2"/>
        <circle cx="798" cy="352" r="24" fill="#09090B" stroke="${pal.secondary}" stroke-width="2"/>
        <circle cx="1012" cy="352" r="24" fill="#09090B" stroke="${pal.secondary}" stroke-width="2"/>
        <text x="728" y="408" fill="#E4E4E7" font-family="monospace" font-size="11">DXF · SVG · GRAPHTEC / ROLAND READY</text>
      </g>`;
    }
    // Detailing Bay Paint Depth Inspection Zones
    return `<g>
      <rect x="740" y="210" width="320" height="165" rx="18" fill="#13111C" stroke="${pal.accent}" stroke-width="2"/>
      <text x="765" y="246" fill="${pal.secondary}" font-family="monospace" font-size="12">PAINT MICRON &amp; CURE QC MAP</text>
      <text x="765" y="286" fill="#FFFFFF" font-family="monospace" font-size="15">HOOD: 124 µm · FR-L: 118 µm</text>
      <text x="765" y="316" fill="#34D399" font-family="monospace" font-size="15">IR CURE: 60°C · 15 MINS PASS</text>
      <text x="765" y="346" fill="#A1A1AA" font-family="monospace" font-size="12">EDITABLE DOCX + WARRANTY PDF</text>
    </g>`;
  }

  // Fleet & Staking Calculators + TSLA & Crypto Tax Kits (dp-21 .. dp-30)
  const mode = (num + variantOffset) % 4;
  if (mode === 1) {
    // 5-Year Escalating Revenue Waterfall Bars
    const heights = [48, 74, 102, 134, 168];
    return `<g>
      <line x1="726" y1="382" x2="1084" y2="382" stroke="#3F3F46" stroke-width="2"/>
      ${heights.map((h, i) => `
        <rect x="${746 + i * 68}" y="${380 - h}" width="44" height="${h}" rx="5" fill="${i >= 3 ? pal.accent : pal.secondary}" fill-opacity="0.82"/>
        <text x="${752 + i * 68}" y="${370 - h}" fill="#FFFFFF" font-family="monospace" font-size="11">Y${i + 1}</text>
      `).join('')}
      <text x="734" y="410" fill="${pal.accentSoft}" font-family="monospace" font-size="12">IRR 28.4% · UNLOCKED EXCEL FORMULAS</text>
    </g>`;
  }
  if (mode === 2) {
    // Compounding Yield / Tax Shield Smooth Exponential Arc
    return `<g>
      <path d="M 724 374 Q 875 360 1076 208" fill="none" stroke="${pal.accent}" stroke-width="4"/>
      <path d="M 724 374 L 1076 266" fill="none" stroke="#52525B" stroke-width="2" stroke-dasharray="5 4"/>
      <circle cx="1076" cy="208" r="8" fill="${pal.accent}"/>
      <text x="736" y="238" fill="#FFFFFF" font-family="monospace" font-size="22" font-weight="800">+42.0% COMPOUND</text>
      <text x="736" y="266" fill="${pal.secondary}" font-family="monospace" font-size="12">365-DAY DAILY REINVEST SCHEDULE</text>
      <text x="736" y="408" fill="#A1A1AA" font-family="monospace" font-size="11">CSV · XLSX FORMULAS + EXECUTIVE PDF</text>
    </g>`;
  }
  if (mode === 3) {
    // Multi-Chain Ledger / Audit Table Matrix
    const chains = [
      { sym: 'BTC', net: 'SegWit', pct: '99.9%' },
      { sym: 'USDT', net: 'TRC-20', pct: '100%' },
      { sym: 'TSLA', net: '8949-ST', pct: 'FIFO' },
    ];
    return `<g>
      ${chains.map((c, i) => `
        <rect x="722" y="${204 + i * 58}" width="364" height="44" rx="8" fill="#12141B" stroke="${i === 1 ? pal.accent : '#27272A'}"/>
        <text x="742" y="${231 + i * 58}" fill="${pal.accentSoft}" font-family="monospace" font-size="15" font-weight="800">${c.sym}</text>
        <text x="822" y="${231 + i * 58}" fill="#D4D4D8" font-family="monospace" font-size="13">${c.net}</text>
        <text x="1008" y="${231 + i * 58}" fill="#34D399" font-family="monospace" font-size="13" font-weight="700">${c.pct}</text>
      `).join('')}
      <text x="724" y="408" fill="#A1A1AA" font-family="monospace" font-size="11">AUDIT RECONCILIATION WORKPAPERS READY</text>
    </g>`;
  }
  // Cap Table & Demand Charge Pie/Donut Rings
  return `<g>
    <circle cx="825" cy="294" r="68" fill="none" stroke="${pal.accent}" stroke-width="20" stroke-dasharray="270 160"/>
    <circle cx="825" cy="294" r="68" fill="none" stroke="${pal.secondary}" stroke-width="20" stroke-dasharray="155 275" stroke-dashoffset="-270"/>
    <text x="795" y="300" fill="#FFFFFF" font-family="monospace" font-size="16" font-weight="800">80/20</text>
    <text x="920" y="264" fill="#FFFFFF" font-family="monospace" font-size="14" font-weight="700">LP PREF 8.0%</text>
    <text x="920" y="294" fill="${pal.secondary}" font-family="monospace" font-size="13">TAX BASIS SYNC</text>
    <text x="920" y="324" fill="#A1A1AA" font-family="monospace" font-size="12">DOCX + XLSX KIT</text>
  </g>`;
}

export function buildDigitalCoverSvg(params: {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  format: string;
  version: string;
  priceUsd: number;
  variant?: 'cover' | 'spec';
}): string {
  const pal = getCategoryPalette(params.category, params.id);
  const variant = params.variant === 'spec' ? 'spec' : 'cover';
  const isSpec = variant === 'spec';
  const titleLines = wrapLines(params.title, 27, 3);
  const subLines = wrapLines(params.subtitle, 42, 2);
  const hash = crypto
    .createHash('sha256')
    .update(`${params.id}-${params.title}-${variant}`)
    .digest('hex')
    .slice(0, 10)
    .toUpperCase();

  const domainArt = buildDomainSvgArt({
    id: params.id,
    category: params.category,
    variant,
    pal,
    hash,
  });

  return `${SVG_VERSION_STAMP}
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">
  <defs>
    <linearGradient id="bg_${hash}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${isSpec ? '#050811' : '#08090C'}" />
      <stop offset="55%" stop-color="#10131C" />
      <stop offset="100%" stop-color="#040507" />
    </linearGradient>
    <radialGradient id="glow_${hash}" cx="78%" cy="32%" r="52%">
      <stop offset="0%" stop-color="${pal.accent}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${pal.accent}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow2_${hash}" cx="18%" cy="80%" r="48%">
      <stop offset="0%" stop-color="${pal.secondary}" stop-opacity="0.14" />
      <stop offset="100%" stop-color="${pal.secondary}" stop-opacity="0" />
    </radialGradient>
    <pattern id="grid_${hash}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${pal.grid}" stroke-width="1" stroke-opacity="0.38" />
    </pattern>
  </defs>

  <rect width="1200" height="900" fill="url(#bg_${hash})" />
  <rect width="1200" height="900" fill="url(#grid_${hash})" />
  <rect width="1200" height="900" fill="url(#glow_${hash})" />
  <rect width="1200" height="900" fill="url(#glow2_${hash})" />

  <!-- Outer Frame -->
  <rect x="40" y="40" width="1120" height="820" rx="28" fill="none" stroke="#27272A" stroke-width="2" />
  <rect x="40" y="40" width="1120" height="8" rx="4" fill="${pal.accent}" />

  <!-- Top Header Strip -->
  <rect x="80" y="88" width="320" height="40" rx="10" fill="${pal.accent}" fill-opacity="0.14" stroke="${pal.accent}" stroke-opacity="0.55" />
  <text x="102" y="114" fill="${pal.accentSoft}" font-family="monospace" font-size="15" font-weight="700">${escapeHtml(
    isSpec ? `${params.id.toUpperCase()} · TECHNICAL BLUEPRINT` : `${params.id.toUpperCase()} · ${pal.badge}`
  )}</text>

  <rect x="836" y="88" width="284" height="40" rx="10" fill="#141418" stroke="#3F3F46" />
  <text x="858" y="114" fill="#E4E4E7" font-family="monospace" font-size="15" font-weight="700">${escapeHtml(
    params.format
  )} · ${escapeHtml(params.version)}</text>

  <!-- Right Technical Diagram Card -->
  <rect x="688" y="168" width="432" height="278" rx="22" fill="#0B0D14" stroke="#27272A" stroke-width="2" />
  <text x="716" y="196" fill="#71717A" font-family="monospace" font-size="12">APEX TESLA ENGINEERING ARTIFACT // ${hash}</text>
  ${domainArt}

  <!-- Main Title Typography (Left Column) -->
  ${titleLines
    .map(
      (line, idx) =>
        `<text x="80" y="${224 + idx * 58}" fill="#FFFFFF" font-family="sans-serif" font-size="42" font-weight="800">${escapeHtml(
          line
        )}</text>`
    )
    .join('\n  ')}

  <!-- Subtitle -->
  ${subLines
    .map(
      (line, idx) =>
        `<text x="80" y="${438 + idx * 34}" fill="#A1A1AA" font-family="sans-serif" font-size="22">${escapeHtml(
          line
        )}</text>`
    )
    .join('\n  ')}

  <!-- Bottom Deliverable Strip -->
  <rect x="80" y="578" width="1040" height="202" rx="22" fill="#101218" stroke="#27272A" stroke-width="2" />
  <text x="116" y="628" fill="#71717A" font-family="monospace" font-size="14">COLLECTION CATEGORY</text>
  <text x="116" y="664" fill="#F4F4F5" font-family="sans-serif" font-size="24" font-weight="700">${escapeHtml(
    params.category
  )}</text>

  <text x="116" y="718" fill="#71717A" font-family="monospace" font-size="14">VERIFIED DELIVERY PACKAGE</text>
  <text x="116" y="746" fill="#34D399" font-family="monospace" font-size="17" font-weight="700">Pay-Gated Vault License · SHA-256 Signed · Instant Access</text>

  <rect x="876" y="618" width="212" height="122" rx="18" fill="${pal.accent}" fill-opacity="0.16" stroke="${pal.accent}" />
  <text x="906" y="656" fill="#D4D4D8" font-family="monospace" font-size="13">INSTANT UNLOCK</text>
  <text x="906" y="712" fill="#FFFFFF" font-family="sans-serif" font-size="44" font-weight="900">$${Math.round(
    params.priceUsd
  )}</text>
</svg>`;
}

export function createDigitalProductSvgFiles(
  product: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    category: string;
    format: string;
    version: string;
    priceUsd: number;
  },
  customPrefix?: string
): { previewImageUrl: string; specImageUrl: string } {
  ensureDigitalProductDirs();
  const baseName =
    customPrefix ||
    product.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) ||
    `dp-${Date.now().toString(36)}`;

  const coverFileName = `${baseName}.svg`;
  const specFileName = `${baseName}-spec.svg`;

  const coverPath = path.resolve(DIGITAL_COVERS_PUBLIC_DIR, coverFileName);
  const specPath = path.resolve(DIGITAL_COVERS_PUBLIC_DIR, specFileName);

  if (
    coverPath.startsWith(DIGITAL_COVERS_PUBLIC_DIR + path.sep) &&
    specPath.startsWith(DIGITAL_COVERS_PUBLIC_DIR + path.sep)
  ) {
    fs.writeFileSync(coverPath, buildDigitalCoverSvg({ ...product, variant: 'cover' }), 'utf8');
    fs.writeFileSync(specPath, buildDigitalCoverSvg({ ...product, variant: 'spec' }), 'utf8');
  }

  return {
    previewImageUrl: `/digital-products/${coverFileName}`,
    specImageUrl: `/digital-products/${specFileName}`,
  };
}

export function ensureInitialDigitalProductCovers(products: DigitalProduct[]): void {
  ensureDigitalProductDirs();
  for (const prod of products) {
    const cleanId = String(prod.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!cleanId) continue;
    const expectedCover = path.resolve(DIGITAL_COVERS_PUBLIC_DIR, `${cleanId}.svg`);
    const expectedSpec = path.resolve(DIGITAL_COVERS_PUBLIC_DIR, `${cleanId}-spec.svg`);
    const usesSvgAsset =
      prod.previewImageUrl === `/digital-products/${cleanId}.svg` ||
      (Array.isArray(prod.galleryImages) &&
        prod.galleryImages.some((g) => g.includes(`/digital-products/${cleanId}`)));

    let needsRegen = !fs.existsSync(expectedCover) || !fs.existsSync(expectedSpec);
    if (!needsRegen && fs.existsSync(expectedCover)) {
      try {
        const head = fs.readFileSync(expectedCover, 'utf8').slice(0, 96);
        if (!head.includes(SVG_VERSION_STAMP)) {
          needsRegen = true;
        }
      } catch {
        needsRegen = true;
      }
    }

    if (usesSvgAsset && needsRegen) {
      createDigitalProductSvgFiles(
        {
          id: cleanId,
          slug: prod.slug,
          title: prod.title,
          subtitle: prod.subtitle,
          category: prod.category,
          format: prod.format,
          version: prod.version,
          priceUsd: prod.priceUsd,
        },
        cleanId
      );
    }
  }
}

export function seedOrHydrateDigitalProducts(existingProducts: unknown): DigitalProduct[] {
  const list = Array.isArray(existingProducts)
    ? (existingProducts as DigitalProduct[]).filter((p) => p && p.id && p.title)
    : [];

  const seedMap = new Map(INITIAL_DIGITAL_PRODUCTS.map((s) => [s.id, s]));

  let merged: DigitalProduct[];
  if (list.length === 0) {
    merged = INITIAL_DIGITAL_PRODUCTS.map((p) => ({ ...p }));
  } else {
    const existingIds = new Set(list.map((p) => p.id));
    const upgraded = list.map((item) => {
      const seed = seedMap.get(item.id);
      if (!seed) return item;
      const baseId = item.id.replace(/^dp-/, '');
      const isLegacyDefaultCover =
        item.previewImageUrl === '/img-ev-hardware.jpg' ||
        item.previewImageUrl === `/digital-products/${item.id}.svg` ||
        item.previewImageUrl === `/ev-art/${baseId}-plate-1.svg` ||
        item.previewImageUrl === `/ebooks/${baseId}.svg`;
      const hasLegacySharedImg =
        item.previewImageUrl === '/img-ev-hardware.jpg' ||
        (Array.isArray(item.galleryImages) && item.galleryImages.includes('/img-ev-hardware.jpg'));
      const missingFlagshipRaster =
        isLegacyDefaultCover &&
        seed.previewImageUrl.endsWith('.jpg') &&
        item.previewImageUrl !== seed.previewImageUrl;
      const dedupedSeedGallery = Array.from(new Set(seed.galleryImages || []));
      const dedupedItemGallery = Array.from(new Set(item.galleryImages || []));
      if (hasLegacySharedImg || missingFlagshipRaster) {
        return {
          ...item,
          previewImageUrl: seed.previewImageUrl,
          galleryImages: dedupedSeedGallery,
        };
      }
      if (dedupedItemGallery.length !== (item.galleryImages || []).length) {
        return {
          ...item,
          galleryImages: dedupedItemGallery,
        };
      }
      return item;
    });
    const missingSeeds = INITIAL_DIGITAL_PRODUCTS.filter((p) => !existingIds.has(p.id));
    merged = [...upgraded, ...missingSeeds];
  }

  ensureInitialDigitalProductCovers(merged);
  return merged;
}

export function validateAndSaveDigitalProductFile(params: {
  filename: string;
  dataBase64: string;
  maxBytes?: number;
}):
  | {
      ok: true;
      localFileName: string;
      extension: string;
      sizeBytes: number;
      sizeLabel: string;
      sha256Checksum: string;
    }
  | { ok: false; statusCode: number; error: string } {
  ensureDigitalProductDirs();
  const { filename, dataBase64, maxBytes = 60 * 1024 * 1024 } = params;
  const rawName = String(filename || '').trim();
  const ext = path.extname(rawName).toLowerCase();

  if (!ext || !ALLOWED_DIGITAL_UPLOAD_EXTS.has(ext)) {
    return {
      ok: false,
      statusCode: 400,
      error: `Unsupported digital file extension "${ext || 'none'}". Allowed: ${Array.from(
        ALLOWED_DIGITAL_UPLOAD_EXTS
      ).join(', ')}.`,
    };
  }

  let b64Clean = String(dataBase64 || '').trim();
  const dataUriMatch = b64Clean.match(/^data:[a-zA-Z0-9/+.-]+;base64,([A-Za-z0-9+/=\s]+)$/);
  if (dataUriMatch) {
    b64Clean = dataUriMatch[1];
  }
  b64Clean = b64Clean.replace(/\s+/g, '');

  if (!b64Clean || !/^[A-Za-z0-9+/=]+$/.test(b64Clean)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid base64 binary payload for digital product.',
    };
  }

  const buffer = Buffer.from(b64Clean, 'base64');
  if (buffer.length < 16) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Uploaded digital file is empty or too small.',
    };
  }
  if (buffer.length > maxBytes) {
    return {
      ok: false,
      statusCode: 413,
      error: `Uploaded file exceeds ${Math.round(maxBytes / (1024 * 1024))} MB limit.`,
    };
  }

  const headText = buffer.subarray(0, Math.min(2048, buffer.length)).toString('utf8');
  if (
    /^\s*<(?:!doctype|html|script|\?php)/i.test(headText) ||
    /<\s*script\b|javascript:/i.test(headText)
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Executable web script or PHP markup detected inside uploaded digital file.',
    };
  }

  const rawBase = path.basename(rawName, ext);
  const cleanBase = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+/, '').slice(0, 48);
  const suffix = `${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
  const outName = `${cleanBase || 'apex_digital'}_${suffix}${ext}`;
  const resolvedTarget = path.resolve(PRIVATE_DIGITAL_FILES_DIR, outName);

  if (!resolvedTarget.startsWith(PRIVATE_DIGITAL_FILES_DIR + path.sep)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Invalid upload destination path.',
    };
  }

  fs.writeFileSync(resolvedTarget, buffer);
  const sha256Checksum = crypto.createHash('sha256').update(buffer).digest('hex');
  const sizeLabel =
    buffer.length >= 1024 * 1024
      ? `${(buffer.length / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(buffer.length / 1024))} KB`;

  return {
    ok: true,
    localFileName: outName,
    extension: ext,
    sizeBytes: buffer.length,
    sizeLabel,
    sha256Checksum,
  };
}

export function resolveSafePrivateDigitalFile(localFileName: string): string | null {
  const clean = path.basename(String(localFileName || '').trim());
  if (!clean || clean.includes('..') || !/^[a-zA-Z0-9._-]+$/.test(clean)) {
    return null;
  }
  const target = path.resolve(PRIVATE_DIGITAL_FILES_DIR, clean);
  if (!target.startsWith(PRIVATE_DIGITAL_FILES_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    return null;
  }
  return target;
}

// ============================================================================
// STANDARD ZIP ARCHIVE BUILDER (PK\x03\x04 — zlib.crc32 + deflateRawSync)
// ============================================================================
function buildZipArchive(entries: Array<{ name: string; content: Buffer | string }>): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const cleanName = entry.name.replace(/^\/+/, '');
    const nameBuf = Buffer.from(cleanName, 'utf8');
    const dataBuf = Buffer.isBuffer(entry.content)
      ? entry.content
      : Buffer.from(entry.content, 'utf8');
    const compressed = zlib.deflateRawSync(dataBuf, { level: 6 });
    const crc = (zlib as any).crc32 ? (zlib as any).crc32(dataBuf) >>> 0 : 0;

    // Local file header (30 bytes + name)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28); // extra length

    localChunks.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDirBuf, eocd]);
}

// ============================================================================
// MULTI-PAGE STYLED %PDF-1.4 ENGINEERING DOCUMENT GENERATOR
// ============================================================================
function pdfEscape(str: string): string {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

interface PdfPageSpec {
  headerTitle: string;
  subHeader: string;
  sections: Array<{ heading: string; lines: string[] }>;
  footerRight: string;
}

function buildMultiPagePdfBuffer(pages: PdfPageSpec[]): Buffer {
  // Objects layout:
  // 1: Catalog, 2: Pages, 3: Font Helvetica, 4: Font Helvetica-Bold, 5: Font Courier
  // Then for each page i: pageObjId = 6 + i*2, contentObjId = 7 + i*2
  const pageCount = Math.max(1, pages.length);
  const kidsRefs = pages.map((_, idx) => `${6 + idx * 2} 0 R`).join(' ');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pageCount} >>\nendobj\n`,
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n',
  ];

  pages.forEach((pg, pageIdx) => {
    const pageObjId = 6 + pageIdx * 2;
    const contentObjId = pageObjId + 1;
    const ops: string[] = [];

    // Header dark slate banner + crimson top bar
    ops.push('0.07 0.08 0.11 rg');
    ops.push('36 706 540 58 re f');
    ops.push('0.91 0.13 0.15 rg');
    ops.push('36 761 540 3 re f');

    ops.push('BT');
    ops.push('1 1 1 rg');
    ops.push('/F2 13 Tf');
    ops.push('50 738 Td');
    ops.push(`(${pdfEscape(pg.headerTitle.slice(0, 62))}) Tj`);
    ops.push('0.75 0.78 0.84 rg');
    ops.push('/F3 9 Tf');
    ops.push('0 -17 Td');
    ops.push(`(${pdfEscape(pg.subHeader.slice(0, 78))}) Tj`);
    ops.push('ET');

    // Body content cursor
    let y = 684;
    for (const sec of pg.sections) {
      if (y < 92) break;
      ops.push('0.91 0.13 0.15 rg');
      ops.push(`36 ${y - 3} 3 13 re f`);
      ops.push('BT');
      ops.push('0.09 0.11 0.15 rg');
      ops.push('/F2 11 Tf');
      ops.push(`46 ${y} Td`);
      ops.push(`(${pdfEscape(sec.heading.slice(0, 72))}) Tj`);
      ops.push('ET');
      y -= 18;

      for (const rawLine of sec.lines) {
        const wrapped = wrapLines(rawLine, 84, 3);
        for (const wLine of wrapped) {
          if (y < 70) break;
          ops.push('BT');
          ops.push('0.20 0.24 0.30 rg');
          ops.push('/F1 9.5 Tf');
          ops.push(`48 ${y} Td`);
          ops.push(`(${pdfEscape(wLine)}) Tj`);
          ops.push('ET');
          y -= 14;
        }
      }
      y -= 10;
    }

    // Footer rule & page numbering
    ops.push('0.82 0.85 0.89 rg');
    ops.push('36 52 540 1 re f');
    ops.push('BT');
    ops.push('0.45 0.48 0.54 rg');
    ops.push('/F3 8.5 Tf');
    ops.push('36 38 Td');
    ops.push(`(${pdfEscape(`Page ${pageIdx + 1} of ${pageCount}  |  ${pg.footerRight}`.slice(0, 88))}) Tj`);
    ops.push('ET');

    const streamBody = ops.join('\n');
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> >>\nendobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${Buffer.byteLength(streamBody, 'utf8')} >>\nstream\n${streamBody}\nendstream\nendobj\n`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

function buildDomainHandbookPdf(params: {
  product: DigitalProduct;
  licenseKey: string;
  buyerName: string;
  buyerEmail: string;
}): Buffer {
  const { product, licenseKey, buyerName, buyerEmail } = params;
  const nowIso = new Date().toISOString();

  const engineeringSpecRows: string[] = (() => {
    switch (product.category) {
      case 'PDF Guides & Manuals':
        return [
          'System Bus Voltage Rating: 400V Nominal / 800V Cybertruck Architecture',
          'HV Isolation Verification Threshold: >= 500 kOhm at 1000V DC Megger',
          'Thermal Coolant Loop Operating Pressure: 1.4 - 1.8 Bar Vacuum-Purged',
          'Subframe & Control Arm Fastener Spec: M14 Grade 10.9 (115 Nm + 90 deg torque-angle)',
          'Low-Voltage Support Bus: 16V Li-Ion / 48V Etherloop Aux (Fuse-Isolated)',
        ];
      case 'Diagnostics & CAN Tools':
        return [
          'CAN-FD Physical Rate: 500 kbps Arbitration / 2.0 Mbps Data Phase',
          'Primary BMS Voltage Arbitration: ID 0x132 (50Hz) + Multiplexed Brick Frames 0x332',
          'Healthy Cell Brick Delta Target: <= 3.5 mV at 30%-80% SoC Rest',
          'Critical Drive Unit Alert Priorities: DI_a138 (Stator), BMS_a079 (Pack Limit)',
          'Logging Format Calibration: ISO-8601 Timestamped CSV + Vector CANdb++ (.dbc)',
        ];
      case 'Software & Firmware Utilities':
        return [
          'Supported Telemetry Inputs: Fleet API mTLS Streams, Track Mode V2 CSV, SavvyCAN',
          'SoH Calibration Curve: LFP CATL Blade, Panasonic 2170 NCA, Texas 4680 Structural',
          'Offline Cryptography Verification: Local Execution Zero-Upload Privacy Mode',
          'Report Output Targets: PDF Appraisal Dossier, CSV Time-Series, 4K HUD Alpha MOV',
          'System Compatibility: Windows 10/11 x64, macOS Apple Silicon/Intel, Linux Docker',
        ];
      case 'PPF & Wrap Templates':
        return [
          'Plotter Clearance Allowance: +8.0 mm Wrapped Edge Tuck + 1.5 mm Relief Kerf',
          'Supported Cutter Drivers: Graphtec Pro Studio, Roland CutStudio, Summa, FlexiSIGN',
          'Recommended Media Width: 60-inch Cast Vinyl / 8-mil Self-Healing TPU PPF',
          'Post-Install Heat Cure Schedule: 90°C Post-Heat Edge Memory / 60°C IR Cure',
          'Sensor & Camera Apertures: Pre-Indexed Repeater, B-Pillar & Ultrasonic Cutouts',
        ];
      case 'Fleet & Staking Calculators':
        return [
          'Fleet Utilization Stress Range: 62% Conservative / 78% Base / 89% Peak Autonomy',
          'Supercharging kWh Arbitrage Inputs: TOU Off-Peak ($0.14/kWh) vs Peak ($0.46/kWh)',
          'Yield Distribution Cadence: 14-Day, 30-Day, 60-Day & Daily Auto-Compound Ladders',
          'Key Return Ratios Computed: Cash-on-Cash %, IRR, DSCR, Payback Month & Break-Even',
          'Formula Compatibility: Unlocked Dynamic Formulas for Microsoft Excel & Google Sheets',
        ];
      case 'EV Innovation Art (PDF)':
      case 'EV NFT Art Editions':
        return [
          'Canvas Master Resolution: 7680 x 4320 px (8K UHD Color-Calibrated Print Standard)',
          'Included Visual Sequence: All 6 Multi-Angle Concept Plates & Wireframe Studies',
          'Color Grading & Material Pipeline: ACEScg 32-Bit EXR Raytraced Liquid-Metal & Glass',
          'Archival Print & Display License: Commercial Studio, Gallery Display & Digital Vault Rights',
          'Edition Verification: Bound to Unique Vault License Key & Cryptographic Release Hash',
        ];
      case 'Success & Finance eBooks':
        return [
          'Publication Imprint: Apex Press Executive Financial & Mindset Library (2026 Edition)',
          'Reading Format: Calibrated Multi-Chapter PDF Workbook for Tablet, Desktop & Print',
          'Core Methodology: First-Principles Capital Compounding, Execution Rituals & Risk Discipline',
          'Action Tools Included: Daily Scorecards, Balance-Sheet Matrices & 90-Day Sprints',
          'Usage Rights: Personal Lifetime Reference License Across All Buyer Devices',
        ];
      default:
        return [
          'Equity & Options Cost Basis Methods: FIFO, LIFO, Specific Lot ID (IRS Form 8949)',
          'Wash-Sale Compliance Window: +/- 30 Calendar Days Across Spot & Short Puts/Calls',
          'Crypto Networks Supported: BTC SegWit, USDT (TRC-20/ERC-20), XRP, BNB, DOGE, TRX',
          'Commercial EV Tax Provisions: IRC Section 179 (6,000+ lb GVWR), 30C, 30D & 45W',
          'Audit Trail Artifacts: Timestamped CSV Schedules, CPA Narrative Memo & Signature Hash',
        ];
    }
  })();

  if (
    product.category === 'EV Innovation Art (PDF)' ||
    product.category === 'EV NFT Art Editions'
  ) {
    const isNft = product.category === 'EV NFT Art Editions';
    const plateNames = (product.whatsIncluded || []).filter((w) => !w.endsWith('.pdf'));
    const artPages: PdfPageSpec[] = [
      {
        headerTitle: `APEX GALLERY VAULT // ${product.title}`,
        subHeader: `${product.category}  |  ${product.version}  |  8K 6-Plate PDF Compendium`,
        sections: [
          {
            heading: '1. COLLECTOR CERTIFICATE & EDITION PROVENANCE',
            lines: [
              `Licensed Collector: ${buyerName} <${buyerEmail}>`,
              `Vault License Key: ${licenseKey}`,
              `Edition Classification: ${isNft ? '1-of-1 NFT Archival Collector Compendium' : 'Ultra-HD EV Innovation Concept Series'}`,
              `Issued UTC Timestamp: ${nowIso}`,
              `Master Asset ID: ${product.id} (${product.slug})`,
            ],
          },
          {
            heading: '2. CONCEPT STATEMENT & INNOVATION ARCHITECTURE',
            lines: [
              product.description,
              `Subtitle Brief: ${product.subtitle}`,
              `Compatibility & Print Specification: ${product.compatibility}`,
            ],
          },
          {
            heading: '3. EDITION HIGHLIGHTS & ENGINEERING SPECS',
            lines: (product.highlights || []).map((h, i) => `[${i + 1}] ${h}`),
          },
        ],
        footerRight: `Apex Gallery Edition · License ${licenseKey}`,
      },
      {
        headerTitle: 'CURATED 6-PLATE VISUAL INDEX & RENDER TELEMETRY (PLATES I - III)',
        subHeader: `${product.title} · Optical Lighting & Camera Geometry Breakdown`,
        sections: [
          {
            heading: 'PLATE 01 — PRIMARY HERO ARCHITECTURAL ELEVATION',
            lines: [
              `Plate Reference: ${plateNames[0] || `${product.title} — Plate I Hero Render`}`,
              'Optical Calibration: 35mm Anamorphic Prime, F/2.0 Depth Compression, Volumetric Specular Rim.',
              'Surface Material Shader: Liquid-Titanium Clearcoat with Cyan / Iridescent Micro-Flake Dispersion.',
            ],
          },
          {
            heading: 'PLATE 02 — WIND-TUNNEL AERO / HOLOGRAPHIC WIREFRAME STUDY',
            lines: [
              `Plate Reference: ${plateNames[1] || `${product.title} — Plate II Wireframe & Aero Study`}`,
              'Engineering Focus: Boundary-layer laminar velocity vectors, active diffuser actuation & NURBS mesh.',
              'Target Aerodynamic Coefficient: 0.14 - 0.17 Cd with Dynamic Active Downforce Balance.',
            ],
          },
          {
            heading: 'PLATE 03 — STRUCTURAL X-RAY / PRISMATIC SHADER PROOF',
            lines: [
              `Plate Reference: ${plateNames[2] || `${product.title} — Plate III Structural Cutaway`}`,
              'Architecture Detail: 800V Silicon-Carbide Drive Units, Structural Cell Pack & Prismatic Light Pipes.',
            ],
          },
        ],
        footerRight: `Plates I-III · ${product.id.toUpperCase()}`,
      },
      {
        headerTitle: 'CURATED 6-PLATE VISUAL INDEX & ARCHIVAL RIGHTS (PLATES IV - VI)',
        subHeader: `${product.title} · Cockpit, Detail Macro & Provenance Dossier`,
        sections: [
          {
            heading: 'PLATE 04 — BIOMETRIC HORIZON COCKPIT / GENERATIVE SIGNET',
            lines: [
              `Plate Reference: ${plateNames[3] || `${product.title} — Plate IV Cockpit / Signet`}`,
              'Human-Machine Interface: Optical HUD Waveguide Windshield, Yoke Telemetry & Adaptive Ambient Halo.',
            ],
          },
          {
            heading: 'PLATE 05 — FORGED WHEEL CALIPER MACRO / TELEMETRY LAYER',
            lines: [
              `Plate Reference: ${plateNames[4] || `${product.title} — Plate V Detail Study`}`,
              'Component Specification: Carbon-Ceramic Thermal Discs, Regenerative Hub Ring & Aero Cover Geometry.',
            ],
          },
          {
            heading: 'PLATE 06 — DEPARTURE SIGNATURE & COLLECTOR VAULT SEAL',
            lines: [
              `Plate Reference: ${plateNames[5] || `${product.title} — Plate VI Archival Plaque`}`,
              ...engineeringSpecRows.map((row, idx) => `SPEC-0${idx + 1}: ${row}`),
              product.licenseInstructions ||
                'Licensed for personal display, studio presentation boards & archival framing.',
            ],
          },
        ],
        footerRight: `Plates IV-VI · ${licenseKey}`,
      },
    ];
    return buildMultiPagePdfBuffer(artPages);
  }

  if (product.category === 'Success & Finance eBooks') {
    const chapters = (product.whatsIncluded || []).filter((c) => !c.endsWith('.pdf'));
    const takeaways = product.highlights || [];
    const ebookPages: PdfPageSpec[] = [
      {
        headerTitle: `APEX PRESS EBOOK // ${product.title}`,
        subHeader: `${product.subtitle}`,
        sections: [
          {
            heading: 'EDITION LICENSE & READER AUTHENTICATION',
            lines: [
              `Registered Reader: ${buyerName} <${buyerEmail}>`,
              `Edition License Key: ${licenseKey}`,
              `Format & Length: ${product.version} (${product.fileSizeLabel})`,
              `Issued Timestamp: ${nowIso}`,
            ],
          },
          {
            heading: 'EXECUTIVE SYNOPSIS & THESIS',
            lines: [
              product.description,
              'Mission: Convert complex capital allocation, personal discipline, and high-leverage execution principles into concrete daily action.',
            ],
          },
          {
            heading: 'CORE TAKEAWAYS & ARCHITECTURAL PILLARS',
            lines: takeaways.map((t, idx) => `PILLAR 0${idx + 1}: ${t}`),
          },
        ],
        footerRight: `Apex Press · Licensed to ${buyerName}`,
      },
      {
        headerTitle: 'PART I: FOUNDATIONS, MINDSET & ASYMMETRIC CLARITY',
        subHeader: `${chapters[0] || 'Chapter 1: First-Principles Foundations'}`,
        sections: [
          {
            heading: chapters[0] || 'CHAPTER 1: FIRST-PRINCIPLES EXECUTION ARCHITECTURE',
            lines: [
              'Every durable fortune and elite career begins by eliminating reactive noise. High performers build non-negotiable systems around their peak cognitive hours rather than relying on fleeting willpower.',
              'Rule 1: Protect the first 90 minutes of each morning strictly for high-leverage asset creation, deep study, or capital review before opening notifications.',
              'Rule 2: Audit weekly time allocation against compounding outcomes. Cut low-yield obligations aggressively so energy concentrates where asymmetric upside lives.',
            ],
          },
          {
            heading: chapters[1] || 'CHAPTER 2: CASHFLOW DISCIPLINE & MARGIN EXPANSION',
            lines: [
              'Revenue without retention creates fragility. Treat your household or business like an institutional treasury with explicit reserve buffers, zero toxic consumer debt, and automated reinvestment sweeps.',
              'Action Step: Compute your true free cashflow ratio this week and route a fixed percentage into productive equities, yield-bearing reserves, or high-margin digital IP.',
            ],
          },
        ],
        footerRight: `Part I · ${product.slug.slice(0, 28)}`,
      },
      {
        headerTitle: 'PART II: CAPITAL COMPOUNDING, LEVERAGE & EXECUTION SPRINT',
        subHeader: `${chapters[2] || 'Chapter 3: Asymmetric Allocation'} · ${chapters[3] || 'Chapter 4: 90-Day Mastery'}`,
        sections: [
          {
            heading: chapters[2] || 'CHAPTER 3: ASYMMETRIC SIZING & DRAWDOWN DEFENSE',
            lines: [
              'Compounding accelerates only when catastrophic losses are prevented. Position-sizing discipline ensures temporary market volatility becomes an accumulation opportunity rather than forced liquidation.',
              'Keep liquid dry powder dedicated to dislocation windows and review thesis assumptions quarterly on pre-written criteria rather than emotional headlines.',
            ],
          },
          {
            heading: chapters[3] || 'CHAPTER 4: 90-DAY IMPLEMENTATION SCORECARD',
            lines: [
              '[DAY 01-30] Baseline Audit: Map net worth, eliminate friction drains & lock daily 90-minute maker block.',
              '[DAY 31-60] Leverage Build: Ship primary revenue/investment milestone & automate weekly savings/reinvestment.',
              '[DAY 61-90] Review & Scale: Double down on top 20% highest-ROI actions and formalize quarterly CFO checklist.',
              ...engineeringSpecRows.map((r, i) => `BENCHMARK 0${i + 1}: ${r}`),
            ],
          },
        ],
        footerRight: `License ${licenseKey} · Apex Press Complete Edition`,
      },
    ];
    return buildMultiPagePdfBuffer(ebookPages);
  }

  const pages: PdfPageSpec[] = [
    {
      headerTitle: `APEX TESLA HUB // ${product.title}`,
      subHeader: `Edition: ${product.version}  |  Category: ${product.category}  |  Format: ${product.format}`,
      sections: [
        {
          heading: '1. LICENSED VAULT CERTIFICATE & BUYER REGISTRATION',
          lines: [
            `Authorized Licensee: ${buyerName} <${buyerEmail}>`,
            `Unique Vault License Key: ${licenseKey}`,
            `Product ID / Slug: ${product.id} (${product.slug})`,
            `Issued Timestamp (UTC): ${nowIso}`,
            `Hardware & Software Compatibility: ${product.compatibility}`,
          ],
        },
        {
          heading: '2. EXECUTIVE SCOPE & ENGINEERING OVERVIEW',
          lines: [
            product.description,
            `Summary Tagline: ${product.subtitle}`,
            `Included Release Package Deliverables: ${(product.whatsIncluded || []).join(' ; ')}`,
          ],
        },
        {
          heading: '3. KEY CAPABILITIES & TECHNICAL HIGHLIGHTS',
          lines: (product.highlights || []).map((h, idx) => `[${idx + 1}] ${h}`),
        },
      ],
      footerRight: `License ${licenseKey} · Confidential Buyer Copy`,
    },
    {
      headerTitle: 'TECHNICAL PARAMETERS, BENCHMARKS & TOLERANCE MATRIX',
      subHeader: `Reference Sheet for ${product.id.toUpperCase()} (${product.version})`,
      sections: [
        {
          heading: '4. VERIFIED SPECIFICATION BENCHMARKS',
          lines: engineeringSpecRows.map((row, idx) => `SPEC-0${idx + 1}: ${row}`),
        },
        {
          heading: '5. FIELD DEPLOYMENT & VALIDATION CHECKLIST',
          lines: [
            '[ ] STEP 01 — Verify vehicle hardware revision (HW3 vs HW4/AI4, 400V vs 800V bus) before procedure.',
            '[ ] STEP 02 — Confirm PPE CAT-III 1000V insulation or software SHA-256 package signature.',
            '[ ] STEP 03 — Record baseline pre-work measurements (cell delta mV, torque Nm, or cost basis lot).',
            '[ ] STEP 04 — Execute calibrated workflow according to section tolerances and verify zero active DTCs.',
            '[ ] STEP 05 — Archive final validation report and retain License Key for lifetime updates in Dashboard.',
          ],
        },
        {
          heading: '6. ACTIVATION & UPDATE TERMS',
          lines: [
            product.licenseInstructions ||
              'Single-user or single-shop commercial license. Re-download updated revisions anytime from User Dashboard -> Digital Vault.',
            'Security Note: All binary/vector deliverables are strictly pay-gated per verified transaction.',
          ],
        },
      ],
      footerRight: `Apex Digital Engineering Vault · ${product.id}`,
    },
  ];

  return buildMultiPagePdfBuffer(pages);
}

function buildGeneratedDxfCutline(product: DigitalProduct, licenseKey: string): string {
  // Valid ASCII DXF R12/R2000 CAD geometry with outer boundary + +8mm wrap edge relief
  return [
    '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER',
    '0', 'LAYER', '2', 'OUTER_CUTLINE', '70', '0', '62', '1', '6', 'CONTINUOUS',
    '0', 'LAYER', '2', 'WRAPPED_EDGE_8MM', '70', '0', '62', '5', '6', 'DASHED',
    '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    // Main panel perimeter LWPOLYLINE (mm scale 1420x680)
    '0', 'LWPOLYLINE', '8', 'OUTER_CUTLINE', '90', '6', '70', '1',
    '10', '0.0', '20', '0.0',
    '10', '1420.0', '20', '0.0',
    '10', '1465.0', '20', '340.0',
    '10', '1340.0', '20', '680.0',
    '10', '80.0', '20', '680.0',
    '10', '-40.0', '20', '340.0',
    // +8mm Wrapped edge offset perimeter
    '0', 'LWPOLYLINE', '8', 'WRAPPED_EDGE_8MM', '90', '6', '70', '1',
    '10', '-8.0', '20', '-8.0',
    '10', '1428.0', '20', '-8.0',
    '10', '1475.0', '20', '340.0',
    '10', '1348.0', '20', '688.0',
    '10', '72.0', '20', '688.0',
    '10', '-48.0', '20', '340.0',
    // Camera sensor registration circle
    '0', 'CIRCLE', '8', 'OUTER_CUTLINE', '10', '710.0', '20', '560.0', '40', '24.0',
    // Annotation Text
    '0', 'TEXT', '8', 'OUTER_CUTLINE', '10', '40.0', '20', '40.0', '40', '18.0',
    '1', `${product.title.slice(0, 50)} | KEY: ${licenseKey}`,
    '0', 'ENDSEC', '0', 'EOF',
  ].join('\r\n');
}

function buildGeneratedDbcFile(product: DigitalProduct, buyerEmail: string, licenseKey: string): string {
  return [
    `VERSION "2026"`,
    `// Apex Tesla Hub Verified CAN DBC Dictionary (${product.version})`,
    `// Licensed To: ${buyerEmail} | Key: ${licenseKey}`,
    `NS_ : NS_DESC_ CM_ BA_DEF_ BA_ VAL_ CAT_DEF_ CAT_ SIG_TYPE_REF_ SIG_VALTYPE_ BO_TX_BU_`,
    `BS_:`,
    `BU_: BMS DI_FRONT DI_REAR VCFRONT VCLEFT VCRIGHT PCS TELEMETRY`,
    ``,
    `BO_ 280 DI_torque: 8 DI_REAR`,
    ` SG_ DI_torqueDriver : 0|13@1- (0.25,0) [-1000|1000] "Nm" TELEMETRY`,
    ` SG_ DI_elecPowerKw : 16|12@1+ (0.5,-500) [-500|1500] "kW" TELEMETRY`,
    ` SG_ DI_gear : 28|3@1+ (1,0) [0|7] "" TELEMETRY`,
    ``,
    `BO_ 306 BMS_hvBatteryStatus: 8 BMS`,
    ` SG_ BMS_packVoltage_V : 0|16@1+ (0.01,0) [0|900] "V" TELEMETRY`,
    ` SG_ BMS_packCurrent_A : 16|16@1- (0.1,0) [-2000|2000] "A" TELEMETRY`,
    ` SG_ BMS_socUI_pct : 32|10@1+ (0.1,0) [0|100] "%" TELEMETRY`,
    ` SG_ BMS_isolationKOhm : 48|12@1+ (1,0) [0|4095] "kOhm" TELEMETRY`,
    ``,
    `BO_ 786 BMS_thermalCoolant: 8 BMS`,
    ` SG_ BMS_cellTempMax_C : 0|8@1+ (0.5,-40) [-40|87.5] "C" TELEMETRY`,
    ` SG_ BMS_cellTempMin_C : 8|8@1+ (0.5,-40) [-40|87.5] "C" TELEMETRY`,
    ` SG_ BMS_brickDelta_mV : 16|10@1+ (0.5,0) [0|511] "mV" TELEMETRY`,
    ``,
    `BO_ 818 BMS_cellVoltagesMux: 8 BMS`,
    ` SG_ BMS_muxIndex M : 0|8@1+ (1,0) [0|35] "" TELEMETRY`,
    ` SG_ BMS_brickVoltA m0 : 8|14@1+ (0.001,0) [0|5] "V" TELEMETRY`,
    ` SG_ BMS_brickVoltB m0 : 22|14@1+ (0.001,0) [0|5] "V" TELEMETRY`,
    ` SG_ BMS_brickVoltC m0 : 36|14@1+ (0.001,0) [0|5] "V" TELEMETRY`,
  ].join('\n');
}

function buildInteractivePdiHtmlTool(product: DigitalProduct, licenseKey: string): string {
  const safeTitle = escapeHtml(product.title);
  const safeKey = escapeHtml(licenseKey);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${safeTitle} — Offline Tool</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#09090b;color:#f4f4f5;margin:0;padding:24px;line-height:1.5}
  .wrap{max-width:860px;margin:0 auto;background:#11131a;border:1px solid #27272a;border-radius:16px;padding:24px}
  h1{margin:0 0 8px;font-size:22px;color:#fff} .sub{color:#a1a1aa;font-size:13px;margin-bottom:18px}
  .card{background:#18181b;border:1px solid #27272a;border-radius:12px;padding:16px;margin-bottom:14px}
  label{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #27272a;font-size:14px;cursor:pointer}
  input[type=text]{width:100%;padding:10px 12px;border-radius:8px;border:1px solid #3f3f46;background:#09090b;color:#fff;font-family:monospace}
  .badge{display:inline-block;padding:4px 10px;border-radius:6px;background:#064e3b;color:#34d399;font-family:monospace;font-size:12px}
</style>
</head>
<body>
<div class="wrap">
  <span class="badge">LICENSED RELEASE · ${safeKey}</span>
  <h1>${safeTitle}</h1>
  <p class="sub">100% Offline Verification &amp; VIN Factory Decoder (${escapeHtml(product.version)})</p>
  <div class="card">
    <strong>Quick Tesla VIN Factory &amp; Architecture Decoder</strong>
    <p style="font-size:12px;color:#a1a1aa">Enter 17-character VIN (e.g., 7G2CE6EB9TA048192) to decode assembly plant &amp; drivetrain:</p>
    <input id="vin" type="text" maxlength="17" placeholder="Enter 17-character VIN..." oninput="decodeVin()"/>
    <p id="vinOut" style="font-family:monospace;font-size:13px;color:#38bdf8;margin-top:10px"></p>
  </div>
  <div class="card">
    <strong>Critical Inspection Checklist</strong>
    <label><input type="checkbox"/> Flush hood, frunk &amp; A-pillar panel gaps (&lt; 4.5 mm delta)</label>
    <label><input type="checkbox"/> Acoustic glass lamination &amp; HW4 side repeater cameras clear</label>
    <label><input type="checkbox"/> Paint micron consistency check across quarter panels (105-145 um)</label>
    <label><input type="checkbox"/> HV Service Mode zero active BMS or DI thermal warnings</label>
    <label><input type="checkbox"/> Mobile connector bag, J1772/CCS adapter &amp; Aero covers present</label>
  </div>
</div>
<script>
function decodeVin(){
  var v=(document.getElementById('vin').value||'').toUpperCase().trim();
  if(v.length<11){document.getElementById('vinOut').textContent='Enter at least 11 characters...';return;}
  var plantMap={F:'Fremont, CA',A:'Austin Giga Texas',C:'Shanghai Giga',B:'Berlin-Brandenburg'};
  var modelMap={S:'Model S',3:'Model 3','X':'Model X','Y':'Model Y','C':'Cybertruck','7':'Cybertruck'};
  var plant=plantMap[v[10]]||('Factory Code '+v[10]);
  var model=modelMap[v[3]]||modelMap[v[0]]||'Tesla EV Platform';
  document.getElementById('vinOut').textContent='Model: '+model+' | Year Code: '+v[9]+' | Assembly Plant: '+plant;
}
</script>
</body>
</html>`;
}

function buildStructuredCsvWorkbook(params: {
  product: DigitalProduct;
  licenseKey: string;
  buyerName: string;
  buyerEmail: string;
}): string {
  const { product, licenseKey, buyerName, buyerEmail } = params;
  const rows: (string | number)[][] = [
    ['APEX TESLA HUB — INSTITUTIONAL WORKBOOK SUITE', product.title, product.version],
    ['Product ID', product.id, 'License Key', licenseKey],
    ['Licensed Buyer', buyerName, buyerEmail, new Date().toISOString()],
    ['Compatibility', product.compatibility, 'Category', product.category],
    [],
    ['1. ASSUMPTION INPUTS & PARAMETERS', 'Input Value', 'Unit / Notes', 'Formula Reference'],
    ['Fleet / Capital Allocation Base', 25000, 'USD Base Capital', 'Editable Input B7'],
    ['Target Annualized Yield / Gross Margin', 0.245, '24.5% APY Benchmark', 'Editable Input B8'],
    ['Utilization / Capacity Efficiency', 0.84, '84.0% Blended Active', 'Editable Input B9'],
    ['Monthly Supercharging / Operating Cost', 420, 'USD / Month', 'Editable Input B10'],
    ['Projected Annual Net Cashflow', '=B7*B8*B9-(B10*12)', 'Dynamic Excel Calculation', 'Net After OpEx'],
    [],
    ['2. 12-MONTH SCHEDULE & BASIS RECONCILIATION', 'Gross Inflow ($)', 'OpEx / Fees ($)', 'Net Profit ($)', 'Cumulative Balance ($)'],
  ];

  for (let m = 1; m <= 12; m++) {
    const rowIdx = 14 + m;
    rows.push([
      `Month ${String(m).padStart(2, '0')}`,
      `=$B$7*($B$8/12)*$B$9`,
      `=$B$10`,
      `=B${rowIdx}-C${rowIdx}`,
      m === 1 ? `=$B$7+D${rowIdx}` : `=E${rowIdx - 1}+D${rowIdx}`,
    ]);
  }

  rows.push([]);
  rows.push(['3. INCLUDED DELIVERABLES & VERIFIED MODULES', 'Module Title', 'License Status']);
  (product.highlights || []).forEach((h, i) => rows.push([`Highlight ${i + 1}`, h, 'ACTIVE']));
  (product.whatsIncluded || []).forEach((w, i) => rows.push([`Artifact ${i + 1}`, w, 'UNLOCKED']));

  return (
    '\uFEFF' +
    rows
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
  );
}

export function buildGeneratedDownloadPayload(params: {
  product: DigitalProduct;
  licenseKey: string;
  buyerName: string;
  buyerEmail: string;
}): {
  filename: string;
  mimeType: string;
  buffer: Buffer;
} {
  const { product, licenseKey, buyerName, buyerEmail } = params;
  const safeSlug =
    String(product.slug || product.id)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 56) || 'apex-digital-item';
  const fmtUpper = String(product.format || 'PDF').toUpperCase();

  const licenseManifest = [
    `APEX TESLA HUB — PAY-GATED DIGITAL VAULT MANIFEST`,
    `Product: ${product.title} (${product.id})`,
    `Version: ${product.version} | Format: ${product.format}`,
    `Buyer: ${buyerName} <${buyerEmail}>`,
    `License Key: ${licenseKey}`,
    `Issued At: ${new Date().toISOString()}`,
    `Instructions: ${product.licenseInstructions || 'Commercial & single-shop licensed deployment.'}`,
  ].join('\n');

  const handbookPdf = buildDomainHandbookPdf({ product, licenseKey, buyerName, buyerEmail });

  // 1. Calculators & Tax Spreadsheets -> ZIP containing formula-ready CSV workbook + multi-page PDF + license
  if (fmtUpper.includes('XLSX') || fmtUpper.includes('CSV')) {
    const csvData = buildStructuredCsvWorkbook({ product, licenseKey, buyerName, buyerEmail });
    const zipBuffer = buildZipArchive([
      { name: `${safeSlug}-workbook-${product.version}.csv`, content: csvData },
      { name: `${safeSlug}-executive-guide-${product.version}.pdf`, content: handbookPdf },
      { name: 'LICENSE_CERTIFICATE.txt', content: licenseManifest },
    ]);
    return {
      filename: `${safeSlug}-${product.version}-suite.zip`,
      mimeType: 'application/zip',
      buffer: zipBuffer,
    };
  }

  // 2. CAN Dictionaries, Diagnostics JSON & Telemetry Bundles -> ZIP with DBC + JSON + Python script + PDF
  if (fmtUpper.includes('DBC') || fmtUpper.includes('JSON') || product.category === 'Diagnostics & CAN Tools') {
    const dbcContent = buildGeneratedDbcFile(product, buyerEmail, licenseKey);
    const jsonPayload = {
      publisher: 'Apex Tesla Hub Engineering Vault',
      productId: product.id,
      title: product.title,
      version: product.version,
      compatibility: product.compatibility,
      licensedTo: { name: buyerName, email: buyerEmail, licenseKey },
      alertsAndSignals: [
        { code: 'BMS_a079', severity: 'Critical', subsystem: 'HV Battery', action: 'Check pack isolation >= 500 kOhm and brick voltage delta.' },
        { code: 'DI_a138', severity: 'Warning', subsystem: 'Rear Drive Inverter', action: 'Inspect inverter oil pump & stator thermistor harness.' },
        { code: 'VCFRONT_a192', severity: 'Advisory', subsystem: 'Octovalve / Heat Pump', action: 'Run Thermal Purge & vacuum leak decay verification.' },
      ],
      sampleCanFrames: [
        { boId: '0x118', name: 'DI_torque', cycleMs: 10, signals: ['DI_torqueDriver', 'DI_elecPowerKw', 'DI_gear'] },
        { boId: '0x132', name: 'BMS_hvBatteryStatus', cycleMs: 20, signals: ['BMS_packVoltage_V', 'BMS_packCurrent_A', 'BMS_socUI_pct'] },
        { boId: '0x312', name: 'BMS_thermalCoolant', cycleMs: 100, signals: ['BMS_cellTempMax_C', 'BMS_cellTempMin_C', 'BMS_brickDelta_mV'] },
      ],
    };
    const pyScript = `#!/usr/bin/env python3\n# Apex Telemetry CAN Decoder (${product.version}) - License ${licenseKey}\nimport json\nprint("Loaded Apex CAN Profile: ${product.id}")\n`;
    const zipBuffer = buildZipArchive([
      { name: `${safeSlug}.dbc`, content: dbcContent },
      { name: `${safeSlug}-signals.json`, content: JSON.stringify(jsonPayload, null, 2) },
      { name: 'apex_can_decoder.py', content: pyScript },
      { name: `${safeSlug}-reference-manual.pdf`, content: handbookPdf },
      { name: 'LICENSE_CERTIFICATE.txt', content: licenseManifest },
    ]);
    return {
      filename: `${safeSlug}-${product.version}-diagnostics-pack.zip`,
      mimeType: 'application/zip',
      buffer: zipBuffer,
    };
  }

  // 3. PPF & Wrap Cutline Vector Packs + CAD Blueprints -> ZIP containing SVG + DXF + PDF Nesting Guide
  if (fmtUpper.includes('DXF') || fmtUpper.includes('SVG') || fmtUpper.includes('CAD')) {
    const svgCutline = buildDigitalCoverSvg({
      id: product.id,
      title: `${product.title} [PLOTTER VECTOR]`,
      subtitle: `Licensed to ${buyerName} (${licenseKey}) | ${product.compatibility}`,
      category: product.category,
      format: product.format,
      version: product.version,
      priceUsd: product.priceUsd,
      variant: 'spec',
    });
    const dxfCutline = buildGeneratedDxfCutline(product, licenseKey);
    const zipBuffer = buildZipArchive([
      { name: `${safeSlug}-cutlines.dxf`, content: dxfCutline },
      { name: `${safeSlug}-cutlines.svg`, content: svgCutline },
      { name: `${safeSlug}-install-guide.pdf`, content: handbookPdf },
      { name: 'LICENSE_CERTIFICATE.txt', content: licenseManifest },
    ]);
    return {
      filename: `${safeSlug}-${product.version}-cad-vectors.zip`,
      mimeType: 'application/zip',
      buffer: zipBuffer,
    };
  }

  // 4. Legal Contracts & Word Bundles -> ZIP containing editable .doc (RTF) + PDF + License
  if (fmtUpper.includes('DOCX')) {
    const rtfLines = [
      '{\\rtf1\\ansi\\deff0',
      `{\\b APEX TESLA HUB // OFFICIAL TEMPLATE SUITE}\\line`,
      `{\\b Title:} ${product.title}\\line`,
      `{\\b Category:} ${product.category}  |  {\\b Version:} ${product.version}\\line`,
      `{\\b Licensed Buyer:} ${buyerName} <${buyerEmail}>\\line`,
      `{\\b License Key:} ${licenseKey}\\line\\line`,
      `{\\b 1. AUTHORIZATION & SCOPE}\\line ${product.description}\\line\\line`,
      `{\\b 2. INCLUDED SECTIONS & DELIVERABLES}\\line`,
      ...(product.whatsIncluded || []).map((w, i) => `${i + 1}. ${w}\\line`),
      '\\line{\\b 3. COMPLIANCE CHECKLIST}\\line',
      ...(product.highlights || []).map((h) => `* ${h}\\line`),
      '\\line Authorized Signature: ________________________   Date: _____________\\line}',
    ].join('\n');

    const zipBuffer = buildZipArchive([
      { name: `${safeSlug}-editable-template.doc`, content: rtfLines },
      { name: `${safeSlug}-handbook.pdf`, content: handbookPdf },
      { name: 'LICENSE_CERTIFICATE.txt', content: licenseManifest },
    ]);
    return {
      filename: `${safeSlug}-${product.version}-templates.zip`,
      mimeType: 'application/zip',
      buffer: zipBuffer,
    };
  }

  // 5. Software & Firmware Utilities -> ZIP containing interactive offline tool / Docker YAML + Handbook PDF
  if (
    fmtUpper.includes('ZIP') ||
    fmtUpper.includes('EXE') ||
    fmtUpper.includes('DMG') ||
    fmtUpper.includes('APP') ||
    fmtUpper.includes('WEB') ||
    product.category === 'Software & Firmware Utilities'
  ) {
    const pdiHtml = buildInteractivePdiHtmlTool(product, licenseKey);
    const composeYml = [
      `# Apex Tesla Hub Telemetry & Utility Profile (${product.version})`,
      `# License: ${licenseKey}`,
      `services:`,
      `  apex-telemetry:`,
      `    image: apextesla/fleet-telemetry:2026`,
      `    restart: unless-stopped`,
      `    environment:`,
      `      - APEX_LICENSE_KEY=${licenseKey}`,
      `      - TARGET_PRODUCT=${product.id}`,
      `    ports:`,
      `      - "8443:8443"`,
    ].join('\n');

    const zipBuffer = buildZipArchive([
      { name: `${safeSlug}-offline-utility.html`, content: pdiHtml },
      { name: `docker-compose.${product.id}.yml`, content: composeYml },
      { name: `${safeSlug}-deployment-manual.pdf`, content: handbookPdf },
      { name: 'LICENSE_CERTIFICATE.txt', content: licenseManifest },
    ]);
    return {
      filename: `${safeSlug}-${product.version}-software-suite.zip`,
      mimeType: 'application/zip',
      buffer: zipBuffer,
    };
  }

  // 6. Standard Engineering PDF Manuals -> Full multi-page rich styled %PDF-1.4 document
  return {
    filename: `${safeSlug}-${product.version}.pdf`,
    mimeType: 'application/pdf',
    buffer: handbookPdf,
  };
}

export async function generateDigitalProductCoverWithAi(params: {
  ai: GoogleGenAI | null;
  product: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    category: string;
    format: string;
    version: string;
    priceUsd: number;
  };
  preferImagen?: boolean;
}): Promise<{
  previewImageUrl: string;
  specImageUrl: string;
  aiPowered: boolean;
  note?: string;
}> {
  const { ai, product, preferImagen = false } = params;
  const uniq = `${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;
  const svgPair = createDigitalProductSvgFiles(product, `${product.id}-${uniq}`);

  if (preferImagen && ai && !isModelOnCooldown('gemini-3.1-flash-lite-image')) {
    try {
      ensureDigitalProductDirs();
      const prompt = `Sleek high-contrast 4:3 commercial digital product box & tablet UI mockup on dark obsidian studio backdrop for "${product.title}" (${product.category}, ${product.format}). Crisp architectural Tesla EV blueprint accents, glowing crimson (#E82127) and cyan rim light, no distorted garbled text, ultra-sharp commercial product render.`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: { parts: [{ text: prompt }] },
        config: { imageConfig: { aspectRatio: '4:3' } },
      });
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          const ext = mime.includes('jpeg') ? 'jpg' : mime.includes('webp') ? 'webp' : 'png';
          const imgName = `ai-${product.id}-${uniq}.${ext}`;
          const outPath = path.resolve(DIGITAL_COVERS_PUBLIC_DIR, imgName);
          if (outPath.startsWith(DIGITAL_COVERS_PUBLIC_DIR + path.sep)) {
            fs.writeFileSync(outPath, Buffer.from(part.inlineData.data, 'base64'));
            return {
              previewImageUrl: `/digital-products/${imgName}`,
              specImageUrl: svgPair.specImageUrl,
              aiPowered: true,
            };
          }
        }
      }
    } catch (err) {
      if (isQuotaOrRateLimitError(err)) {
        markModelCooldown('gemini-3.1-flash-lite-image', err);
      }
    }
  }

  return {
    previewImageUrl: svgPair.previewImageUrl,
    specImageUrl: svgPair.specImageUrl,
    aiPowered: false,
    note: preferImagen ? getFriendlyGeminiQuotaMessage() : undefined,
  };
}

export async function aiGenerateDigitalProduct(params: {
  ai: GoogleGenAI | null;
  topicPrompt: string;
  preferredCategory?: DigitalProductCategory;
  preferredFormat?: string;
  targetPriceUsd?: number;
  generateImagenCover?: boolean;
}): Promise<{
  product: DigitalProduct;
  aiPowered: boolean;
  warning?: string;
}> {
  const {
    ai,
    topicPrompt,
    preferredCategory,
    preferredFormat = 'PDF + ZIP',
    targetPriceUsd,
    generateImagenCover = false,
  } = params;

  const cleanTopic = stripControlChars(topicPrompt || '2026 Tesla Cybertruck & Juniper Engineering Pack', 240);
  const resolvedCategory: DigitalProductCategory =
    preferredCategory && DIGITAL_PRODUCT_CATEGORIES.includes(preferredCategory)
      ? preferredCategory
      : 'PDF Guides & Manuals';

  let parsed: Partial<DigitalProduct> | null = null;
  let aiPowered = false;
  let warning: string | undefined;

  if (ai && isGeminiTextQuotaHealthy()) {
    const prompt = `You are a Principal EV Automotive & Digital Commerce Product Architect for Apex Tesla Hub.
Create ONE high-demand, high-search downloadable digital product tailored to this prompt:
Topic: "${cleanTopic}"
Category: "${resolvedCategory}"
Preferred Format: "${preferredFormat}"
${targetPriceUsd ? `Target Price USD: ${targetPriceUsd}` : ''}

Return STRICT valid JSON only (no markdown fences) with these exact keys:
{
  "title": "compelling product title under 90 chars",
  "subtitle": "concise technical value prop under 115 chars",
  "format": "e.g. PDF, ZIP / DBC, EXE / DMG, XLSX, DXF / SVG, DOCX / PDF",
  "fileSizeLabel": "e.g. 42.5 MB",
  "version": "e.g. v2026.1",
  "priceUsd": number between 19 and 299,
  "originalPriceUsd": number 25-45% higher than priceUsd,
  "compatibility": "compatible Tesla models or software",
  "description": "2-3 authoritative sentences describing problem solved and technical depth",
  "highlights": ["bullet 1", "bullet 2", "bullet 3", "bullet 4"],
  "whatsIncluded": ["File_Name_1.pdf", "File_Name_2.xlsx"],
  "searchTags": ["seo tag 1", "seo tag 2", "seo tag 3"],
  "licenseInstructions": "clear single-sentence activation & dashboard vault instruction"
}`;

    const aiRes = await generateContentWithQuotaGuard(ai, {
      contents: prompt,
      config: { temperature: 0.7 },
    });

    if (aiRes.ok && aiRes.text) {
      try {
        const cleanedJson = aiRes.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        parsed = JSON.parse(cleanedJson) as Partial<DigitalProduct>;
        aiPowered = true;
      } catch {
        warning = 'Gemini returned unstructured text; used structured product synthesizer.';
      }
    } else if (aiRes.errorMessage) {
      warning = aiRes.errorMessage;
    }
  } else if (!ai) {
    warning = 'GEMINI_API_KEY not configured — synthesized using deterministic EV Product Blueprint.';
  } else {
    warning = getFriendlyGeminiQuotaMessage();
  }

  const nowIso = new Date().toISOString();
  const id = `dp-${Date.now().toString(36)}`;
  const rawTitle = stripControlChars(
    parsed?.title || `${cleanTopic} Pro Engineering Kit (2026 Edition)`,
    110
  );
  const slug =
    rawTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || id;

  const priceNum = Math.max(
    9,
    Math.min(1999, Math.round(Number(parsed?.priceUsd ?? targetPriceUsd ?? 69)))
  );
  const origNum = Math.max(
    priceNum + 15,
    Math.round(Number(parsed?.originalPriceUsd ?? priceNum * 1.45))
  );

  const baseProduct: DigitalProduct = {
    id,
    slug,
    title: rawTitle,
    subtitle: stripControlChars(
      parsed?.subtitle ||
        `Turnkey digital ${preferredFormat} suite for ${cleanTopic} engineered for EV owners & workshops`,
      140
    ),
    category: resolvedCategory,
    format: stripControlChars(parsed?.format || preferredFormat, 24),
    fileSizeLabel: stripControlChars(parsed?.fileSizeLabel || '36.8 MB', 24),
    version: stripControlChars(parsed?.version || 'v2026.1', 24),
    priceUsd: priceNum,
    originalPriceUsd: origNum,
    compatibility: stripControlChars(
      parsed?.compatibility || 'Model S, Model 3 Highland, Model X, Model Y Juniper, Cybertruck',
      160
    ),
    description: stripControlChars(
      parsed?.description ||
        `Comprehensive downloadable ${resolvedCategory.toLowerCase()} resource built around ${cleanTopic}. Includes verified technical workflows, ready-to-deploy templates, and lifetime Dashboard Digital Vault unlock access.`,
      600
    ),
    highlights: Array.isArray(parsed?.highlights) && parsed!.highlights!.length > 0
      ? parsed!.highlights!.slice(0, 6).map((h) => stripControlChars(h, 160))
      : [
          `Field-verified documentation tailored for ${cleanTopic}`,
          'Instant encrypted Vault unlock immediately after checkout',
          'Includes version updates & license key authentication',
          'Compatible across workstation and mobile reference workflows',
        ],
    whatsIncluded: Array.isArray(parsed?.whatsIncluded) && parsed!.whatsIncluded!.length > 0
      ? parsed!.whatsIncluded!.slice(0, 6).map((w) => stripControlChars(w, 120))
      : [
          `${slug.slice(0, 32)}_Master_Suite.${preferredFormat.toLowerCase().includes('xlsx') ? 'xlsx' : 'pdf'}`,
          'QuickStart_Deployment_Guide.pdf',
          'Verification_Checksum_Manifest.txt',
        ],
    searchTags: Array.isArray(parsed?.searchTags) && parsed!.searchTags!.length > 0
      ? parsed!.searchTags!.slice(0, 6).map((t) => stripControlChars(t, 48).toLowerCase())
      : [cleanTopic.toLowerCase().slice(0, 32), 'tesla digital kit', 'ev download'],
    previewImageUrl: `/digital-products/${id}.svg`,
    galleryImages: [`/digital-products/${id}.svg`, `/digital-products/${id}-spec.svg`],
    rating: 4.9,
    reviewsCount: 1,
    salesCount: 0,
    sharesCount: 0,
    isFeatured: true,
    isAiGenerated: true,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    licenseInstructions: stripControlChars(
      parsed?.licenseInstructions ||
        'Unlocked automatically inside Dashboard -> Digital Vault upon verified payment.',
      260
    ),
  };

  const imgRes = await generateDigitalProductCoverWithAi({
    ai,
    product: baseProduct,
    preferImagen: generateImagenCover,
  });
  baseProduct.previewImageUrl = imgRes.previewImageUrl;
  baseProduct.galleryImages = [imgRes.previewImageUrl, imgRes.specImageUrl];
  if (imgRes.note && !warning) warning = imgRes.note;

  return {
    product: baseProduct,
    aiPowered: aiPowered || imgRes.aiPowered,
    warning,
  };
}

export async function aiPromoteDigitalProduct(params: {
  ai: GoogleGenAI | null;
  product: DigitalProduct;
  campaignGoal?: string;
}): Promise<{
  emailSubject: string;
  emailHeadline: string;
  emailBody: string;
  socialPostX: string;
  socialPostTelegram: string;
  promoHook: string;
  aiPowered: boolean;
  warning?: string;
}> {
  const { ai, product, campaignGoal = 'Maximize instant digital downloads & vault unlocks' } = params;

  if (ai && isGeminiTextQuotaHealthy()) {
    const prompt = `Write a sharp multi-channel promotional launch pack for this EV digital product on Apex Tesla Hub:
Title: ${product.title}
Subtitle: ${product.subtitle}
Category: ${product.category} (${product.format}, ${product.fileSizeLabel})
Price: $${product.priceUsd} USD
Goal: ${stripControlChars(campaignGoal, 160)}

Return STRICT JSON only:
{
  "emailSubject": "under 70 chars high open-rate subject",
  "emailHeadline": "bold hero headline",
  "emailBody": "concise 2-paragraph promotional pitch highlighting deliverables & instant Vault download",
  "socialPostX": "under 250 chars punchy X post with 2 relevant hashtags",
  "socialPostTelegram": "formatted Telegram/Discord community drop alert",
  "promoHook": "short 10-word promotional tagline"
}`;
    const res = await generateContentWithQuotaGuard(ai, {
      contents: prompt,
      config: { temperature: 0.7 },
    });
    if (res.ok && res.text) {
      try {
        const cleaned = res.text
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        const data = JSON.parse(cleaned);
        return {
          emailSubject: stripControlChars(data.emailSubject || `New Drop: ${product.title}`, 120),
          emailHeadline: stripControlChars(data.emailHeadline || product.title, 140),
          emailBody: stripControlChars(data.emailBody || product.description, 1500),
          socialPostX: stripControlChars(data.socialPostX || `${product.title} — Unlock now on Apex Tesla Hub.`, 280),
          socialPostTelegram: stripControlChars(data.socialPostTelegram || `${product.title} ($${product.priceUsd})`, 600),
          promoHook: stripControlChars(data.promoHook || 'Instant encrypted vault access upon checkout.', 120),
          aiPowered: true,
        };
      } catch {
        // fall through to deterministic pack
      }
    }
  }

  return {
    emailSubject: `Unlock ${product.title} (${product.format}) — Instant Vault Release`,
    emailHeadline: `${product.title} is Now Live in the Digital Store`,
    emailBody: `${product.subtitle}.\n\nNow available for $${product.priceUsd} USD with instant encrypted license provisioning inside your Apex User Dashboard -> Digital Vault. Compatible with ${product.compatibility}.\n\nIncludes: ${(product.whatsIncluded || []).slice(0, 3).join(', ')}.`,
    socialPostX: `⚡ Just dropped: ${product.title} (${product.format} · $${product.priceUsd}). Verified vault download unlocked right after checkout on Apex Tesla Hub! #TeslaEV #EVDiagnostics`,
    socialPostTelegram: `⚡ DIGITAL VAULT DROP: ${product.title}\nFormat: ${product.format} (${product.fileSizeLabel})\nPrice: $${product.priceUsd} USD\nDeliverables: ${(product.whatsIncluded || []).slice(0, 3).join(' • ')}\nSign in to purchase and unlock inside your Dashboard.`,
    promoHook: `${product.format} Engineering Release · Instant Vault Access`,
    aiPowered: false,
    warning: ai ? getFriendlyGeminiQuotaMessage() : undefined,
  };
}
