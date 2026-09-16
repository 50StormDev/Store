/**
 * Seed Script — creates two demo tenants with full configuration.
 *
 * Usage (requires firebase-admin):
 *   npx ts-node --project tsconfig.seed.json scripts/seed.ts
 *
 * Set GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT env vars.
 */

import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";

function resolveProjectId() {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GCLOUD_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    "kittokatsu"
  );
}

function resolveServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;

  try {
    // Support passing JSON directly in env var.
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    // Support passing a path to a JSON file in env var.
    return JSON.parse(readFileSync(raw, "utf8")) as Record<string, unknown>;
  }
}

if (!getApps().length) {
  const projectId = resolveProjectId();
  const serviceAccount = resolveServiceAccount();

  initializeApp(
    serviceAccount
      ? {
          credential: cert(serviceAccount as string | object),
          projectId,
        }
      : {
          credential: applicationDefault(),
          projectId,
        }
  );
}

const firestoreDatabaseId = process.env.FIRESTORE_DATABASE_ID || "(default)";
const db =
  firestoreDatabaseId === "(default)"
    ? getFirestore()
    : getFirestore(firestoreDatabaseId);

// ── Utilities ─────────────────────────────────────────────────────────────────

function ts() {
  return new Date().toISOString();
}

function defaultHours(closedDays: string[] = ["sunday"]): Record<string, object> {
  const days = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
  return Object.fromEntries(
    days.map((d) => [d, { open: !closedDays.includes(d), start: "09:00", end: "18:00" }])
  );
}

// ── Seed function ─────────────────────────────────────────────────────────────

async function seedTenant(tenantData: Record<string, unknown>) {
  const { services, workers, landingConfig, loyaltyConfig, referralConfig, ...tenant } = tenantData;
  const tenantId = tenant.id as string;

  // Tenant document
  await db.collection("tenants").doc(tenantId).set({
    ...tenant,
    createdAt: ts(),
    updatedAt: ts(),
  });

  // Landing config
  await db.doc(`tenants/${tenantId}/config/landing`).set(landingConfig as Record<string, unknown>);

  // Loyalty config
  await db.doc(`tenants/${tenantId}/config/loyalty`).set(loyaltyConfig as Record<string, unknown>);

  // Referral config
  await db.doc(`tenants/${tenantId}/config/referral`).set(referralConfig as Record<string, unknown>);

  // Services
  for (const svc of services as Record<string, unknown>[]) {
    await db.collection(`tenants/${tenantId}/services`).add({ ...svc, tenantId, createdAt: ts(), updatedAt: ts() });
  }

  // Workers
  for (const w of workers as Record<string, unknown>[]) {
    await db.collection(`tenants/${tenantId}/workers`).add({ ...w, tenantId, createdAt: ts(), updatedAt: ts() });
  }

  console.log(`✓ Seeded tenant: ${tenant.name} (${tenantId})`);
}

// ── Tenant 1: Barbershop ──────────────────────────────────────────────────────

