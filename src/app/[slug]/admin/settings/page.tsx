"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { tenantDoc } from "@/lib/collections";
import { TenantSettings, WeeklyHours, DayOfWeek } from "@/types/tenant";

const DAYS: DayOfWeek[] = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];

export default function AdminSettingsPage() {
  const { tenant } = useTenant();
  const [settings, setSettings] = useState<Partial<TenantSettings>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tenant) setSettings(tenant);
  }, [tenant]);

  async function handleSave() {
    if (!tenant) return;
    try {
      setSaving(true);
      setError(null);
      await setDoc(doc(db, tenantDoc(tenant.id)), { ...settings, updatedAt: new Date().toISOString() }, { merge: true });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("You do not have permission to save store settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!tenant || !settings.theme) return null;

  const hours = settings.openingHours ?? tenant.openingHours;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Store Settings ⚙️</h1>
      {error && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">{error}</p>}

      <Section title="Basic Info">
        <Field label="Store Name" value={settings.name ?? ""} onChange={(v) => setSettings({ ...settings, name: v })} />
        <Field label="Slug (URL)" value={settings.slug ?? ""} onChange={(v) => setSettings({ ...settings, slug: v })} />
        <Field label="Description" value={settings.description ?? ""} onChange={(v) => setSettings({ ...settings, description: v })} textarea />
        <Field label="Category" value={settings.category ?? ""} onChange={(v) => setSettings({ ...settings, category: v })} placeholder="e.g. barbershop, nail_studio" />
        <Field label="Phone" value={settings.phone ?? ""} onChange={(v) => setSettings({ ...settings, phone: v })} />
        <Field label="Email" value={settings.email ?? ""} onChange={(v) => setSettings({ ...settings, email: v })} />
        <Field label="Website" value={settings.website ?? ""} onChange={(v) => setSettings({ ...settings, website: v })} />
      </Section>

      <Section title="Location">
        <Field label="Address" value={settings.address ?? ""} onChange={(v) => setSettings({ ...settings, address: v })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="City" value={settings.city ?? ""} onChange={(v) => setSettings({ ...settings, city: v })} />
          <Field label="State" value={settings.state ?? ""} onChange={(v) => setSettings({ ...settings, state: v })} />
          <Field label="ZIP" value={settings.zip ?? ""} onChange={(v) => setSettings({ ...settings, zip: v })} />
          <Field label="Country" value={settings.country ?? ""} onChange={(v) => setSettings({ ...settings, country: v })} />
        </div>
        <Field label="Location Notes" value={settings.locationNotes ?? ""} onChange={(v) => setSettings({ ...settings, locationNotes: v })} textarea />
      </Section>

      <Section title="Theme">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {([
            ["primaryColor","Primary Color"],
            ["secondaryColor","Secondary Color"],
            ["accentColor","Accent Color"],
            ["backgroundColor","Background"],
            ["textColor","Text Color"],
          ] as [keyof typeof settings.theme, string][]).map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
              <div className="flex items-center gap-2">
                <input type="color" value={(settings.theme as unknown as Record<string,string>)[key] ?? "#000000"}
                  onChange={(e) => setSettings({ ...settings, theme: { ...settings.theme!, [key]: e.target.value } })}
                  className="w-10 h-10 rounded-lg border cursor-pointer" />
                <span className="text-xs font-mono">{(settings.theme as unknown as Record<string,string>)[key]}</span>
              </div>
            </div>
          ))}
        </div>
        <Field label="Logo URL" value={settings.theme.logoUrl ?? ""} onChange={(v) => setSettings({ ...settings, theme: { ...settings.theme!, logoUrl: v } })} />
        <Field label="Font Family" value={settings.theme.fontFamily ?? ""} onChange={(v) => setSettings({ ...settings, theme: { ...settings.theme!, fontFamily: v } })} placeholder="e.g. 'Roboto', sans-serif" />
      </Section>

      <Section title="Opening Hours">
        <div className="space-y-3">
          {DAYS.map((day) => {
            const h = hours[day] ?? { open: false, start: "09:00", end: "18:00" };
            return (
              <div key={day} className="flex items-center gap-3 flex-wrap">
                <span className="capitalize w-24 text-sm font-medium">{day}</span>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={h.open}
                    onChange={(e) => setSettings({ ...settings, openingHours: { ...hours, [day]: { ...h, open: e.target.checked } } })}
                    className="accent-primary" />
                  Open
                </label>
                {h.open && (
                  <>
                    <input type="time" value={h.start}
                      onChange={(e) => setSettings({ ...settings, openingHours: { ...hours, [day]: { ...h, start: e.target.value } } })}
                      className="border rounded-lg px-2 py-1 text-sm" />
                    <span className="text-gray-400 text-sm">to</span>
                    <input type="time" value={h.end}
                      onChange={(e) => setSettings({ ...settings, openingHours: { ...hours, [day]: { ...h, end: e.target.value } } })}
                      className="border rounded-lg px-2 py-1 text-sm" />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      <div className="flex items-center gap-4">
        <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save Settings"}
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

function Field({ label, value, onChange, textarea, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; textarea?: boolean; placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={placeholder}
          className="w-full border rounded-xl px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary" />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          className="w-full border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
      )}
    </div>
  );
}
