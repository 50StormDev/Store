"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { landingConfigDoc } from "@/lib/collections";
import { LandingConfig } from "@/types/tenant";

const DEFAULT: LandingConfig = {
  hero: { headline: "", subheadline: "", ctaLabel: "Book Now", ctaUrl: "", backgroundImageUrl: "" },
  about: { title: "", body: "", imageUrl: "", mission: "", history: "" },
  pricingHighlights: [],
  featuredServiceIds: [],
  footerText: "",
  metaTitle: "",
  metaDescription: "",
};

export default function AdminLandingPage() {
  const { tenant } = useTenant();
  const [config, setConfig] = useState<LandingConfig>(DEFAULT);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenant) return;
    const load = async () => {
      try {
        setError(null);
        const snap = await getDoc(doc(db, landingConfigDoc(tenant.id)));
        if (snap.exists()) setConfig(snap.data() as LandingConfig);
      } catch {
        setError("You do not have permission to load landing settings.");
      }
    };
    load();
  }, [tenant]);

  async function handleSave() {
    if (!tenant) return;
    try {
      setSaving(true);
      setError(null);
      await setDoc(doc(db, landingConfigDoc(tenant.id)), config);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("You do not have permission to save landing settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!tenant) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Landing Page Editor 🏠</h1>
      {error && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">{error}</p>}

      <Section title="Hero Section">
        <Field label="Headline" value={config.hero.headline} onChange={(v) => setConfig({ ...config, hero: { ...config.hero, headline: v } })} />
        <Field label="Subheadline" value={config.hero.subheadline} onChange={(v) => setConfig({ ...config, hero: { ...config.hero, subheadline: v } })} />
        <Field label="CTA Button Label" value={config.hero.ctaLabel} onChange={(v) => setConfig({ ...config, hero: { ...config.hero, ctaLabel: v } })} />
        <Field label="Background Image URL" value={config.hero.backgroundImageUrl ?? ""} onChange={(v) => setConfig({ ...config, hero: { ...config.hero, backgroundImageUrl: v } })} />
      </Section>

      <Section title="About Block">
        <Field label="Title" value={config.about.title} onChange={(v) => setConfig({ ...config, about: { ...config.about, title: v } })} />
        <Field label="Body" value={config.about.body} onChange={(v) => setConfig({ ...config, about: { ...config.about, body: v } })} textarea />
        <Field label="Image URL" value={config.about.imageUrl ?? ""} onChange={(v) => setConfig({ ...config, about: { ...config.about, imageUrl: v } })} />
        <Field label="Mission" value={config.about.mission ?? ""} onChange={(v) => setConfig({ ...config, about: { ...config.about, mission: v } })} textarea />
        <Field label="History" value={config.about.history ?? ""} onChange={(v) => setConfig({ ...config, about: { ...config.about, history: v } })} textarea />
      </Section>

      <Section title="SEO / Meta">
        <Field label="Meta Title" value={config.metaTitle ?? ""} onChange={(v) => setConfig({ ...config, metaTitle: v })} />
        <Field label="Meta Description" value={config.metaDescription ?? ""} onChange={(v) => setConfig({ ...config, metaDescription: v })} textarea />
      </Section>

      <Section title="Footer">
        <Field label="Footer Text" value={config.footerText ?? ""} onChange={(v) => setConfig({ ...config, footerText: v })} />
      </Section>

      <Section title="Featured Service IDs (comma-separated)">
        <Field label="Service IDs" value={config.featuredServiceIds.join(",")} onChange={(v) => setConfig({ ...config, featuredServiceIds: v.split(",").map((s) => s.trim()).filter(Boolean) })} />
      </Section>

      <div className="flex items-center gap-4">
        <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save Changes"}
        </button>
        {saved && <span className="text-green-600 text-sm font-medium">✓ Saved</span>}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
      <h2 className="font-bold text-lg">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, textarea }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className="w-full border rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
      )}
    </div>
  );
}
