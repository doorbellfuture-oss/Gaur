export type PropertyCategory =
  | 'Residential Plots'
  | 'Agricultural Land'
  | 'Commercial Shops'
  | 'High-Rise Apartments'
  | 'Studio Apartments'
  | 'Luxury Villas';

export const PROPERTY_CATEGORIES: PropertyCategory[] = [
  'Residential Plots',
  'Agricultural Land',
  'Commercial Shops',
  'High-Rise Apartments',
  'Studio Apartments',
  'Luxury Villas',
];

export type ApprovalOption =
  | 'Freehold'
  | '80C Approved'
  | 'Section 143'
  | 'RERA Approved'
  | 'Abadi Registered'
  | 'Authority Approved'
  | 'Other Approved Properties';

export const APPROVAL_OPTIONS: ApprovalOption[] = [
  'Freehold',
  '80C Approved',
  'Section 143',
  'RERA Approved',
  'Abadi Registered',
  'Authority Approved',
  'Other Approved Properties',
];

export type PaymentOption =
  | 'Self Payment'
  | 'Company Self-Finance EMI'
  | 'Bank Loan'
  | 'NBFC Finance';

export const PAYMENT_OPTIONS: PaymentOption[] = [
  'Self Payment',
  'Company Self-Finance EMI',
  'Bank Loan',
  'NBFC Finance',
];

export type EnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'Follow-up'
  | 'Site Visit Scheduled';

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Interested',
  'Follow-up',
  'Site Visit Scheduled',
];

export interface LocationItem {
  id: string;
  name: string;
  region: string;
  highlight: string;
  lat: number;
  lng: number;
  active: boolean;
}

export interface PropertyItem {
  id: string;
  title: string;
  category: PropertyCategory;
  locationId: string;
  locationName: string;
  priceLabel: string;
  minPriceLakhs: number;
  sizeSummary: string;
  bookingPercent: number;
  description: string;
  imageUrl: string;
  gallery: string[];
  approvals: ApprovalOption[];
  documentsVerified: boolean;
  paymentOptions: PaymentOption[];
  featured: boolean;
  availability: 'Available' | 'Limited Inventory' | 'Upcoming';
  createdAt: string;
}

export interface CategoryPlan {
  id: string;
  category: PropertyCategory;
  startingPriceLabel: string;
  minBookingPercent: number;
  sizeNote: string;
  imageUrl: string;
  description: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  primaryPhone: string;
  secondaryPhone: string;
  primaryWhatsApp: string;
  secondaryWhatsApp: string;
  email: string;
  address: string;
  upiId: string;
  upiPayeeName: string;
  youtubeMusicUrl: string;
  googleBusinessProfileUrl: string;
  gaMeasurementId: string;
  heroHeading: string;
  heroSubheading: string;
}

export interface PublicBootstrap {
  locations: LocationItem[];
  properties: PropertyItem[];
  categoryPlans: CategoryPlan[];
  settings: SiteSettings;
}

export interface EnquiryRecord {
  id: string;
  fullName: string;
  mobile: string;
  whatsapp: string;
  email: string;
  location: string;
  propertyType: string;
  plotSize: string;
  budget: string;
  approvalPreferences: string[];
  paymentPreference: string;
  siteVisit: string;
  message: string;
  consentGiven: boolean;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt: string;
}

export interface PaymentSubmission {
  id: string;
  payerName: string;
  mobile: string;
  amount: string;
  utrReference: string;
  propertyInterest: string;
  notes: string;
  hasReceipt: boolean;
  receiptFileName?: string;
  receiptMime?: string;
  verificationStatus: 'Pending Verification' | 'Verified by Admin' | 'Rejected';
  adminRemarks: string;
  createdAt: string;
}

export interface AssistantMessage {
  role: 'user' | 'assistant';
  text: string;
}
