import fs from 'fs';
import path from 'path';
import type { EbookItem, EvArtConceptItem } from '../types/index.ts';
import {
  INITIAL_EBOOKS_CATALOG,
  INITIAL_EV_ART_CONCEPTS,
} from '../data/evArtAndEbooks.ts';

const PUBLIC_EV_ART_DIR = path.join(process.cwd(), 'public', 'ev-art');
const PUBLIC_EBOOKS_DIR = path.join(process.cwd(), 'public', 'ebooks');

const EV_ART_SVG_STAMP = '<!-- apex-ev-art-svg-v4 -->';
const EBOOK_SVG_STAMP = '<!-- apex-ebook-svg-v4 -->';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stableHashNumber(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function resolveConceptArchetype(item: EvArtConceptItem): number {
  const m = item.id.match(/^(art|nft)-(\d+)$/i);
  if (m) {
    const idx = parseInt(m[2], 10);
    if (Number.isFinite(idx) && idx >= 1) {
      return (idx - 1) % 10;
    }
  }
  return stableHashNumber(`${item.id}:${item.title}:${item.innovationTheme}`) % 10;
}

function resolveEbookArchetype(book: EbookItem): number {
  const m = book.id.match(/^ebook-(\d+)$/i);
  if (m) {
    const idx = parseInt(m[1], 10);
    if (Number.isFinite(idx) && idx >= 1) {
      return (idx - 1) % 10;
    }
  }
  return stableHashNumber(`${book.id}:${book.title}:${book.topic}`) % 10;
}

function buildEvConceptBackdrop(archetype: number, accent: string, secondary: string): string {
  switch (archetype) {
    case 0: // Coastal Cruiser — Pacific Cliff Curve + Sunset Horizon
      return `
        <path d="M0,395 Q240,340 480,390 T960,365 L1200,385 L1200,530 L0,530 Z" fill="${accent}" fill-opacity="0.06"/>
        <path d="M0,470 Q380,415 740,468 T1200,442" fill="none" stroke="${secondary}" stroke-opacity="0.32" stroke-width="2"/>
        <circle cx="980" cy="210" r="68" fill="${secondary}" fill-opacity="0.14"/>
        <circle cx="980" cy="210" r="95" fill="none" stroke="${secondary}" stroke-opacity="0.22" stroke-dasharray="6 8"/>
      `;
    case 1: // Cliffside Estate GT — Brutalist Cantilever Over Sea
      return `
        <rect x="650" y="210" width="440" height="88" fill="#0f172a" stroke="${accent}" stroke-opacity="0.38" stroke-width="2"/>
        <rect x="760" y="298" width="290" height="110" fill="#090d16" stroke="${secondary}" stroke-opacity="0.25"/>
        <line x1="690" y1="252" x2="1050" y2="252" stroke="${accent}" stroke-opacity="0.25" stroke-width="1.5"/>
        <path d="M0,455 L650,455 L650,530 L0,530 Z" fill="${accent}" fill-opacity="0.05"/>
      `;
    case 2: // Expedition EV — Volcanic Caldera Peaks & Solar Horizon
      return `
        <polygon points="80,530 270,280 430,530" fill="#181210" stroke="${accent}" stroke-opacity="0.28"/>
        <polygon points="340,530 610,235 860,530" fill="#14100e" stroke="${secondary}" stroke-opacity="0.24"/>
        <polygon points="750,530 980,295 1170,530" fill="#181210" stroke="${accent}" stroke-opacity="0.3"/>
        <circle cx="920" cy="185" r="56" fill="${accent}" fill-opacity="0.22"/>
      `;
    case 3: // Solar Pavilion — Biophilic Timber Canopy & Inductive Pad
      return `
        <path d="M160,530 C280,350 420,220 600,195 C780,220 920,350 1040,530" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="3"/>
        <path d="M260,245 Q600,155 940,245" fill="none" stroke="${secondary}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="10 6"/>
        <ellipse cx="600" cy="495" rx="340" ry="34" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="2"/>
        <ellipse cx="600" cy="495" rx="220" ry="18" fill="none" stroke="#ffffff" stroke-opacity="0.38" stroke-dasharray="8 6"/>
      `;
    case 4: // Cryo-Solid-State GT — Alpine Snow Ridge & Cryo Hex Grid
      return `
        <polygon points="60,530 220,255 390,440 560,220 770,460 950,250 1160,530" fill="#0b1726" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
        <g stroke="${accent}" stroke-opacity="0.22" fill="none">
          <polygon points="940,175 975,195 975,235 940,255 905,235 905,195"/>
          <polygon points="1010,215 1045,235 1045,275 1010,295 975,275 975,235"/>
        </g>
      `;
    case 5: // Autonomous Skyport Robotaxi — Vertiport Glass Towers & LiDAR Dome
      return `
        <rect x="130" y="210" width="90" height="320" fill="#0d1021" stroke="${accent}" stroke-opacity="0.28"/>
        <rect x="260" y="260" width="75" height="270" fill="#0d1021" stroke="${secondary}" stroke-opacity="0.24"/>
        <rect x="875" y="195" width="110" height="335" fill="#0d1021" stroke="${accent}" stroke-opacity="0.28"/>
        <rect x="1015" y="245" width="80" height="285" fill="#0d1021" stroke="${secondary}" stroke-opacity="0.24"/>
        <path d="M350,240 A260,115 0 0 1 850,240" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-dasharray="6 10"/>
      `;
    case 6: // Mag-Lev Hyperloop Interceptor — Perspective Electromagnetic Tube Rings
      return `
        <g fill="none" stroke-width="2">
          <circle cx="600" cy="365" r="270" stroke="${accent}" stroke-opacity="0.2"/>
          <circle cx="600" cy="365" r="215" stroke="${secondary}" stroke-opacity="0.26"/>
          <circle cx="600" cy="365" r="165" stroke="${accent}" stroke-opacity="0.34"/>
          <circle cx="600" cy="365" r="120" stroke="${secondary}" stroke-opacity="0.4"/>
          <line x1="250" y1="530" x2="540" y2="380" stroke="${accent}" stroke-opacity="0.45"/>
          <line x1="950" y1="530" x2="660" y2="380" stroke="${accent}" stroke-opacity="0.45"/>
        </g>
      `;
    case 7: // Aero-Acoustic Stealth Roadster — Ultrasonic Wave Contours
      return `
        <g fill="none" stroke-opacity="0.25">
          <path d="M120,260 C340,190 480,310 680,235 C860,170 980,260 1120,220" stroke="${accent}" stroke-width="2"/>
          <path d="M120,295 C340,225 480,345 680,270 C860,205 980,295 1120,255" stroke="${secondary}" stroke-width="1.5"/>
          <path d="M120,330 C340,260 480,380 680,305 C860,240 980,330 1120,290" stroke="${accent}" stroke-width="1.2"/>
        </g>
      `;
    case 8: // Oceanic Amphibious EV Tender — Ocean Swells & Hydrofoil Wake
      return `
        <path d="M0,458 Q150,432 300,458 T600,458 T900,458 T1200,458 L1200,530 L0,530 Z" fill="${accent}" fill-opacity="0.1"/>
        <path d="M0,486 Q150,466 300,486 T600,486 T900,486 T1200,486" fill="none" stroke="${secondary}" stroke-opacity="0.4" stroke-width="2"/>
        <path d="M0,510 Q150,494 300,510 T600,510 T900,510 T1200,510" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="1.5"/>
      `;
    case 9: // Regolith Lunar Exploration EV — Moon Craters & Rising Earth
    default:
      return `
        <circle cx="910" cy="215" r="72" fill="#0284c7" fill-opacity="0.32" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="2"/>
        <path d="M860,195 Q905,175 955,210 Q915,245 865,225 Z" fill="#22c55e" fill-opacity="0.28"/>
        <ellipse cx="320" cy="500" rx="165" ry="24" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="2"/>
        <ellipse cx="860" cy="512" rx="190" ry="20" fill="none" stroke="${secondary}" stroke-opacity="0.22" stroke-width="1.5"/>
        <circle cx="195" cy="175" r="2.2" fill="#ffffff" opacity="0.8"/>
        <circle cx="430" cy="145" r="1.8" fill="#ffffff" opacity="0.65"/>
        <circle cx="690" cy="165" r="2.5" fill="${accent}" opacity="0.8"/>
        <circle cx="1075" cy="145" r="2" fill="#ffffff" opacity="0.75"/>
      `;
  }
}

function buildEvVehicleProfilePath(archetype: number): {
  body: string;
  cabin: string;
  wheels: Array<{ cx: number; cy: number; r: number }>;
  extras: (accent: string, secondary: string) => string;
} {
  switch (archetype) {
    case 0: // Low-slung Pacific Hypercar + Active Swan-Neck Wing
      return {
        body: 'M175,455 C235,392 340,322 505,310 L710,304 C850,312 960,362 1045,420 L1075,455 L205,465 Z',
        cabin: 'M365,335 C475,296 660,296 785,336 L735,375 L395,375 Z',
        wheels: [{ cx: 335, cy: 460, r: 62 }, { cx: 885, cy: 460, r: 62 }],
        extras: (a, s) =>
          `<path d="M170,335 L255,318 L245,355" fill="none" stroke="${a}" stroke-width="4"/><line x1="395" y1="455" x2="825" y2="455" stroke="${a}" stroke-width="3"/><line x1="945" y1="408" x2="1045" y2="418" stroke="${s}" stroke-width="3"/>`,
      };
    case 1: // Brutalist Shooting-Brake Estate GT (long flat roof + fast hatch)
      return {
        body: 'M190,455 L245,328 C305,298 480,292 735,302 C875,308 985,365 1048,432 L1042,462 L210,462 Z',
        cabin: 'M278,332 C350,305 640,302 795,336 L748,376 L295,374 Z',
        wheels: [{ cx: 345, cy: 460, r: 60 }, { cx: 880, cy: 460, r: 60 }],
        extras: (a, s) =>
          `<line x1="215" y1="382" x2="1020" y2="388" stroke="${a}" stroke-width="2" stroke-opacity="0.75"/><line x1="940" y1="395" x2="1040" y2="395" stroke="${s}" stroke-width="4"/>`,
      };
    case 2: // Rugged Volcanic Off-Road Expedition SUV (high ground clearance + roof solar array)
      return {
        body: 'M220,408 L260,282 L735,274 L865,332 L995,348 L1015,418 L220,425 Z',
        cabin: 'M300,295 L705,288 L815,338 L305,342 Z',
        wheels: [{ cx: 350, cy: 460, r: 74 }, { cx: 860, cy: 460, r: 74 }],
        extras: (a, s) =>
          `<rect x="315" y="256" width="380" height="14" rx="4" fill="${s}" fill-opacity="0.5" stroke="${a}" stroke-width="2"/><line x1="350" y1="395" x2="350" y2="460" stroke="${s}" stroke-width="5"/><line x1="860" y1="395" x2="860" y2="460" stroke="${s}" stroke-width="5"/>`,
      };
    case 3: // Solar Pavilion Biophilic Wedge Supercar
      return {
        body: 'M200,455 C265,375 395,315 585,305 L825,318 C925,342 1000,395 1040,452 L205,462 Z',
        cabin: 'M395,322 C520,295 720,298 835,342 L775,378 L415,378 Z',
        wheels: [{ cx: 348, cy: 458, r: 58 }, { cx: 878, cy: 458, r: 58 }],
        extras: (a, s) =>
          `<ellipse cx="610" cy="488" rx="300" ry="14" fill="none" stroke="${a}" stroke-width="3"/><line x1="470" y1="468" x2="750" y2="468" stroke="${s}" stroke-width="4" stroke-dasharray="10 6"/>`,
      };
    case 4: // Cryo-Solid-State Alpine GT Coupe
      return {
        body: 'M185,452 C245,382 370,322 550,312 C730,305 895,355 1030,428 L1045,458 L205,462 Z',
        cabin: 'M385,332 C515,295 705,302 820,348 L755,382 L410,380 Z',
        wheels: [{ cx: 342, cy: 458, r: 60 }, { cx: 882, cy: 458, r: 60 }],
        extras: (a, s) =>
          `<path d="M510,398 L720,398 L695,432 L495,432 Z" fill="${a}" fill-opacity="0.18" stroke="${a}" stroke-width="2"/><circle cx="605" cy="415" r="10" fill="${s}"/>`,
      };
    case 5: // Symmetrical Bi-Directional Skyport Robotaxi Capsule
      return {
        body: 'M275,455 C265,330 335,265 600,265 C865,265 935,330 925,455 Z',
        cabin: 'M345,286 L855,286 C895,320 895,370 865,392 L335,392 C305,370 305,320 345,286 Z',
        wheels: [{ cx: 390, cy: 462, r: 54 }, { cx: 810, cy: 462, r: 54 }],
        extras: (a, s) =>
          `<rect x="515" y="242" width="170" height="20" rx="10" fill="${a}" fill-opacity="0.3" stroke="${a}" stroke-width="2"/><line x1="600" y1="286" x2="600" y2="455" stroke="${s}" stroke-width="2" stroke-dasharray="6 6"/>`,
      };
    case 6: // Mag-Lev Hyperloop Spear-Nose Interceptor (retracted skids)
      return {
        body: 'M140,425 L350,322 L760,315 L1085,402 L1035,435 L195,438 Z',
        cabin: 'M385,330 L745,326 L865,372 L405,372 Z',
        wheels: [{ cx: 350, cy: 446, r: 34 }, { cx: 870, cy: 446, r: 34 }],
        extras: (a, s) =>
          `<rect x="275" y="448" width="665" height="14" rx="7" fill="${a}" fill-opacity="0.35" stroke="${s}" stroke-width="2"/><line x1="160" y1="418" x2="1070" y2="412" stroke="${a}" stroke-width="3"/>`,
      };
    case 7: // Faceted Angular Open-Cockpit Stealth Roadster
      return {
        body: 'M180,455 L295,358 L540,350 L620,382 L880,352 L1055,418 L1045,458 L210,462 Z',
        cabin: 'M430,356 L585,318 L735,354 L710,385 L445,385 Z',
        wheels: [{ cx: 345, cy: 460, r: 62 }, { cx: 890, cy: 460, r: 62 }],
        extras: (a, s) =>
          `<polyline points="235,415 490,392 785,418 1020,425" fill="none" stroke="${a}" stroke-width="2.5"/><polygon points="565,330 615,330 600,355 575,355" fill="${s}" fill-opacity="0.5"/>`,
      };
    case 8: // Oceanic Amphibious EV Tender on Twin Carbon Hydrofoils
      return {
        body: 'M185,372 C340,322 690,315 1045,368 L975,418 L245,422 Z',
        cabin: 'M395,335 L735,328 L825,365 L405,368 Z',
        wheels: [{ cx: 375, cy: 410, r: 34 }, { cx: 835, cy: 410, r: 34 }],
        extras: (a, s) =>
          `<path d="M365,422 L395,482 L495,482 M825,420 L805,482 L905,482" fill="none" stroke="${a}" stroke-width="5"/><line x1="165" y1="395" x2="245" y2="415" stroke="${s}" stroke-width="4"/>`,
      };
    case 9: // Regolith 6-Wheel Lunar Exploration EV + Origami Solar Wings
    default:
      return {
        body: 'M245,402 L305,295 L725,288 L885,322 L955,392 L935,415 L255,418 Z',
        cabin: 'M710,295 L872,326 L888,372 L710,372 Z',
        wheels: [
          { cx: 340, cy: 462, r: 52 },
          { cx: 590, cy: 462, r: 52 },
          { cx: 840, cy: 462, r: 52 },
        ],
        extras: (a, s) =>
          `<polygon points="245,295 385,180 485,290" fill="${s}" fill-opacity="0.22" stroke="${s}" stroke-width="2"/><polygon points="485,290 595,175 685,288" fill="${a}" fill-opacity="0.22" stroke="${a}" stroke-width="2"/>`,
      };
  }
}

function buildEvConceptPlateSvg(
  item: EvArtConceptItem,
  plateIndex: number,
  archetype: number,
  accent: string,
  secondary: string
): string {
  const mode = plateIndex % 6;
  const profile = buildEvVehicleProfilePath(archetype);
  const backdrop = buildEvConceptBackdrop(archetype, accent, secondary);

  if (mode === 0) {
    // Plate I: Hero Architectural Elevation tailored to THIS concept
    const wheelSvg = profile.wheels
      .map(
        (w) =>
          `<circle cx="${w.cx}" cy="${w.cy}" r="${w.r}" fill="#09090b" stroke="${accent}" stroke-width="4"/>
           <circle cx="${w.cx}" cy="${w.cy}" r="${Math.round(w.r * 0.56)}" fill="none" stroke="${secondary}" stroke-width="2" stroke-dasharray="10 6"/>`
      )
      .join('');
    return `${backdrop}
      <path d="${profile.body}" fill="url(#bodyGrad)" stroke="${accent}" stroke-width="2.5"/>
      <path d="${profile.cabin}" fill="#090d16" stroke="${accent}" stroke-opacity="0.75" stroke-width="1.5"/>
      ${profile.extras(accent, secondary)}
      ${wheelSvg}`;
  }

  if (mode === 1) {
    // Plate II: Concept-Specific Wind-Tunnel Aero Streamlines wrapping THIS vehicle's profile
    const waveY = 235 + (archetype % 4) * 14;
    const wheelSvg = profile.wheels
      .map((w) => `<circle cx="${w.cx}" cy="${w.cy}" r="${w.r - 6}" fill="none" stroke="${accent}" stroke-width="2.5"/>`)
      .join('');
    return `<g opacity="0.95">
      <path d="M90,${waveY + 80} Q410,${waveY - 10} 1130,${waveY + 35}" fill="none" stroke="${accent}" stroke-width="2.2" stroke-dasharray="14 6"/>
      <path d="M90,${waveY + 120} Q470,${waveY + 28} 1130,${waveY + 75}" fill="none" stroke="${secondary}" stroke-width="1.8" opacity="0.85"/>
      <path d="M90,${waveY + 160} Q520,${waveY + 75} 1130,${waveY + 115}" fill="none" stroke="${accent}" stroke-width="1.4" opacity="0.6"/>
      <path d="${profile.body}" fill="none" stroke="#ffffff" stroke-width="2.2"/>
      <path d="${profile.cabin}" fill="none" stroke="${secondary}" stroke-width="1.5" stroke-dasharray="6 4"/>
      ${wheelSvg}
      <text x="1080" y="232" text-anchor="end" fill="${accent}" font-family="monospace" font-size="15" font-weight="700">CD ${(0.14 + archetype * 0.014).toFixed(2)} · LAMINAR VECTOR STUDY</text>
    </g>`;
  }

  if (mode === 2) {
    // Plate III: Architecture-Specific Chassis & Propulsion X-Ray
    const cols = 3 + (archetype % 3);
    const cellRects = Array.from({ length: cols }, (_, i) => {
      const w = Math.floor(540 / cols) - 14;
      const x = 310 + i * (w + 18);
      return `<rect x="${x}" y="352" width="${w}" height="88" rx="8" fill="${i % 2 === 0 ? accent : secondary}" fill-opacity="0.16" stroke="${i % 2 === 0 ? accent : secondary}" stroke-width="1.8"/>`;
    }).join('');
    const motorNodes = profile.wheels
      .map(
        (w, i) =>
          `<circle cx="${w.cx}" cy="${w.cy - 22}" r="28" fill="#090d16" stroke="${accent}" stroke-width="3"/>
           <text x="${w.cx}" y="${w.cy - 17}" text-anchor="middle" fill="#fff" font-family="monospace" font-size="11">M0${i + 1}</text>`
      )
      .join('');
    return `<g>
      <path d="${profile.body}" fill="none" stroke="#ffffff" stroke-opacity="0.24" stroke-width="1.5" stroke-dasharray="8 6"/>
      <rect x="275" y="336" width="650" height="120" rx="20" fill="#0c1220" stroke="${accent}" stroke-width="2"/>
      ${cellRects}
      ${motorNodes}
      ${profile.extras(accent, secondary)}
    </g>`;
  }

  if (mode === 3) {
    // Plate IV: Biometric Cockpit HUD tailored with unique instrument ring geometry
    const hudSides = 4 + (archetype % 5);
    const radius = 58;
    const pts = Array.from({ length: hudSides }, (_, i) => {
      const ang = (Math.PI * 2 * i) / hudSides - Math.PI / 2;
      return `${Math.round(600 + Math.cos(ang) * radius)},${Math.round(375 + Math.sin(ang) * radius)}`;
    }).join(' ');
    return `<g>
      <path d="M235,482 C315,285 885,285 965,482" fill="none" stroke="${accent}" stroke-width="3"/>
      <rect x="345" y="318" width="510" height="122" rx="22" fill="#090d16" stroke="${accent}" stroke-width="2"/>
      <polygon points="${pts}" fill="${accent}" fill-opacity="0.15" stroke="${secondary}" stroke-width="2"/>
      <path d="M465,462 L520,415 L680,415 L735,462" fill="none" stroke="${secondary}" stroke-width="5" stroke-linecap="round"/>
      <line x1="380" y1="355" x2="510" y2="355" stroke="${accent}" stroke-width="2"/>
      <line x1="690" y1="355" x2="820" y2="355" stroke="${accent}" stroke-width="2"/>
      <text x="600" y="380" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="13" font-weight="700">${escapeXml(item.id.toUpperCase())} HUD</text>
    </g>`;
  }

  if (mode === 4) {
    // Plate V: Unique Wheel / Rotor / Hub Macro Study (spoke count varies per concept!)
    const spokes = 5 + (archetype % 6);
    const spokeLines = Array.from({ length: spokes }, (_, i) => {
      const ang = (Math.PI * 2 * i) / spokes;
      const x1 = Math.round(600 + Math.cos(ang) * 44);
      const y1 = Math.round(390 + Math.sin(ang) * 44);
      const x2 = Math.round(600 + Math.cos(ang) * 142);
      const y2 = Math.round(390 + Math.sin(ang) * 142);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i % 2 === 0 ? accent : secondary}" stroke-width="5" stroke-linecap="round"/>`;
    }).join('');
    return `<g>
      <circle cx="600" cy="390" r="158" fill="#090b12" stroke="${accent}" stroke-width="4"/>
      <circle cx="600" cy="390" r="118" fill="none" stroke="${secondary}" stroke-width="3" stroke-dasharray="16 ${6 + archetype}"/>
      ${spokeLines}
      <circle cx="600" cy="390" r="46" fill="${accent}" fill-opacity="0.22" stroke="#ffffff" stroke-width="2.5"/>
      <path d="M715,310 A142,142 0 0 1 738,440" fill="none" stroke="#ef4444" stroke-width="10" stroke-linecap="round"/>
    </g>`;
  }

  // Plate VI: Rear Lightbar & Active Diffuser Departure (unique taillight geometry per concept)
  const finCount = 4 + (archetype % 4);
  const diffuserFins = Array.from({ length: finCount }, (_, i) => {
    const x = 390 + i * Math.floor(420 / (finCount - 1));
    return `<line x1="${x}" y1="422" x2="${x}" y2="466" stroke="${accent}" stroke-width="3"/>`;
  }).join('');
  return `<g>
    <polygon points="230,462 355,308 845,308 970,462" fill="url(#bodyGrad)" stroke="${accent}" stroke-width="2.5"/>
    <path d="M325,${358 + (archetype % 3) * 8} L460,348 L740,348 L875,${358 + (archetype % 3) * 8}" fill="none" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/>
    <path d="M365,${358 + (archetype % 3) * 8} L835,${358 + (archetype % 3) * 8}" fill="none" stroke="#ffffff" stroke-width="2"/>
    ${diffuserFins}
    <path d="M350,462 L415,420 L785,420 L850,462" fill="none" stroke="${secondary}" stroke-width="2"/>
  </g>`;
}

