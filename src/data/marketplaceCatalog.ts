export type MarketplaceCategoryKey =
  | 'all'
  | 'digital'
  | 'ev_art'
  | 'ebooks'
  | 'hardware'
  | 'vehicles'
  | 'services'
  | 'wraps'
  | 'rentals'
  | 'yield';

export interface MarketplaceServiceCatalogItem {
  id: string;
  name: string;
  categoryLabel: string;
  priceUsd: number;
  duration: string;
  description: string;
  compatibility: string;
  image: string;
  targetTab: 'services' | 'wraps';
}

export const MARKETPLACE_CATEGORIES: Array<{
  key: MarketplaceCategoryKey;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    key: 'all',
    label: 'All Marketplace',
    shortLabel: 'All Paid',
    description: 'Unified storefront across digital downloads, OEM hardware, Tesla vehicles, services, wraps, rentals & yield plans.',
  },
  {
    key: 'digital',
    label: 'Digital Downloads',
    shortLabel: 'Digital',
    description: 'Pay-gated EV engineering manuals, CAN telemetry tools, PPF cutline CAD packs & financial models.',
  },
  {
    key: 'ev_art',
    label: 'EV Art & NFT Editions',
    shortLabel: 'EV Art & NFTs',
    description: '10 ultra-HD EV concepts & 10 unique 1/1 NFT artworks (6 gallery plates each) compiled as paid PDFs.',
  },
  {
    key: 'ebooks',
    label: 'Success & Finance eBooks',
    shortLabel: 'eBooks ($12-$85)',
    description: 'Success, wealth architecture & peak motivation PDF eBooks ready for instant download ($12-$85).',
  },
  {
    key: 'hardware',
    label: 'Hardware & Upgrades',
    shortLabel: 'Hardware',
    description: 'Forged monoblock wheels, carbon-ceramic brakes, Alcantara yokes, aero spoilers & wall chargers.',
  },
  {
    key: 'vehicles',
    label: 'Tesla Vehicles',
    shortLabel: 'Vehicles',
    description: 'Direct-dispatch Cybertruck Cyberbeast, Model S Plaid, Model 3 Highland & Model X inventory.',
  },
  {
    key: 'services',
    label: 'Certified Services',
    shortLabel: 'Services',
    description: 'HV battery diagnostics, drive unit calibration, Mobile Ranger dispatch & thermal service.',
  },
  {
    key: 'wraps',
    label: 'Wraps & PPF Studio',
    shortLabel: 'Wraps & PPF',
    description: 'Cleanroom 3M 2080 vinyl cast films & 8-mil self-healing paint protection with 5-year warranty.',
  },
  {
    key: 'rentals',
    label: 'Exotic Fleet Rentals',
    shortLabel: 'Rentals',
    description: 'Daily & weekly Cyberbeast, Roadster Founders, and Plaid track rentals with FSD unlocked.',
  },
  {
    key: 'yield',
    label: 'TSLA & Fleet Yield',
    shortLabel: 'Stocks & Yield',
    description: 'Robotaxi autonomous yield pools, V4 Supercharger nodes & TSLA Fast-ROI stock plans.',
  },
];

