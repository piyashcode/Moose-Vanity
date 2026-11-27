import { BagCategory } from '../types/moose';

export const HERO_CAMPAIGN_IMAGE = '/src/assets/images/hero_moose_vanity_1795811644189.jpg';

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Sage Gathered Tote',
    url: '/src/assets/images/bag_sage_tote_1795811643471.jpg',
    backdrop: '#DCE2DC',
  },
  {
    label: 'Oxblood Vanity Case',
    url: '/src/assets/images/bag_oxblood_vanity_1795811643957.jpg',
    backdrop: '#EFECE6',
  },
  {
    label: 'Powder Sky Mini',
    url: '/src/assets/images/bag_sky_mini_1795811643990.jpg',
    backdrop: '#EAECEF',
  },
  {
    label: 'Butter Evening Pouch',
    url: '/src/assets/images/bag_butter_pouch_1795811644847.jpg',
    backdrop: '#F3EFE6',
  },
  {
    label: 'Noir Quilted Chain',
    url: '/src/assets/images/bag_noir_quilted_1795811644958.jpg',
    backdrop: '#EAE6DF',
  },
  {
    label: 'Alabaster Editorial Duo',
    url: '/src/assets/images/hero_moose_vanity_1795811644189.jpg',
    backdrop: '#EFEBE4',
  },
];