const barbershop = {
  id: "barbershop-downtown",
  name: "Downtown Barbers",
  slug: "downtown-barbers",
  description: "Premium grooming experience for the modern gentleman.",
  category: "barbershop",
  phone: "+1-555-BARBER",
  email: "hello@downtownbarbers.com",
  website: "https://downtownbarbers.example.com",
  address: "123 Main Street",
  city: "New York",
  state: "NY",
  zip: "10001",
  country: "USA",
  lat: 40.7128,
  lng: -74.006,
  locationNotes: "Next to Central Park garage. Street parking available after 6pm.",
  openingHours: defaultHours(["sunday"]),
  theme: {
    primaryColor: "#1a1a2e",
    secondaryColor: "#16213e",
    accentColor: "#e94560",
    backgroundColor: "#ffffff",
    textColor: "#1a1a2e",
    fontFamily: "'Inter', sans-serif",
    logoUrl: "https://placehold.co/100x100/1a1a2e/ffffff?text=DB",
  },

  services: [
    { name: "Classic Haircut", description: "Scissor and clipper cut with neck shave.", price: 35, durationMinutes: 30, category: "Haircuts", active: true },
    { name: "Beard Trim", description: "Shape and style your beard to perfection.", price: 20, durationMinutes: 20, category: "Beard", active: true },
    { name: "Hot Shave", description: "Traditional hot towel straight-razor shave.", price: 45, durationMinutes: 40, category: "Shaving", active: true },
    { name: "Haircut + Beard", description: "Full grooming combo.", price: 50, durationMinutes: 45, category: "Combo", active: true },
    { name: "Kids Haircut", description: "Haircut for children under 12.", price: 20, durationMinutes: 20, category: "Haircuts", active: true },
    { name: "Fade", description: "Skin fade or taper fade with styling.", price: 40, durationMinutes: 35, category: "Haircuts", active: true },
  ],

  workers: [
    {
      uid: "worker-barber-001",
      name: "Marco Silva",
      email: "marco@downtownbarbers.com",
      phone: "+1-555-0101",
      role: "admin",
      bio: "Master barber with 15 years of experience.",
      whatsapp: "15550101",
      defaultAvailability: defaultHours(["sunday"]),
      active: true,
    },
    {
      uid: "worker-barber-002",
      name: "Jamal Carter",
      email: "jamal@downtownbarbers.com",
      phone: "+1-555-0102",
      role: "worker",
      bio: "Specialist in fades and modern cuts.",
      whatsapp: "15550102",
      defaultAvailability: defaultHours(["sunday", "monday"]),
      active: true,
    },
  ],

  landingConfig: {
    hero: {
      headline: "Premium Grooming for the Modern Gentleman",
      subheadline: "Expert cuts, hot shaves, and beard styling in the heart of the city.",
      ctaLabel: "Book Your Appointment",
      ctaUrl: "/login",
      backgroundImageUrl: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1920",
    },
    about: {
      title: "Our Story",
      body: "Downtown Barbers has been serving New York's finest since 2009. We combine old-school craftsmanship with modern style.",
      imageUrl: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800",
      mission: "To deliver a premium grooming experience with attention to every detail.",
      history: "Founded in 2009 by Marco Silva, a master barber trained in Lisbon and New York.",
    },
    pricingHighlights: [],
    featuredServiceIds: [],
    footerText: "© 2024 Downtown Barbers. All rights reserved.",
    metaTitle: "Downtown Barbers NYC — Premium Grooming",
    metaDescription: "Expert haircuts, hot shaves, and beard styling in Midtown Manhattan.",
  },

  loyaltyConfig: {
    pointsPerCurrencyUnit: 1,
    tiers: [
      { name: "Bronze", minPoints: 0, benefits: ["Welcome drink"], discountPercent: 0 },
      { name: "Silver", minPoints: 300, benefits: ["5% off all services", "Free beard trim on birthday"], discountPercent: 5 },
      { name: "Gold", minPoints: 1000, benefits: ["10% off all services", "Priority booking", "Free monthly consultation"], discountPercent: 10 },
      { name: "Diamond", minPoints: 3000, benefits: ["15% off all services", "VIP same-day booking", "Free monthly haircut"], discountPercent: 15 },
    ],
  },

  referralConfig: {
    enabled: true,
    discountPerReferralPercent: 20,
    maxReferralsForFullDiscount: 5,
    fullDiscountRewardType: "free_basic_service",
  },
};

// ── Tenant 2: Nail Studio ─────────────────────────────────────────────────────