function buildNftCenterpieceSvg(
  item: EvArtConceptItem,
  plateIndex: number,
  archetype: number,
  accent: string,
  secondary: string
): string {
  const mode = plateIndex % 6;
  const cx = 600;
  const cy = 365;

  // Each NFT gets its OWN sculptural geometry AND each of its 6 plates shows a different pass
  const sculptCore = (): string => {
    switch (archetype) {
      case 0: // Cyber Apex Genesis — Sculpted Plasma Rings + Refractive Diamond
        return `<polygon points="600,195 755,365 600,535 445,365" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="3"/>
          <ellipse cx="600" cy="365" rx="225" ry="72" transform="rotate(-24 600 365)" fill="none" stroke="${secondary}" stroke-width="2.5"/>
          <ellipse cx="600" cy="365" rx="225" ry="72" transform="rotate(24 600 365)" fill="none" stroke="${accent}" stroke-width="2.5"/>`;
      case 1: // Plaid Singularity Warp — Radial Rotor + Spiral Vortex
        return `${Array.from({ length: 12 }, (_, i) => {
          const ang = (Math.PI * 2 * i) / 12;
          return `<path d="M600,365 Q${Math.round(600 + Math.cos(ang + 0.5) * 140)},${Math.round(365 + Math.sin(ang + 0.5) * 140)} ${Math.round(600 + Math.cos(ang) * 230)},${Math.round(365 + Math.sin(ang) * 230)}" fill="none" stroke="${i % 2 === 0 ? accent : secondary}" stroke-width="2.2"/>`;
        }).join('')}
          <circle cx="600" cy="365" r="78" fill="#09090b" stroke="#ffffff" stroke-width="3"/>`;
      case 2: // Kilowatt Origami Wireframe — Isometric Faceted Poly-Mesh
        return `<polygon points="600,185 795,295 745,495 455,495 405,295" fill="${accent}" fill-opacity="0.1" stroke="${accent}" stroke-width="2.5"/>
          <polyline points="405,295 600,375 795,295" fill="none" stroke="${secondary}" stroke-width="2"/>
          <polyline points="455,495 600,375 745,495" fill="none" stroke="${secondary}" stroke-width="2"/>
          <line x1="600" y1="185" x2="600" y2="375" stroke="#ffffff" stroke-width="2"/>`;
      case 3: // Solid-State Prism Heart — Triple Crystal Monolith Columns
        return `<rect x="440" y="245" width="76" height="235" rx="8" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2.5"/>
          <rect x="562" y="190" width="76" height="295" rx="8" fill="${secondary}" fill-opacity="0.2" stroke="#eab308" stroke-width="3"/>
          <rect x="684" y="265" width="76" height="215" rx="8" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2.5"/>
          <line x1="415" y1="365" x2="785" y2="365" stroke="#ffffff" stroke-opacity="0.6" stroke-dasharray="10 6"/>`;
      case 4: // Cobalt Horizon Chronograph — Multi-Ring Tourbillon Dial
        return `<circle cx="600" cy="365" r="195" fill="none" stroke="${accent}" stroke-width="4" stroke-dasharray="28 8 6 8"/>
          <circle cx="600" cy="365" r="142" fill="none" stroke="${secondary}" stroke-width="2.5"/>
          <circle cx="600" cy="365" r="88" fill="${accent}" fill-opacity="0.15" stroke="#ffffff" stroke-width="2"/>
          <line x1="600" y1="365" x2="705" y2="275" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
          <line x1="600" y1="365" x2="505" y2="415" stroke="${secondary}" stroke-width="3" stroke-linecap="round"/>`;
      case 5: // Autonomous Neural Conduit — Voxel Mesh & Trajectory Splines
        return `${Array.from({ length: 9 }, (_, i) => {
          const x = 445 + (i % 3) * 155;
          const y = 240 + Math.floor(i / 3) * 125;
          return `<circle cx="${x}" cy="${y}" r="16" fill="${i === 4 ? secondary : accent}" fill-opacity="0.3" stroke="${accent}" stroke-width="2"/>`;
        }).join('')}
          <path d="M445,240 C550,240 500,365 600,365 C700,365 650,490 755,490" fill="none" stroke="#ffffff" stroke-width="3"/>
          <path d="M755,240 C650,260 660,365 600,365 C540,365 550,470 445,490" fill="none" stroke="${secondary}" stroke-width="2.5"/>`;
      case 6: // Supercharger Flux Totem — Twin Desert Monolith Arcs
        return `<polygon points="510,505 555,205 645,205 690,505" fill="#121216" stroke="${accent}" stroke-width="3"/>
          <rect x="570" y="238" width="60" height="205" rx="12" fill="${accent}" fill-opacity="0.22" stroke="${secondary}" stroke-width="2"/>
          <polyline points="420,425 505,345 485,320 555,245" fill="none" stroke="${secondary}" stroke-width="3.5"/>
          <polyline points="780,425 695,345 715,320 645,245" fill="none" stroke="${accent}" stroke-width="3.5"/>`;
      case 7: // Giga-Cast Obsidian Monolith — Die-Cast Stress-Rib Lattice
        return `<rect x="400" y="220" width="400" height="290" rx="22" fill="#0d0f14" stroke="${accent}" stroke-width="3"/>
          ${Array.from({ length: 5 }, (_, i) => {
            const x = 440 + i * 80;
            return `<line x1="${x}" y1="220" x2="${1200 - x}" y2="510" stroke="${i % 2 === 0 ? accent : secondary}" stroke-opacity="0.6" stroke-width="2.5"/>`;
          }).join('')}
          <rect x="465" y="280" width="270" height="170" rx="14" fill="none" stroke="#ffffff" stroke-opacity="0.5" stroke-width="2"/>`;
      case 8: // Solar Canopy Eden Pod — Geodesic Botanical Mandala
        return `${Array.from({ length: 8 }, (_, i) => {
          const rot = i * 45;
          return `<ellipse cx="600" cy="275" rx="34" ry="88" transform="rotate(${rot} 600 365)" fill="${accent}" fill-opacity="0.1" stroke="${i % 2 === 0 ? accent : secondary}" stroke-width="2"/>`;
        }).join('')}
          <circle cx="600" cy="365" r="56" fill="#052e16" stroke="${accent}" stroke-width="3"/>`;
      case 9: // Quantum Torque Sovereign — 24K Sovereign Starburst Crest
      default:
        return `<polygon points="600,175 655,295 785,295 685,375 725,505 600,425 475,505 515,375 415,295 545,295" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-width="3"/>
          <circle cx="600" cy="365" r="128" fill="none" stroke="${secondary}" stroke-width="2.5" stroke-dasharray="10 6"/>
          <polygon points="600,295 650,365 600,435 550,365" fill="${secondary}" fill-opacity="0.3" stroke="#ffffff" stroke-width="2"/>`;
    }
  };

  // Modify presentation per plate mode (1..6) so all 6 plates inside ONE NFT are visibly distinct too!
  const modeOverlay = (): string => {
    switch (mode) {
      case 0:
        return `<circle cx="${cx}" cy="${cy}" r="235" fill="none" stroke="${accent}" stroke-opacity="0.25" stroke-width="1.5"/>`;
      case 1: // Wireframe CAD Pass
        return `<g opacity="0.8">
          <line x1="330" y1="190" x2="870" y2="190" stroke="${accent}" stroke-dasharray="5 5"/>
          <line x1="330" y1="540" x2="870" y2="540" stroke="${accent}" stroke-dasharray="5 5"/>
          <line x1="330" y1="190" x2="330" y2="540" stroke="${secondary}" stroke-dasharray="5 5"/>
          <line x1="870" y1="190" x2="870" y2="540" stroke="${secondary}" stroke-dasharray="5 5"/>
        </g>`;
      case 2: // Prismatic Lightbox Orbit
        return `<ellipse cx="${cx}" cy="495" rx="280" ry="38" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2"/>
          <ellipse cx="${cx}" cy="220" rx="220" ry="22" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-dasharray="8 8"/>`;
      case 3: // Macro Detail Signet
        return `<rect x="430" y="210" width="340" height="310" rx="26" fill="none" stroke="#ffffff" stroke-width="2.5"/>
          <circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${secondary}" stroke-width="4" stroke-dasharray="3 10"/>`;
      case 4: // Telemetry Overlay Layer
        return `<text x="920" y="235" fill="${accent}" font-family="monospace" font-size="13">SHA: ${escapeXml((item.provenanceHash || '0xAPEX').slice(0, 14))}</text>
          <text x="920" y="258" fill="${secondary}" font-family="monospace" font-size="13">STD: ${escapeXml(item.tokenStandard || 'ERC-721')}</text>
          <polyline points="240,490 310,455 385,470 460,420 530,445" fill="none" stroke="${accent}" stroke-width="2.5"/>`;
      case 5: // Vault Authenticity Certificate Plaque
      default:
        return `<rect x="290" y="180" width="620" height="365" rx="20" fill="none" stroke="${accent}" stroke-width="3"/>
          <circle cx="845" cy="480" r="38" fill="${secondary}" fill-opacity="0.22" stroke="${secondary}" stroke-width="2"/>
          <text x="845" y="485" text-anchor="middle" fill="#ffffff" font-family="monospace" font-size="11" font-weight="700">1/1 SEAL</text>`;
    }
  };

  return `${modeOverlay()}${sculptCore()}`;
}

