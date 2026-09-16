"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { loyaltyConfigDoc } from "@/lib/collections";
import { LoyaltyConfig, LoyaltyTier } from "@/types/tenant";

const DEFAULT_CONFIG: LoyaltyConfig = {
  pointsPerCurrencyUnit: 1,
  tiers: [
    { name: "Bronze", minPoints: 0, benefits: ["Welcome gift"], discountPercent: 0 },
    { name: "Silver", minPoints: 500, benefits: ["5% discount"], discountPercent: 5 },
    { name: "Gold", minPoints: 1500, benefits: ["10% discount", "Priority booking"], discountPercent: 10 },
  ],
};

export default function AdminLoyaltyPage() {
  const { tenant } = useTenant();
  const [config, setConfig] = useState<LoyaltyConfig>(DEFAULT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tenant) return;
    getDoc(doc(db, loyaltyConfigDoc(tenant.id))).then((snap) => {
      if (snap.exists()) setConfig(snap.data() as LoyaltyConfig);
    });
  }, [tenant]);

  async function handleSave() {
    if (!tenant) return;
    setSaving(true);
    await setDoc(doc(db, loyaltyConfigDoc(tenant.id)), config);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  function updateTier(index: number, updated: Partial<LoyaltyTier>) {
    const tiers = config.tiers.map((t, i) => (i === index ? { ...t, ...updated } : t));
    setConfig({ ...config, tiers });
  }

  function addTier() {
    setConfig({ ...config, tiers: [...config.tiers, { name: "New Tier", minPoints: 0, benefits: [], discountPercent: 0 }] });
  }

  function removeTier(index: number) {
    setConfig({ ...config, tiers: config.tiers.filter((_, i) => i !== index) });
  }

  if (!tenant) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Loyalty Configuration ⭐</h1>

      <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-lg">Earning Rules</h2>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Points per $1 spent</label>
          <input type="number" min="0" step="0.5" value={config.pointsPerCurrencyUnit}
            onChange={(e) => setConfig({ ...config, pointsPerCurrencyUnit: parseFloat(e.target.value) || 1 })}
            className="border rounded-xl px-3 py-2 text-sm w-40" />
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg">Tiers</h2>
          <button onClick={addTier} className="text-sm text-primary hover:underline">+ Add Tier</button>
        </div>
        <div className="space-y-4">
          {config.tiers.map((tier, i) => (
            <div key={i} className="border rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div className="grid grid-cols-2 gap-3 flex-1 mr-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Tier Name</label>
                    <input type="text" value={tier.name} onChange={(e) => updateTier(i, { name: e.target.value })}
                      className="w-full border rounded-lg px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Min Points</label>
                    <input type="number" min="0" value={tier.minPoints} onChange={(e) => updateTier(i, { minPoints: parseInt(e.target.value) || 0 })}
                      className="w-full border rounded-lg px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Discount %</label>
                    <input type="number" min="0" max="100" value={tier.discountPercent} onChange={(e) => updateTier(i, { discountPercent: parseInt(e.target.value) || 0 })}
                      className="w-full border rounded-lg px-3 py-1.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Benefits (one per line)</label>
                    <textarea rows={3} value={tier.benefits.join("\n")} onChange={(e) => updateTier(i, { benefits: e.target.value.split("\n").filter(Boolean) })}
                      className="w-full border rounded-lg px-3 py-1.5 text-sm resize-none" />
                  </div>
                </div>
                <button onClick={() => removeTier(i)} className="text-red-400 hover:text-red-600 text-xs mt-1">Remove</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save Loyalty Config"}
        </button>
        {saved && <span className="text-green-600 text-sm font-medium">✓ Saved</span>}
      </div>
    </div>
  );
}