const nailStudio = {
  id: "nails-glamour",
  name: "Glamour Nails",
  slug: "glamour-nails",
  description: "Where artistry meets beauty. Premium nail design studio.",
  category: "nail_studio",
  phone: "+1-555-NAILS",
  email: "hello@glamournails.com",
  website: "https://glamournails.example.com",
  address: "456 Fifth Avenue",
  city: "New York",
  state: "NY",
  zip: "10018",
  country: "USA",
  lat: 40.7549,
  lng: -73.9845,
  locationNotes: "Second floor, Suite 201. Elevator available.",
  openingHours: defaultHours(["sunday"]),
  theme: {
    primaryColor: "#d63384",
    secondaryColor: "#c2185b",
    accentColor: "#ffd700",
    backgroundColor: "#fff5f7",
    textColor: "#2d0a1e",
    fontFamily: "'Playfair Display', serif",
    logoUrl: "https://placehold.co/100x100/d63384/ffffff?text=GN",
  },

  services: [
    { name: "Basic Manicure", description: "Nail shaping, cuticle care, and polish.", price: 30, durationMinutes: 30, category: "Manicure", active: true },
    { name: "Gel Manicure", description: "Long-lasting gel polish with UV cure.", price: 50, durationMinutes: 45, category: "Manicure", active: true },
    { name: "Nail Art Design", description: "Custom nail art, patterns, or 3D designs.", price: 80, durationMinutes: 60, category: "Nail Art", active: true },
    { name: "Pedicure", description: "Foot soak, nail care, and polish.", price: 45, durationMinutes: 45, category: "Pedicure", active: true },
    { name: "Acrylic Full Set", description: "Full set of acrylic nail extensions.", price: 90, durationMinutes: 75, category: "Extensions", active: true },
    { name: "Nail Removal", description: "Safe removal of gel, acrylic, or dip powder.", price: 20, durationMinutes: 30, category: "Removal", active: true },
  ],

  workers: [
    {
      uid: "worker-nail-001",
      name: "Sofia Chen",
      email: "sofia@glamournails.com",
      phone: "+1-555-0201",
      role: "admin",
      bio: "Master nail technician and studio owner with 12 years of experience.",
      whatsapp: "15550201",
      defaultAvailability: defaultHours(["sunday"]),
      active: true,
    },
    {
      uid: "worker-nail-002",
      name: "Isabella Torres",
      email: "isabella@glamournails.com",
      phone: "+1-555-0202",
      role: "worker",
      bio: "Specialist in 3D nail art and gel extensions.",
      whatsapp: "15550202",
      defaultAvailability: defaultHours(["sunday", "monday"]),
      active: true,
    },
  ],

  landingConfig: {
    hero: {
      headline: "Where Artistry Meets Beauty",
      subheadline: "Luxury nail designs tailored to your style. Every nail tells a story.",
      ctaLabel: "Book Your Session",
      ctaUrl: "/login",
      backgroundImageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1920",
    },
    about: {
      title: "About Glamour Nails",
      body: "Glamour Nails is New York's premier destination for luxury nail art and nail care. Founded by Sofia Chen.",
      imageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800",
      mission: "To empower every client with beautiful, healthy nails that express their unique personality.",
      history: "Opened in 2015, Glamour Nails has grown into a full team of expert nail artists.",
    },
    pricingHighlights: [],
    featuredServiceIds: [],
    footerText: "© 2024 Glamour Nails. All rights reserved.",
    metaTitle: "Glamour Nails NYC — Luxury Nail Studio",
    metaDescription: "Premium nail art, manicures, pedicures, and extensions in Midtown Manhattan.",
  },

  loyaltyConfig: {
    pointsPerCurrencyUnit: 2,
    tiers: [
      { name: "Blush", minPoints: 0, benefits: ["Welcome gift bag"], discountPercent: 0 },
      { name: "Rose", minPoints: 400, benefits: ["5% off all services", "Free nail art sticker set"], discountPercent: 5 },
      { name: "Gold", minPoints: 1200, benefits: ["10% off", "Free nail art upgrade", "Priority appointment"], discountPercent: 10 },
      { name: "Diamond", minPoints: 3000, benefits: ["15% off", "Monthly free basic manicure", "VIP access"], discountPercent: 15 },
    ],
  },

  referralConfig: {
    enabled: true,
    discountPerReferralPercent: 20,
    maxReferralsForFullDiscount: 5,
    fullDiscountRewardType: "free_extra_service",
  },
};

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`🌱 Seeding ServiceStore tenants into Firestore database: ${firestoreDatabaseId}…\n`);
  await seedTenant(barbershop as unknown as Record<string, unknown>);
  await seedTenant(nailStudio as unknown as Record<string, unknown>);
  console.log("\n✅ Seed complete!");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