function buildPlateSvgContent(
  item: EvArtConceptItem,
  plateIndex: number,
  plateTitle: string,
  cameraAngle: string,
  lightingNote: string
): string {
  const accent = item.accentColor || (item.kind === 'nft' ? '#ec4899' : '#06b6d4');
  const secondary = item.kind === 'nft' ? '#8b5cf6' : '#f59e0b';
  const archetype = resolveConceptArchetype(item);

  const centerArt =
    item.kind === 'nft'
      ? buildNftCenterpieceSvg(item, plateIndex, archetype, accent, secondary)
      : buildEvConceptPlateSvg(item, plateIndex, archetype, accent, secondary);

  return `<?xml version="1.0" encoding="UTF-8"?>
${EV_ART_SVG_STAMP}
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05070e"/>
      <stop offset="55%" stop-color="#0b1120"/>
      <stop offset="100%" stop-color="#04050a"/>
    </linearGradient>
    <radialGradient id="glowSpot" cx="${35 + ((archetype * 11) % 35)}%" cy="48%" r="54%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
      <stop offset="60%" stop-color="${secondary}" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#18181b"/>
      <stop offset="50%" stop-color="#27272a"/>
      <stop offset="100%" stop-color="#09090b"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="720" fill="url(#bgGrad)"/>
  <rect width="1200" height="720" fill="url(#glowSpot)"/>
  <g stroke="${accent}" stroke-opacity="0.08" stroke-width="1">
    <line x1="0" y1="530" x2="1200" y2="530"/>
    <line x1="0" y1="575" x2="1200" y2="575"/>
    <line x1="0" y1="620" x2="1200" y2="620"/>
    <line x1="200" y1="530" x2="80" y2="720"/>
    <line x1="400" y1="530" x2="320" y2="720"/>
    <line x1="600" y1="530" x2="600" y2="720"/>
    <line x1="800" y1="530" x2="880" y2="720"/>
    <line x1="1000" y1="530" x2="1120" y2="720"/>
  </g>
  ${centerArt}
  <rect x="44" y="38" width="1112" height="644" rx="26" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="1.5"/>
  <text x="80" y="96" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="700" letter-spacing="3">${escapeXml(item.kind === 'nft' ? `NFT EDITION ${item.editionNumber || '#1/1'} · ${item.rarity || 'COLLECTOR'}` : `EV INNOVATION CONCEPT · ${item.resolutionLabel}`)}</text>
  <text x="80" y="142" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="800">${escapeXml(item.title)}</text>
  <text x="80" y="178" fill="#cbd5e1" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="600">${escapeXml(plateTitle)}</text>
  <text x="80" y="612" fill="#94a3b8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15">CAMERA: ${escapeXml(cameraAngle)}</text>
  <text x="80" y="642" fill="#cbd5e1" font-family="system-ui, -apple-system, sans-serif" font-size="16">${escapeXml(lightingNote)}</text>
  <text x="1120" y="642" text-anchor="end" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="700">PLATE 0${plateIndex + 1} / 06</text>
</svg>`;
}

