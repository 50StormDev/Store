// ─── Tenant & Theme ───────────────────────────────────────────────────────────

export interface TenantTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  logoUrl: string;
}

export interface TenantSettings {
  id: string;
  name: string;
  slug: string;
  description: string;
  theme: TenantTheme;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  lat?: number;
  lng?: number;
  locationNotes?: string;
  phone: string;
  email: string;
  website?: string;
  openingHours: WeeklyHours;
  socialLinks?: { platform: string; url: string }[];
  category: string; // e.g. "barbershop" | "nail_studio" | "beauty_salon"
  createdAt: string;
  updatedAt: string;
}

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface DayHours {
  open: boolean;
  start: string; // "09:00"
  end: string; // "18:00"
}

export type WeeklyHours = Record<DayOfWeek, DayHours>;

// ─── Landing Page Config ──────────────────────────────────────────────────────

export interface HeroBlock {
  headline: string;
  subheadline: string;
  ctaLabel: string;
  ctaUrl: string;
  backgroundImageUrl?: string;
}

export interface AboutBlock {
  title: string;
  body: string;
  imageUrl?: string;
  mission?: string;
  history?: string;
}

export interface LandingConfig {
  hero: HeroBlock;
  about: AboutBlock;
  pricingHighlights: string[]; // service IDs to highlight
  featuredServiceIds: string[];
  footerText?: string;
  metaTitle?: string;
  metaDescription?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export interface Service {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  category?: string;
  tags?: string[];
  imageUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Worker ───────────────────────────────────────────────────────────────────

export interface Worker {
  id: string;
  tenantId: string;
  uid: string; // Firebase Auth UID
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role: "worker" | "admin";
  bio?: string;
  whatsapp?: string;
  defaultAvailability: WeeklyHours;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── User (Client) ────────────────────────────────────────────────────────────

export interface ClientProfile {
  id: string;
  tenantId: string;
  uid: string; // Firebase Auth UID
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  preferredWorkerId?: string;
  notificationsEnabled: boolean;
  referralCode: string;
  referredBy?: string; // referral code of who referred this client
  loyaltyPoints: number;
  loyaltyTier: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Appointment ──────────────────────────────────────────────────────────────

export type AppointmentStatus =
  | "scheduled"
  | "arrived"
  | "in_progress"
  | "completed"
  | "canceled"
  | "no_show";

export interface Appointment {
  id: string;
  tenantId: string;
  clientId: string;
  clientName: string;
  workerId: string;
  workerName: string;
  serviceIds: string[];
  serviceNames: string[];
  totalDurationMinutes: number;
  totalPrice: number;
  status: AppointmentStatus;
  scheduledAt: string; // ISO datetime
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Availability Block ───────────────────────────────────────────────────────

export interface AvailabilityException {
  id: string;
  workerId: string;
  tenantId: string;
  date: string; // "YYYY-MM-DD"
  type: "blocked" | "custom";
  start?: string; // if custom
  end?: string;
  reason?: string;
}

// ─── Receipt ──────────────────────────────────────────────────────────────────

export type PaymentMethod = "cash" | "card" | "online";

export interface ReceiptLineItem {
  serviceId: string;
  name: string;
  price: number;
}

export interface Receipt {
  id: string;
  tenantId: string;
  clientId: string;
  clientName: string;
  workerId: string;
  workerName: string;
  appointmentId?: string;
  lineItems: ReceiptLineItem[];
  subtotal: number;
  referralDiscount: number;
  loyaltyDiscount: number;
  totalDiscount: number;
  total: number;
  paymentMethod: PaymentMethod;
  loyaltyPointsEarned: number;
  createdAt: string;
}

// ─── Loyalty ──────────────────────────────────────────────────────────────────

export interface LoyaltyTier {
  name: string;
  minPoints: number;
  benefits: string[];
  discountPercent: number;
}

export interface LoyaltyConfig {
  pointsPerCurrencyUnit: number; // e.g. 1 point per $1 spent
  tiers: LoyaltyTier[];
}

export interface LoyaltyTransaction {
  id: string;
  tenantId: string;
  clientId: string;
  type: "earned" | "redeemed";
  points: number;
  description: string;
  receiptId?: string;
  createdAt: string;
}

// ─── Referral ─────────────────────────────────────────────────────────────────

export interface ReferralConfig {
  enabled: boolean;
  discountPerReferralPercent: number; // e.g. 20
  maxReferralsForFullDiscount: number; // e.g. 5
  fullDiscountRewardType: "free_basic_service" | "free_extra_service";
}

export interface ReferralRecord {
  id: string;
  tenantId: string;
  referrerId: string;
  referredClientId: string;
  referredClientName: string;
  status: "pending" | "qualified"; // qualified after first purchase
  discountApplied: boolean;
  createdAt: string;
  qualifiedAt?: string;
}

// ─── NFC Tag ──────────────────────────────────────────────────────────────────

export type NfcTagType = "client" | "worker" | "promo" | "store";

export interface NfcTag {
  id: string;
  tenantId: string;
  type: NfcTagType;
  targetId: string; // clientId, workerId, promoId, or tenantId
  label: string;
  payload: string; // e.g. "tenantId:userId"
  url: string;
  active: boolean;
  createdAt: string;
}

// ─── User Role ────────────────────────────────────────────────────────────────

export type UserRole = "client" | "worker" | "admin";

export interface UserRoleClaim {
  role: UserRole;
  tenantId: string;
}
