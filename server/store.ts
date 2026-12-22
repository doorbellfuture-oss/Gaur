import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CategoryPlan,
  EnquiryRecord,
  LocationItem,
  PaymentSubmission,
  PropertyItem,
  SiteSettings,
} from '../src/types.ts';

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

export interface DatabaseSchema {
  locations: LocationItem[];
  properties: PropertyItem[];
  categoryPlans: CategoryPlan[];
  settings: SiteSettings;
  enquiries: EnquiryRecord[];
  payments: PaymentSubmission[];
  adminAuth: AdminAuthRecord | null;
}

export const DATA_DIR = path.resolve(process.cwd(), '.data');
export const RECEIPTS_DIR = path.resolve(DATA_DIR, 'receipts');
export const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

// Image asset paths returned by generate_image (never import .jpg in server code)
const IMG_PLOTS = '/src/assets/images/cat_residential_plots_1797956354857.jpg';
const IMG_AGRI = '/src/assets/images/cat_agricultural_land_1797956355365.jpg';
const IMG_COMMERCIAL = '/src/assets/images/cat_commercial_shops_1797956354996.jpg';
const IMG_HIGHRISE = '/src/assets/images/cat_highrise_apartments_1797956357608.jpg';
const IMG_STUDIO = '/src/assets/images/cat_studio_apartments_1797956357707.jpg';
const IMG_VILLA = '/src/assets/images/cat_luxury_villas_1797956357781.jpg';

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function createSeedDatabase(): DatabaseSchema {
  const locations: LocationItem[] = [
    {
      id: 'greater-noida',
      name: 'Greater Noida',
      region: 'Uttar Pradesh · NCR',
      highlight: 'Planned sectors, wide expressways, IT hubs, and plotted communities.',
      lat: 28.4744,
      lng: 77.504,
      active: true,
    },
    {
      id: 'noida',
      name: 'Noida',
      region: 'Uttar Pradesh · NCR',
      highlight: 'Established residential corridors, commercial high-streets, and metro access.',
      lat: 28.5355,
      lng: 77.391,
      active: true,
    },
    {
      id: 'jewar',
      name: 'Jewar',
      region: 'Yamuna Expressway · NCR',
      highlight: 'Growth belt surrounding the upcoming Noida International Airport corridor.',
      lat: 28.128,
      lng: 77.558,
      active: true,
    },
    {
      id: 'tappal',
      name: 'Tappal',
      region: 'Aligarh · Yamuna Belt',
      highlight: 'Emerging residential plot and investment zone linked via Yamuna Expressway.',
      lat: 28.0405,
      lng: 77.5712,
      active: true,
    },
    {
      id: 'vrindavan',
      name: 'Vrindavan',
      region: 'Mathura · Uttar Pradesh',
      highlight: 'Spiritual township destination ideal for second homes, studios, and plots.',
      lat: 27.565,
      lng: 77.6593,
      active: true,
    },
    {
      id: 'chhata-goverdhan-road',
      name: 'Chhata – Goverdhan Road',
      region: 'Mathura · Uttar Pradesh',
      highlight: 'Strategic road corridor linking NH-19 to Goverdhan with land & plotted options.',
      lat: 27.717,
      lng: 77.498,
      active: true,
    },
    {
      id: 'biharigarh-saharanpur',
      name: 'Biharigarh, Saharanpur',
      region: 'Saharanpur · NH-307 Belt',
      highlight: 'Foothill gateway toward Dehradun suited for farmhouses and agricultural holdings.',
      lat: 30.118,
      lng: 77.813,
      active: true,
    },
    {
      id: 'dehradun',
      name: 'Dehradun',
      region: 'Uttarakhand',
      highlight: 'Scenic valley residences, studio suites, and boutique villa investments.',
      lat: 30.3165,
      lng: 78.0322,
      active: true,
    },
    {
      id: 'ghaziabad',
      name: 'Ghaziabad',
      region: 'Uttar Pradesh · NCR',
      highlight: 'High-density NCR catchment supporting retail shops and residential apartments.',
      lat: 28.6692,
      lng: 77.4538,
      active: true,
    },
    {
      id: 'gurugram-sohna',
      name: 'Gurugram – Sohna (South Gurugram)',
      region: 'Haryana · NCR',
      highlight: 'Elevated Aravalli corridor with luxury villas, high-rises, and commercial plazas.',
      lat: 28.2487,
      lng: 77.0649,
      active: true,
    },
  ];

  const categoryPlans: CategoryPlan[] = [
    {
      id: 'plan-plots',
      category: 'Residential Plots',
      startingPriceLabel: '₹15 Lakh+',
      minBookingPercent: 30,
      sizeNote: '50, 100, 150, 200 sq yd & above',
      imageUrl: IMG_PLOTS,
      description: 'Gated plotted developments with wide internal roads, green belts, and clear plot demarcations across fast-growing NCR and Yamuna Expressway belts.',
    },
    {
      id: 'plan-agri',
      category: 'Agricultural Land',
      startingPriceLabel: 'Custom Advisory',
      minBookingPercent: 30,
      sizeNote: 'Minimum 1,200 Gaj & above',
      imageUrl: IMG_AGRI,
      description: 'Expansive fertile land parcels and farmhouse-ready tracts along foothill and highway corridors for long-term wealth preservation.',
    },
    {
      id: 'plan-commercial',
      category: 'Commercial Shops',
      startingPriceLabel: '₹30 Lakh+',
      minBookingPercent: 70,
      sizeNote: 'Retail showrooms & high-street units',
      imageUrl: IMG_COMMERCIAL,
      description: 'Double-height retail spaces and neighborhood shopping units placed in active residential catchments with strong rental potential.',
    },
    {
      id: 'plan-highrise',
      category: 'High-Rise Apartments',
      startingPriceLabel: '₹1 Crore+',
      minBookingPercent: 50,
      sizeNote: '2, 3 & 4 BHK sky residences',
      imageUrl: IMG_HIGHRISE,
      description: 'Modern residential towers featuring podium gardens, clubhouses, security systems, and panoramic city skylines.',
    },
    {
      id: 'plan-studio',
      category: 'Studio Apartments',
      startingPriceLabel: '₹50 Lakh+',
      minBookingPercent: 50,
      sizeNote: 'Compact executive & serviced suites',
      imageUrl: IMG_STUDIO,
      description: 'Efficiently planned turnkey studio apartments ideal for working professionals, frequent travelers, and yield-focused investors.',
    },
    {
      id: 'plan-villas',
      category: 'Luxury Villas',
      startingPriceLabel: '₹50 Lakh+',
      minBookingPercent: 60,
      sizeNote: 'Gated duplex & independent estates',
      imageUrl: IMG_VILLA,
      description: 'Architectural villas offering private lawns, contemporary facades, and serene community living away from city congestion.',
    },
  ];

  const properties: PropertyItem[] = [
    {
      id: 'prop-gn-plots',
      title: 'Greater Noida Plotted Enclave',
      category: 'Residential Plots',
      locationId: 'greater-noida',
      locationName: 'Greater Noida',
      priceLabel: '₹15 Lakh+',
      minPriceLakhs: 15,
      sizeSummary: '50, 100, 150, 200 sq yd+',
      bookingPercent: 30,
      description: 'Curated residential plot options in Greater Noida featuring wide approach roads, landscaped parks, and flexible plot dimensions suited for custom homes or land banking. Individual project legal documents are shared and reviewed prior to booking.',
      imageUrl: IMG_PLOTS,
      gallery: [IMG_PLOTS, IMG_VILLA, IMG_AGRI],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Company Self-Finance EMI', 'Bank Loan', 'NBFC Finance'],
      featured: true,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-jewar-corridor',
      title: 'Jewar & Tappal Growth Plots',
      category: 'Residential Plots',
      locationId: 'jewar',
      locationName: 'Jewar',
      priceLabel: '₹15 Lakh+',
      minPriceLakhs: 15,
      sizeSummary: '100, 150, 200 sq yd+',
      bookingPercent: 30,
      description: 'Strategic plotted parcels near the Yamuna Expressway connecting Jewar and Tappal. Designed for medium-to-long-term investors tracking regional infrastructure growth. Exact approvals vary by parcel and are shared after document review.',
      imageUrl: IMG_PLOTS,
      gallery: [IMG_PLOTS, IMG_AGRI],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Company Self-Finance EMI'],
      featured: true,
      availability: 'Limited Inventory',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-biharigarh-agri',
      title: 'Biharigarh Foothill Land Parcels',
      category: 'Agricultural Land',
      locationId: 'biharigarh-saharanpur',
      locationName: 'Biharigarh, Saharanpur',
      priceLabel: 'On Request (Min 1,200 Gaj)',
      minPriceLakhs: 18,
      sizeSummary: '1,200 Gaj & above',
      bookingPercent: 30,
      description: 'Open green agricultural tracts on the Saharanpur–Dehradun corridor suitable for organic farming, orchards, or long-term land investment. Minimum parcel size starts at 1,200 Gaj with direct consultation on land-use records.',
      imageUrl: IMG_AGRI,
      gallery: [IMG_AGRI, IMG_PLOTS],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Company Self-Finance EMI'],
      featured: true,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-ghaziabad-commercial',
      title: 'Ghaziabad & Noida Retail Arcade',
      category: 'Commercial Shops',
      locationId: 'ghaziabad',
      locationName: 'Ghaziabad',
      priceLabel: '₹30 Lakh+',
      minPriceLakhs: 30,
      sizeSummary: 'Ground & First Floor Units',
      bookingPercent: 70,
      description: 'High-visibility commercial retail shops positioned along bustling residential avenues in Ghaziabad and Noida. Suitable for retail outlets, clinics, offices, and leasing investors.',
      imageUrl: IMG_COMMERCIAL,
      gallery: [IMG_COMMERCIAL, IMG_HIGHRISE],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Bank Loan', 'NBFC Finance'],
      featured: true,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-noida-highrise',
      title: 'Noida Skyline High-Rise Residences',
      category: 'High-Rise Apartments',
      locationId: 'noida',
      locationName: 'Noida',
      priceLabel: '₹1 Crore+',
      minPriceLakhs: 100,
      sizeSummary: '3 & 4 BHK Tower Units',
      bookingPercent: 50,
      description: 'Contemporary high-rise apartments with expansive balconies, landscaped podium spaces, fitness facilities, and metro connectivity across prime Noida sectors.',
      imageUrl: IMG_HIGHRISE,
      gallery: [IMG_HIGHRISE, IMG_STUDIO, IMG_VILLA],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Bank Loan', 'NBFC Finance'],
      featured: true,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-vrindavan-studio',
      title: 'Vrindavan & Dehradun Studio Suites',
      category: 'Studio Apartments',
      locationId: 'vrindavan',
      locationName: 'Vrindavan',
      priceLabel: '₹50 Lakh+',
      minPriceLakhs: 50,
      sizeSummary: 'Executive Furnished Layouts',
      bookingPercent: 50,
      description: 'Well-appointed studio apartments suited for spiritual retreats in Vrindavan or valley stays in Dehradun, offering compact maintenance and strong seasonal demand.',
      imageUrl: IMG_STUDIO,
      gallery: [IMG_STUDIO, IMG_HIGHRISE],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Company Self-Finance EMI', 'Bank Loan'],
      featured: true,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-sohna-villas',
      title: 'South Gurugram Aravalli Villas',
      category: 'Luxury Villas',
      locationId: 'gurugram-sohna',
      locationName: 'Gurugram – Sohna (South Gurugram)',
      priceLabel: '₹50 Lakh+',
      minPriceLakhs: 50,
      sizeSummary: 'Independent & Duplex Villas',
      bookingPercent: 60,
      description: 'Serene gated villa living along the Gurugram–Sohna corridor combining contemporary stone-and-glass architecture with open green surroundings and effortless highway access.',
      imageUrl: IMG_VILLA,
      gallery: [IMG_VILLA, IMG_PLOTS, IMG_STUDIO],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Bank Loan', 'NBFC Finance'],
      featured: true,
      availability: 'Limited Inventory',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'prop-chhata-land',
      title: 'Chhata – Goverdhan Road Estates',
      category: 'Agricultural Land',
      locationId: 'chhata-goverdhan-road',
      locationName: 'Chhata – Goverdhan Road',
      priceLabel: '₹15 Lakh+ (Plot) / Min 1,200 Gaj (Agri)',
      minPriceLakhs: 15,
      sizeSummary: '1,200 Gaj+ Farm & Investment Land',
      bookingPercent: 30,
      description: 'Well-connected land options positioned along the Chhata–Goverdhan Road belt serving long-term investors and farmhouse buyers. Legal category confirmation provided per individual khasra/plot.',
      imageUrl: IMG_AGRI,
      gallery: [IMG_AGRI, IMG_PLOTS],
      approvals: [],
      documentsVerified: false,
      paymentOptions: ['Self Payment', 'Company Self-Finance EMI'],
      featured: false,
      availability: 'Available',
      createdAt: new Date().toISOString(),
    },
  ];

  const settings: SiteSettings = {
    brandName: 'DOOR BELL',
    tagline: 'Your Property. Your Investment. Your Future.',
    primaryPhone: '9718087042',
    secondaryPhone: '8800997305',
    primaryWhatsApp: '919718087042',
    secondaryWhatsApp: '918800997305',
    email: 'doorbellfuture@gmail.com',
    address: 'Delhi – 110025, India',
    upiId: '8800997305@idfcfirst',
    upiPayeeName: 'DOOR BELL',
    youtubeMusicUrl: 'https://youtu.be/vPvIxwh9N2w?si=6EMmSJ9DjdEi3w-E',
    googleBusinessProfileUrl: '',
    gaMeasurementId: '',
    heroHeading: 'Curated Real Estate Across Delhi NCR & Uttarakhand',
    heroSubheading:
      'Smart property consulting for residential plots, agricultural land, commercial retail, apartments, and luxury villas — backed by transparent advisory and site-verified guidance.',
  };

  return {
    locations,
    properties,
    categoryPlans,
    settings,
    enquiries: [],
    payments: [],
    adminAuth: null,
  };
}

let cachedDb: DatabaseSchema | null = null;

export function readDatabase(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createSeedDatabase();
    writeDatabase(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const seed = createSeedDatabase();
    cachedDb = {
      locations: Array.isArray(parsed.locations) ? parsed.locations : seed.locations,
      properties: Array.isArray(parsed.properties) ? parsed.properties : seed.properties,
      categoryPlans: Array.isArray(parsed.categoryPlans) ? parsed.categoryPlans : seed.categoryPlans,
      settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      adminAuth: parsed.adminAuth ?? null,
    };
    return cachedDb;
  } catch {
    const fallback = createSeedDatabase();
    writeDatabase(fallback);
    return fallback;
  }
}

export function writeDatabase(db: DatabaseSchema): void {
  ensureDirs();
  const tempPath = path.resolve(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
  cachedDb = db;
}

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, record: AdminAuthRecord): boolean {
  const computed = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

export function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function detectImageExtension(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

export function resolveSafeChildPath(baseDir: string, fileName: string): string | null {
  const safeBase = path.basename(fileName);
  const resolved = path.resolve(baseDir, safeBase);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}