function buildEbookMotifSvg(archetype: number, accent: string, secondary: string): string {
  switch (archetype) {
    case 0: // Atomic Daily Momentum — 5 AM Sunrise Horizon & Ascending Momentum Towers
      return `<g>
        <path d="M210,505 A235,235 0 0 1 680,505" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="3"/>
        <path d="M275,505 A170,170 0 0 1 615,505" fill="${accent}" fill-opacity="0.1" stroke="${secondary}" stroke-width="2"/>
        ${[0, 1, 2, 3, 4].map((i) => {
          const h = 75 + i * 42;
          return `<rect x="${295 + i * 62}" y="${505 - h}" width="40" height="${h}" rx="6" fill="${i === 4 ? accent : secondary}" fill-opacity="${0.22 + i * 0.14}" stroke="${accent}" stroke-width="1.5"/>`;
        }).join('')}
      </g>`;
    case 1: // Cashflow Velocity — Interlocking Multi-Stream Flywheel Rings
      return `<g fill="none" stroke-width="3">
        <circle cx="385" cy="370" r="88" stroke="${accent}"/>
        <circle cx="505" cy="370" r="88" stroke="${secondary}"/>
        <circle cx="385" cy="480" r="88" stroke="${secondary}" stroke-opacity="0.75"/>
        <circle cx="505" cy="480" r="88" stroke="${accent}" stroke-opacity="0.75"/>
        <circle cx="445" cy="425" r="24" fill="${accent}" fill-opacity="0.3" stroke="#ffffff"/>
      </g>`;
    case 2: // The Quiet Compounder — Exponential Geometric Compounding Curve
      return `<g>
        <line x1="220" y1="535" x2="680" y2="535" stroke="#3f3f46" stroke-width="2"/>
        <path d="M235,515 C365,505 465,455 660,250" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
        <path d="M235,515 C365,505 465,455 660,250 L660,535 L235,535 Z" fill="${accent}" fill-opacity="0.16"/>
        <circle cx="425" cy="472" r="8" fill="#ffffff"/>
        <circle cx="555" cy="378" r="10" fill="${secondary}"/>
        <circle cx="660" cy="250" r="14" fill="${accent}" stroke="#ffffff" stroke-width="2.5"/>
      </g>`;
    case 3: // Unbreakable Focus — Precision Optical Reticle & Concentric Shields
      return `<g fill="none">
        <circle cx="445" cy="425" r="158" stroke="${accent}" stroke-opacity="0.3" stroke-width="2" stroke-dasharray="14 8"/>
        <circle cx="445" cy="425" r="112" stroke="${secondary}" stroke-width="3"/>
        <circle cx="445" cy="425" r="54" fill="${accent}" fill-opacity="0.18" stroke="#ffffff" stroke-width="2"/>
        <line x1="245" y1="425" x2="645" y2="425" stroke="${accent}" stroke-width="2"/>
        <line x1="445" y1="225" x2="445" y2="625" stroke="${accent}" stroke-width="2"/>
      </g>`;
    case 4: // Zero-Debt Sovereign — Dual Balance Sheet Pillars & Equilibrium Shield
      return `<g>
        <path d="M445,255 L585,315 V435 C585,515 445,565 445,565 C445,565 305,515 305,435 V315 Z" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="3"/>
        <line x1="340" y1="390" x2="550" y2="390" stroke="#ffffff" stroke-width="3"/>
        <rect x="355" y="405" width="75" height="68" rx="8" fill="${secondary}" fill-opacity="0.28" stroke="${secondary}"/>
        <rect x="460" y="405" width="75" height="68" rx="8" fill="${accent}" fill-opacity="0.28" stroke="${accent}"/>
      </g>`;
    case 5: // Founder Psychology — Optical Prism Splitting Beam into Tactical Vectors
      return `<g>
        <line x1="175" y1="435" x2="385" y2="435" stroke="#ffffff" stroke-width="5"/>
        <polygon points="445,270 570,510 320,510" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="3.5"/>
        <line x1="505" y1="395" x2="690" y2="315" stroke="${accent}" stroke-width="4"/>
        <line x1="525" y1="425" x2="690" y2="425" stroke="#ffffff" stroke-width="3.5"/>
        <line x1="540" y1="455" x2="690" y2="535" stroke="${secondary}" stroke-width="4"/>
      </g>`;
    case 6: // EV & Frontier Tech Capital — Financial Candlesticks & Trajectory Arrow
      return `<g>
        ${[
          { x: 265, y: 430, h: 72, up: true },
          { x: 335, y: 390, h: 95, up: true },
          { x: 405, y: 410, h: 64, up: false },
          { x: 475, y: 340, h: 105, up: true },
          { x: 545, y: 280, h: 130, up: true },
          { x: 615, y: 235, h: 148, up: true },
        ]
          .map(
            (c) =>
              `<line x1="${c.x + 14}" y1="${c.y - 24}" x2="${c.x + 14}" y2="${c.y + c.h + 24}" stroke="${c.up ? accent : '#f43f5e'}" stroke-width="2.5"/>
               <rect x="${c.x}" y="${c.y}" width="28" height="${c.h}" rx="4" fill="${c.up ? accent : '#f43f5e'}" fill-opacity="0.45" stroke="#ffffff" stroke-opacity="0.4"/>`
          )
          .join('')}
      </g>`;
    case 7: // High-Ticket Authority — Executive Architectural Staircase & Diamond Keystone
      return `<g>
        ${[0, 1, 2, 3, 4].map((i) => {
          const w = 310 - i * 48;
          const y = 510 - i * 44;
          return `<rect x="${445 - w / 2}" y="${y}" width="${w}" height="32" rx="6" fill="${i % 2 === 0 ? accent : secondary}" fill-opacity="${0.2 + i * 0.14}" stroke="${accent}" stroke-width="1.5"/>`;
        }).join('')}
        <polygon points="445,220 490,275 445,330 400,275" fill="${accent}" fill-opacity="0.35" stroke="#ffffff" stroke-width="2.5"/>
      </g>`;
    case 8: // The Peak Discipline Code — 90-Day War-Room Matrix & Anvil Crest
      return `<g>
        ${Array.from({ length: 24 }, (_, i) => {
          const col = i % 6;
          const row = Math.floor(i / 6);
          const x = 275 + col * 58;
          const y = 295 + row * 58;
          const lit = i < 19;
          return `<rect x="${x}" y="${y}" width="44" height="44" rx="8" fill="${lit ? accent : '#18181b'}" fill-opacity="${lit ? 0.35 + ((col + row) % 3) * 0.18 : 0.7}" stroke="${lit ? accent : '#3f3f46'}" stroke-width="1.8"/>`;
        }).join('')}
      </g>`;
    case 9: // Sovereign Family Office — Vault Rings & Three Architectural Pillars
    default:
      return `<g>
        <circle cx="445" cy="415" r="158" fill="none" stroke="${accent}" stroke-width="4"/>
        <circle cx="445" cy="415" r="126" fill="none" stroke="${secondary}" stroke-width="2.5"/>
        <rect x="355" y="325" width="38" height="180" rx="4" fill="${secondary}" fill-opacity="0.38" stroke="#ffffff"/>
        <rect x="426" y="305" width="38" height="200" rx="4" fill="${accent}" fill-opacity="0.45" stroke="#ffffff"/>
        <rect x="497" y="325" width="38" height="180" rx="4" fill="${secondary}" fill-opacity="0.38" stroke="#ffffff"/>
      </g>`;
  }
}