export interface SeedProductInput {
  id: string;
  name: string;
  subtitle: string;
  category: BagCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  sku: string;
  description: string;
  dimensions: string;
  capacityNote: string;
  imageUrl: string;
  backdropTint: string;
  colors: string[];
  colorHexes: string[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  active: boolean;
}

export const INITIAL_CATALOG_SEEDS: SeedProductInput[] = [
  {
    id: 'moose-magissa-vanity',
    name: 'Magissa Vanity Case',
    subtitle: 'Structured calfskin vanity trunk with brass clasp',
    category: 'Vanity Cases',
    price: 310,
    originalPrice: 360,
    stock: 14,
    sku: 'MOOSE-VAN-01',
    description:
      'Hand-finished in full-grain oxblood calfskin with an interior mirror lid, velvet-lined jewelry tray, and brushed gold clasp hardware. Designed for dressing tables and weekend escapes alike.',
    dimensions: '27 x 12 x 22 cm',
    capacityNote: 'Fits 6 full-size skincare bottles, brush roll & built-in mirror',
    imageUrl: '/src/assets/images/bag_oxblood_vanity_1795811643957.jpg',
    backdropTint: '#EFECE6',
    colors: ['Oxblood', 'Noir', 'Alabaster'],
    colorHexes: ['#4B1D24', '#181715', '#E8E2D7'],
    rating: 4.9,
    reviewCount: 42,
    featured: true,
    active: true,
  },
  {
    id: 'moose-sage-tote',
    name: 'Smooth Leather Tote',
    subtitle: 'Supple gathered silhouette built for daily elegance',
    category: 'Totes',
    price: 320,
    stock: 9,
    sku: 'MOOSE-TOT-02',
    description:
      'Tailored from butter-soft sage leather with hand-pleated gussets, twin rolled top handles, and dual zip compartments sized for cosmetics, travel organizers, and daily essentials.',
    dimensions: '32 x 15 x 23 cm',
    capacityNote: 'Fits 13" tablet, full vanity pouch, perfume & sunglasses',
    imageUrl: '/src/assets/images/bag_sage_tote_1795811643471.jpg',
    backdropTint: '#DCE2DC',
    colors: ['Sage Mist', 'Warm Taupe', 'Espresso'],
    colorHexes: ['#8FA18E', '#B8ADA1', '#3B2B24'],
    rating: 4.8,
    reviewCount: 31,
    featured: true,
    active: true,
  },
  {
    id: 'moose-sky-mini',
    name: 'Atelier Mini Vanity',
    subtitle: 'Compact top-handle vanity case in powder sky',
    category: 'Vanity Cases',
    price: 250,
    originalPrice: 290,
    stock: 6,
    sku: 'MOOSE-MIN-03',
    description:
      'Crisp pebbled calfskin framed around a rigid vanity core with polished palladium turn-lock hardware, protective metal feet, and detachable shoulder strap.',
    dimensions: '20 x 11 x 16 cm',
    capacityNote: 'Fits smartphone, compact mirror, 3 lipsticks & travel mist',
    imageUrl: '/src/assets/images/bag_sky_mini_1795811643990.jpg',
    backdropTint: '#EAECEF',
    colors: ['Powder Sky', 'Ivory', 'Slate'],
    colorHexes: ['#95B8D8', '#F2EFEA', '#3E4A59'],
    rating: 4.9,
    reviewCount: 27,
    featured: true,
    active: true,
  },
  {
    id: 'moose-evening-pouch',
    name: 'Butter Evening Pouch',
    subtitle: 'Architectural flap vanity pouch with heritage buckle',
    category: 'Mini Pouches',
    price: 225,
    stock: 11,
    sku: 'MOOSE-POU-04',
    description:
      'Crafted in warm butter-cream leather featuring a sculpted gold-plated belt clasp, removable chain drop, and satin-lined cosmetic divider.',
    dimensions: '21 x 9 x 14 cm',
    capacityNote: 'Fits evening essentials, cardholder, powder & lip gloss',
    imageUrl: '/src/assets/images/bag_butter_pouch_1795811644847.jpg',
    backdropTint: '#F3EFE6',
    colors: ['Butter Cream', 'Champagne', 'Terracotta'],
    colorHexes: ['#EAE0C8', '#D9C7A3', '#D95D41'],
    rating: 4.7,
    reviewCount: 19,
    featured: true,
    active: true,
  },
  {
    id: 'moose-noir-quilted',
    name: 'Noir Quilted Vanity',
    subtitle: 'Diamond-quilted lambskin with braided gold chain',
    category: 'Crossbody',
    price: 295,
    originalPrice: 340,
    stock: 4,
    sku: 'MOOSE-CRO-05',
    description:
      'Supple matte black diamond-quilted lambskin paired with a two-way brass zip, interior lipstick loops, and weighted crossbody chain.',
    dimensions: '22 x 8 x 15 cm',
    capacityNote: 'Fits Pro phone, 4 lipstick loops, compact & keys',
    imageUrl: '/src/assets/images/bag_noir_quilted_1795811644958.jpg',
    backdropTint: '#EAE6DF',
    colors: ['Matte Noir', 'Bordeaux'],
    colorHexes: ['#1A1918', '#5B1E28'],
    rating: 5.0,
    reviewCount: 54,
    featured: true,
    active: true,
  },
  {
    id: 'moose-travel-atelier',
    name: 'Elizabeth Vanity Duo',
    subtitle: 'Signature travel vanity set in brushed grain leather',
    category: 'Vanity Cases',
    price: 440,
    stock: 3,
    sku: 'MOOSE-DUO-06',
    description:
      'Our flagship two-piece studio set pairing a structured vanity trunk with a supple everyday organizer tote, crafted for seamless studio-to-flight transitions.',
    dimensions: '30 x 14 x 24 cm',
    capacityNote: 'Fits full weekend skincare kit + everyday tote organizer',
    imageUrl: '/src/assets/images/hero_moose_vanity_1795811644189.jpg',
    backdropTint: '#EFEBE4',
    colors: ['Oxblood & Sage', 'Noir & Ivory'],
    colorHexes: ['#5A2329', '#181715'],
    rating: 4.9,
    reviewCount: 16,
    featured: false,
    active: true,
  },
];

export const SAMPLE_CURATED_REVIEWS = [
  {
    id: 'rev-seed-1',
    productId: 'moose-magissa-vanity',
    authorName: 'Camille Laurent',
    rating: 5,
    comment:
      'The leather structure and brass clasp feel genuinely heirloom grade. Arrived with the satin dust bag and mirror tray intact.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev-seed-2',
    productId: 'moose-sage-tote',
    authorName: 'Nadia Rahman',
    rating: 5,
    comment:
      'Soft sage tone matches every neutral outfit and fits my full vanity pouch plus travel essentials without losing shape.',
    dateLabel: 'Nov 2026',
  },
  {
    id: 'rev-seed-3',
    productId: 'moose-noir-quilted',
    authorName: 'Elena Vance',
    rating: 5,
    comment:
      'Messaged Moose concierge before ordering to check chain length—got an instant reply within seconds and received it two days later.',
    dateLabel: 'Oct 2026',
  },
];
