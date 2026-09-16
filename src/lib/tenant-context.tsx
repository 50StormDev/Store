/**
 * Tenant context – resolves the current tenant from the URL slug.
 * Routes are structured as: /[slug]/...
 */
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { TenantSettings, LandingConfig, LoyaltyConfig, ReferralConfig } from "@/types/tenant";
import { TENANTS, landingConfigDoc, loyaltyConfigDoc, referralConfigDoc } from "@/lib/collections";

const useMockDesignMode =
  process.env.NEXT_PUBLIC_DISABLE_FIREBASE === "true";

const mockTenants: Record<string, TenantSettings> = {
  "downtown-barbers": {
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
    openingHours: {
      monday: { open: true, start: "09:00", end: "18:00" },
      tuesday: { open: true, start: "09:00", end: "18:00" },
      wednesday: { open: true, start: "09:00", end: "18:00" },
      thursday: { open: true, start: "09:00", end: "18:00" },
      friday: { open: true, start: "09:00", end: "18:00" },
      saturday: { open: true, start: "09:00", end: "18:00" },
      sunday: { open: false, start: "09:00", end: "18:00" },
    },
    theme: {
      primaryColor: "#1a1a2e",
      secondaryColor: "#16213e",
      accentColor: "#e94560",
      backgroundColor: "#ffffff",
      textColor: "#1a1a2e",
      fontFamily: "'Inter', sans-serif",
      logoUrl: "https://placehold.co/100x100.png?text=DB&font=roboto",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  "glamour-nails": {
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
    openingHours: {
      monday: { open: true, start: "09:00", end: "18:00" },
      tuesday: { open: true, start: "09:00", end: "18:00" },
      wednesday: { open: true, start: "09:00", end: "18:00" },
      thursday: { open: true, start: "09:00", end: "18:00" },
      friday: { open: true, start: "09:00", end: "18:00" },
      saturday: { open: true, start: "09:00", end: "18:00" },
      sunday: { open: false, start: "09:00", end: "18:00" },
    },
    theme: {
      primaryColor: "#d63384",
      secondaryColor: "#c2185b",
      accentColor: "#ffd700",
      backgroundColor: "#fff5f7",
      textColor: "#2d0a1e",
      fontFamily: "'Playfair Display', serif",
      logoUrl: "https://placehold.co/100x100.png?text=GN&font=roboto",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
};

const mockLandingConfigs: Record<string, LandingConfig> = {
  "downtown-barbers": {
    hero: {
      headline: "Premium Grooming for the Modern Gentleman",
      subheadline:
        "Expert cuts, hot shaves, and beard styling in the heart of the city.",
      ctaLabel: "Book Your Appointment",
      ctaUrl: "/login",
      backgroundImageUrl:
        "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1920",
    },
    about: {
      title: "Our Story",
      body: "Downtown Barbers has been serving New York's finest since 2009.",
      imageUrl:
        "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800",
    },
    pricingHighlights: [],
    featuredServiceIds: [],
    footerText: "© 2026 Downtown Barbers. All rights reserved.",
  },
  "glamour-nails": {
    hero: {
      headline: "Where Artistry Meets Beauty",
      subheadline:
        "Luxury nail designs tailored to your style. Every nail tells a story.",
      ctaLabel: "Book Your Session",
      ctaUrl: "/login",
      backgroundImageUrl:
        "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=1920",
    },
    about: {
      title: "About Glamour Nails",
      body: "A premium destination for manicures, art, and extensions.",
      imageUrl:
        "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800",
    },
    pricingHighlights: [],
    featuredServiceIds: [],
    footerText: "© 2026 Glamour Nails. All rights reserved.",
  },
};

interface TenantContextValue {
  tenant: TenantSettings | null;
  landingConfig: LandingConfig | null;
  loyaltyConfig: LoyaltyConfig | null;
  referralConfig: ReferralConfig | null;
  loading: boolean;
  error: string | null;
}

const TenantContext = createContext<TenantContextValue>({
  tenant: null,
  landingConfig: null,
  loyaltyConfig: null,
  referralConfig: null,
  loading: true,
  error: null,
});

export function TenantProvider({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const [tenant, setTenant] = useState<TenantSettings | null>(null);
  const [landingConfig, setLandingConfig] = useState<LandingConfig | null>(null);
  const [loyaltyConfig, setLoyaltyConfig] = useState<LoyaltyConfig | null>(null);
  const [referralConfig, setReferralConfig] = useState<ReferralConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTenant = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (useMockDesignMode) {
        const mockTenant = mockTenants[slug] ?? null;
        if (!mockTenant) {
          setError(`Tenant "${slug}" not found.`);
          return;
        }

        setTenant(mockTenant);
        setLandingConfig(mockLandingConfigs[slug] ?? null);
        setLoyaltyConfig(null);
        setReferralConfig(null);
        applyTheme(mockTenant);
        return;
      }

      const { collection, query, where, getDocs, doc, getDoc } = await import(
        "firebase/firestore"
      );
      const { db } = await import("@/lib/firebase");

      // Find tenant by slug
      const tenantsRef = collection(db, TENANTS);
      const q = query(tenantsRef, where("slug", "==", slug));
      const snap = await getDocs(q);

      if (snap.empty) {
        setError(`Tenant "${slug}" not found.`);
        return;
      }

      const tenantData = { id: snap.docs[0].id, ...snap.docs[0].data() } as TenantSettings;
      setTenant(tenantData);

      // Apply theme CSS variables
      applyTheme(tenantData);

      // Load sub-configs in parallel
      const [landingSnap, loyaltySnap, referralSnap] = await Promise.all([
        getDoc(doc(db, landingConfigDoc(tenantData.id))),
        getDoc(doc(db, loyaltyConfigDoc(tenantData.id))),
        getDoc(doc(db, referralConfigDoc(tenantData.id))),
      ]);

      if (landingSnap.exists()) setLandingConfig(landingSnap.data() as LandingConfig);
      if (loyaltySnap.exists()) setLoyaltyConfig(loyaltySnap.data() as LoyaltyConfig);
      if (referralSnap.exists()) setReferralConfig(referralSnap.data() as ReferralConfig);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadTenant();
  }, [loadTenant]);

  return (
    <TenantContext.Provider value={{ tenant, landingConfig, loyaltyConfig, referralConfig, loading, error }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  return useContext(TenantContext);
}

function applyTheme(tenant: TenantSettings) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const t = tenant.theme;
  root.style.setProperty("--color-primary", t.primaryColor);
  root.style.setProperty("--color-secondary", t.secondaryColor);
  root.style.setProperty("--color-accent", t.accentColor);
  root.style.setProperty("--color-background", t.backgroundColor);
  root.style.setProperty("--color-text", t.textColor);
  if (t.fontFamily) {
    root.style.setProperty("--font-family", t.fontFamily);
  }
}