function buildEbookCoverSvg(book: EbookItem): string {
  const accent = book.accentColor || '#eab308';
  const secondary =
    book.topic === 'Financial' ? '#10b981' : book.topic === 'Success' ? '#f43f5e' : '#38bdf8';
  const archetype = resolveEbookArchetype(book);
  const motifSvg = buildEbookMotifSvg(archetype, accent, secondary);

  return `<?xml version="1.0" encoding="UTF-8"?>
${EBOOK_SVG_STAMP}
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1080" width="800" height="1080">
  <defs>
    <linearGradient id="bookBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#09090b"/>
      <stop offset="55%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#030712"/>
    </linearGradient>
    <radialGradient id="bookAura" cx="${30 + ((archetype * 13) % 45)}%" cy="32%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="1080" fill="url(#bookBg)"/>
  <rect width="800" height="1080" fill="url(#bookAura)"/>
  <rect x="46" y="46" width="708" height="988" rx="28" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="78" y="88" width="12" height="904" rx="6" fill="${accent}" fill-opacity="0.85"/>
  <text x="128" y="138" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700" letter-spacing="4">APEX PRESS · ${escapeXml(book.topic.toUpperCase())} EDITION</text>
  ${motifSvg}
  <text x="128" y="676" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="900">${escapeXml(book.title.slice(0, 32))}</text>
  <text x="128" y="726" fill="#e2e8f0" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800">${escapeXml(book.title.slice(32, 68))}</text>
  <text x="128" y="795" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="20">${escapeXml(book.subtitle.slice(0, 56))}</text>
  <text x="128" y="828" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="20">${escapeXml(book.subtitle.slice(56, 112))}</text>
  <line x1="128" y1="885" x2="700" y2="885" stroke="#27272a" stroke-width="2"/>
  <text x="128" y="936" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700">BY ${escapeXml(book.author.toUpperCase())}</text>
  <text x="128" y="972" fill="${accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700">${book.pagesCount} PAGES · PDF EDITION · $${book.priceUsd} USD</text>
</svg>`;
}

