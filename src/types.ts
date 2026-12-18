export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'portfolio'
  | 'blog'
  | 'contact'
  | 'gifting'
  | 'downloads'
  | 'booking';

export type PortfolioCategory =
  | 'All'
  | 'Corporate & MICE'
  | 'Brand Launches'
  | 'Concerts & Live Shows'
  | 'Cultural & Heritage';

export type GiftingCategory =
  | 'All'
  | 'Executive Hampers'
  | 'Eco-Friendly'
  | 'Festive & VIP'
  | 'Branded Merchandise';

export interface GiftingCollection {
  id: string;
  title: string;
  category: Exclude<GiftingCategory, 'All'>;
  moq: string;
  leadTime: string;
  image: string;
  summary: string;
  includedItems: string[];
  customizationOptions: string;
}

export type ReportBookCategory =
  | 'All'
  | 'Company Brochure'
  | 'Event Report Books'
  | 'MICE & Services';

export interface ReportBook {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ReportBookCategory, 'All'>;
  pages: number;
  fileSize: string;
  edition: string;
  coverImage: string;
  pdfUrl: string;
  fileName: string;
  summary: string;
  contents: string[];
}

export interface PortfolioProject {
  id: string;
  slug?: string;
  title: string;
  category: Exclude<PortfolioCategory, 'All'>;
  location: string;
  date: string;
  guests: string;
  image: string;
  summary: string;
  challenge: string;
  execution: string;
  servicesExecuted?: string[];
  metrics: {
    label: string;
    value: string;
  }[];
  technicalSpecs: string[];
  clientName: string;
  featured?: boolean;
  gallery?: string[];
  videoHighlight?: {
    duration: string;
    label: string;
    poster?: string;
  };
}

export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  organization: string;
  eventTitle: string;
  outcomeMetric: string;
  rating: string;
}

export interface EmailConfirmation {
  messageId: string;
  reference: string;
  to: string;
  from: string;
  subject: string;
  sentAt: string;
  slaWindow: string;
  textBody: string;
}

export interface BookingRecord {
  reference: string;
  clientName: string;
  email: string;
  phone: string;
  organization: string;
  eventType: string;
  preferredDate: string;
  timeSlot: string;
  guestCount: number;
  budgetTier: string;
  venuePreference: string;
  notes: string;
  status: 'Confirmed' | 'Pending Review';
  createdAt: string;
}

export interface BookingPrefill {
  eventType?: string;
  venuePreference?: string;
  notes?: string;
}

export interface ContactPrefill {
  inquiryType?: string;
  eventLocation?: string;
  message?: string;
}
