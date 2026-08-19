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
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { TenantSettings, LandingConfig, LoyaltyConfig, ReferralConfig } from "@/types/tenant";
import { TENANTS, landingConfigDoc, loyaltyConfigDoc, referralConfigDoc } from "@/lib/collections";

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