function needsSvgRegeneration(dest: string, stamp: string): boolean {
  if (!fs.existsSync(dest)) return true;
  try {
    const head = fs.readFileSync(dest, 'utf8').slice(0, 260);
    return !head.includes(stamp);
  } catch {
    return true;
  }
}

export function ensureEvArtAndEbookSvgAssets(
  artItems: EvArtConceptItem[],
  ebooks: EbookItem[]
): void {
  try {
    if (!fs.existsSync(PUBLIC_EV_ART_DIR)) {
      fs.mkdirSync(PUBLIC_EV_ART_DIR, { recursive: true });
    }
    if (!fs.existsSync(PUBLIC_EBOOKS_DIR)) {
      fs.mkdirSync(PUBLIC_EBOOKS_DIR, { recursive: true });
    }
  } catch {
    return;
  }

  for (const item of artItems) {
    const plates = Array.isArray(item.plates) ? item.plates : [];
    plates.forEach((plate, idx) => {
      const svgCandidates = new Set<string>([`/ev-art/${item.id}-plate-${idx + 1}.svg`]);
      if (plate.imageUrl && plate.imageUrl.startsWith('/ev-art/') && plate.imageUrl.endsWith('.svg')) {
        svgCandidates.add(plate.imageUrl);
      }
      for (const rel of svgCandidates) {
        const safeName = path.basename(rel);
        const dest = path.join(PUBLIC_EV_ART_DIR, safeName);
        if (needsSvgRegeneration(dest, EV_ART_SVG_STAMP)) {
          try {
            fs.writeFileSync(
              dest,
              buildPlateSvgContent(item, idx, plate.title, plate.cameraAngle, plate.lightingNote),
              'utf8'
            );
          } catch {
            // ignore readonly FS
          }
        }
      }
    });
  }

  for (const book of ebooks) {
    // Always maintain each eBook's dedicated SVG plate (/ebooks/{id}.svg) even if its primary cover is a raster JPG
    const svgCandidates = new Set<string>([`/ebooks/${book.id}.svg`]);
    if (book.coverImageUrl && book.coverImageUrl.startsWith('/ebooks/') && book.coverImageUrl.endsWith('.svg')) {
      svgCandidates.add(book.coverImageUrl);
    }
    for (const rel of svgCandidates) {
      const safeName = path.basename(rel);
      const dest = path.join(PUBLIC_EBOOKS_DIR, safeName);
      if (needsSvgRegeneration(dest, EBOOK_SVG_STAMP)) {
        try {
          fs.writeFileSync(dest, buildEbookCoverSvg(book), 'utf8');
        } catch {
          // ignore readonly FS
        }
      }
    }
  }
}