export const PAID_SERVICE_ITEMS: MarketplaceServiceCatalogItem[] = [
  {
    id: 'svc-hv-battery',
    name: 'High-Voltage Battery Diagnostics & Cell Scan',
    categoryLabel: 'Certified Service',
    priceUsd: 180,
    duration: '1.5 Hours',
    description:
      'CAN-bus deep packet analysis, 96-brick cell impedance profiling, degradation curve audit & thermal loop pressure test.',
    compatibility: 'Model S / 3 / X / Y / Cybertruck (400V & 800V)',
    image: '/img-supercharger-node.jpg',
    targetTab: 'services',
  },
  {
    id: 'svc-drive-unit',
    name: 'Drive Unit & Silicon-Carbide Inverter Service',
    categoryLabel: 'Certified Service',
    priceUsd: 680,
    duration: '3.5 Hours',
    description:
      'Tri-motor & dual-motor inverter telemetry diagnostics, pyro-fuse test, oil filter swap & spline lubrication.',
    compatibility: 'Model S Plaid / Model X / Model 3 / Cybertruck',
    image: '/promo-robotaxi.jpg',
    targetTab: 'services',
  },
  {
    id: 'svc-ppf-shield',
    name: 'Ceramic Self-Healing Paint Protection Film',
    categoryLabel: 'Certified Service',
    priceUsd: 1850,
    duration: '1 Day',
    description:
      '8-mil self-healing TPU polyurethane shield applied to frontal & high-wear impact zones with hydrophobic topcoat.',
    compatibility: 'All 2020–2026 Tesla Body Panels',
    image: '/img-model3-pearl.jpg',
    targetTab: 'services',
  },
  {
    id: 'svc-aero-retrofit',
    name: 'Custom Yoke, Spoiler & Forged Rim Bay Install',
    categoryLabel: 'Certified Service',
    priceUsd: 650,
    duration: '2 Hours',
    description:
      'Factory clean-bay retrofit for heated yoke steering, dry carbon aero spoilers, caliper torque & road-force balancing.',
    compatibility: 'All Tesla Hardware Platforms',
    image: '/img-ev-hardware.jpg',
    targetTab: 'services',
  },
  {
    id: 'svc-tire-brake',
    name: 'Performance Brake Flush & Acoustic Alignment',
    categoryLabel: 'Certified Service',
    priceUsd: 380,
    duration: '1 Hour',
    description:
      'DOT 5.1 high-temp brake fluid flush, caliper pin lubrication & acoustic foam EV tire balance rotation.',
    compatibility: 'All Tesla Models & Track Packs',
    image: '/promo-cyberbeast.jpg',
    targetTab: 'services',
  },
  {
    id: 'svc-inspection-48',
    name: '48-Point Pre-Trip EV Inspection & HEPA Swap',
    categoryLabel: 'Certified Service',
    priceUsd: 195,
    duration: '1 Hour',
    description:
      'Full suspension bushing inspection, coolant specific gravity test, 16V battery health check & cabin HEPA filtration.',
    compatibility: 'Model S / 3 / X / Y / Cybertruck',
    image: '/img-cybertruck-awd.jpg',
    targetTab: 'services',
  },
];

export const PAID_WRAP_ITEMS: MarketplaceServiceCatalogItem[] = [
  {
    id: 'wrap-stealth-black',
    name: '3M 2080 Satin Stealth Black Full Wrap',
    categoryLabel: 'Wraps & PPF Studio',
    priceUsd: 2450,
    duration: '2 Days',
    description:
      'Signature deep matte-satin cast vinyl wrap with tucked jamb edges and 5-year ceramic anti-fade warranty.',
    compatibility: 'Model S, 3, X, Y, Cybertruck & Roadster',
    image: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=1200&q=80',
    targetTab: 'wraps',
  },
  {
    id: 'wrap-liquid-chrome',
    name: 'Avery Liquid Titanium Chrome Shield',
    categoryLabel: 'Wraps & PPF Studio',
    priceUsd: 2850,
    duration: '2.5 Days',
    description:
      'High-reflectivity liquid silver metallic cast wrap tailored for Cybertruck exoskeletons and Model S Plaid.',
    compatibility: 'Model S, 3, X, Y, Cybertruck',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80',
    targetTab: 'wraps',
  },
  {
    id: 'wrap-miami-cyan',
    name: 'Inozetek Supergloss Electric Miami Cyan',
    categoryLabel: 'Wraps & PPF Studio',
    priceUsd: 2650,
    duration: '2.5 Days',
    description:
      'Ultra-gloss PET liner vibrant electric cyan wrap with optical paint-like depth and UV hydrophobic sealing.',
    compatibility: 'All Tesla Models',
    image: 'https://images.unsplash.com/photo-1571127236794-81c0bbfe1ce3?auto=format&fit=crop&w=1200&q=80',
    targetTab: 'wraps',
  },
  {
    id: 'wrap-crimson-pearl',
    name: 'KPMF Iridescent Cyberpunk Crimson Wrap',
    categoryLabel: 'Wraps & PPF Studio',
    priceUsd: 2750,
    duration: '2.5 Days',
    description:
      'Dynamic pearl red color-shift cast film engineered to highlight sharp EV fenders and aerodynamic creases.',
    compatibility: 'All Tesla Models',
    image: '/promo-plaid.jpg',
    targetTab: 'wraps',
  },
  {
    id: 'wrap-forged-carbon',
    name: 'STEK DynoCarbon Forged Composite PPF',
    categoryLabel: 'Wraps & PPF Studio',
    priceUsd: 3400,
    duration: '3 Days',
    description:
      'True self-healing 8-mil urethane paint protection film infused with realistic forged carbon optical weave.',
    compatibility: 'Model S Plaid, Cybertruck, Model 3 Performance',
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1200&q=80',
    targetTab: 'wraps',
  },
];