const UPGRADED_RASTER_ART_COVERS: Record<string, string> = {
  'art-07': '/art-assets/maglev-hyperloop.jpg',
  'art-10': '/art-assets/lunar-regolith.jpg',
  'nft-02': '/art-assets/nft-plaid-singularity.jpg',
  'nft-10': '/art-assets/nft-quantum-sovereign.jpg',
};

const UPGRADED_RASTER_EBOOK_COVERS: Record<string, string> = {
  'ebook-03': '/art-assets/ebook-quiet-compounder.jpg',
  'ebook-10': '/art-assets/ebook-sovereign-office.jpg',
};

export function seedOrHydrateEvArtCatalog(existing: unknown): EvArtConceptItem[] {
  const list = Array.isArray(existing)
    ? (existing as EvArtConceptItem[]).filter((a) => a && a.id && a.title)
    : [];
  let merged: EvArtConceptItem[];
  if (list.length === 0) {
    merged = INITIAL_EV_ART_CONCEPTS.map((a) => ({ ...a, plates: [...a.plates] }));
  } else {
    const existingIds = new Set(list.map((a) => a.id));
    const missing = INITIAL_EV_ART_CONCEPTS.filter((a) => !existingIds.has(a.id));
    merged = [...list, ...missing].map((item) => {
      const upgraded = UPGRADED_RASTER_ART_COVERS[item.id];
      const legacyDefaultSvg = `/ev-art/${item.id}-plate-1.svg`;
      if (upgraded && item.coverImageUrl === legacyDefaultSvg) {
        const nextPlates = (item.plates || []).map((p, idx) =>
          idx === 0 && p.imageUrl === legacyDefaultSvg ? { ...p, imageUrl: upgraded } : p
        );
        return { ...item, coverImageUrl: upgraded, plates: nextPlates };
      }
      return item;
    });
  }
  return merged;
}

export function seedOrHydrateEbooksCatalog(existing: unknown): EbookItem[] {
  const list = Array.isArray(existing)
    ? (existing as EbookItem[]).filter((b) => b && b.id && b.title)
    : [];
  let merged: EbookItem[];
  if (list.length === 0) {
    merged = INITIAL_EBOOKS_CATALOG.map((b) => ({ ...b }));
  } else {
    const existingIds = new Set(list.map((b) => b.id));
    const missing = INITIAL_EBOOKS_CATALOG.filter((b) => !existingIds.has(b.id));
    merged = [...list, ...missing].map((book) => {
      const upgraded = UPGRADED_RASTER_EBOOK_COVERS[book.id];
      const legacyDefaultSvg = `/ebooks/${book.id}.svg`;
      if (upgraded && book.coverImageUrl === legacyDefaultSvg) {
        return { ...book, coverImageUrl: upgraded };
      }
      return book;
    });
  }
  return merged;
}
