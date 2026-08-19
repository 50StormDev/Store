"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { referralConfigDoc } from "@/lib/collections";
import { ReferralConfig } from "@/types/tenant";

const DEFAULT: ReferralConfig = {
  enabled: true,
  discountPerReferralPercent: 20,
  maxReferralsForFullDiscount: 5,
  fullDiscountRewardType: "free_basic_service",
};

export default function AdminReferralsPage() {
  const { tenant } = useTenant();
  const [config, setConfig] = useState<ReferralConfig>(DEFAULT);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!tenant) return;
    getDoc(doc(db, referralConfigDoc(tenant.id))).then((snap) => {
      if (snap.exists()) setConfig(snap.data() as ReferralConfig);
    });
  }, [tenant]);

  async function handleSave() {
    if (!tenant) return;
    setSaving(true);
    await setDoc(doc(db, referralConfigDoc(tenant.id)), config);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (!tenant) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Referral Configuration 🎁</h1>

      <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-5">
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={config.enabled} onChange={(e) => setConfig({ ...config, enabled: e.target.checked })} className="w-5 h-5 accent-primary" />
          <div>
            <p className="font-medium">Enable Referral Program</p>
            <p className="text-xs text-gray-400">When disabled, referrals are paused but existing records are kept.</p>
          </div>
        </label>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Discount per referred friend (%)</label>
          <input type="number" min="0" max="100" value={config.discountPerReferralPercent}
            onChange={(e) => setConfig({ ...config, discountPerReferralPercent: parseInt(e.target.value) || 0 })}
            className="w-full border rounded-xl px-3 py-2.5 text-sm" />
          <p className="text-xs text-gray-400 mt-1">Each qualified referral grants the referrer this % discount on their next purchase.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Referrals needed for full reward</label>
          <input type="number" min="1" value={config.maxReferralsForFullDiscount}
            onChange={(e) => setConfig({ ...config, maxReferralsForFullDiscount: parseInt(e.target.value) || 1 })}
            className="w-full border rounded-xl px-3 py-2.5 text-sm" />
          <p className="text-xs text-gray-400 mt-1">After this many qualified referrals, the referrer earns the full reward.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Reward Type</label>
          <select value={config.fullDiscountRewardType}
            onChange={(e) => setConfig({ ...config, fullDiscountRewardType: e.target.value as "free_basic_service" | "free_extra_service" })}
            className="w-full border rounded-xl px-3 py-2.5 text-sm">
            <option value="free_basic_service">Free Basic Service (100% discount)</option>
            <option value="free_extra_service">Free Extra Service</option>
          </select>
        </div>

        <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600">
          <p className="font-semibold mb-1">Preview:</p>
          <p>Each referred friend = {config.discountPerReferralPercent}% discount</p>
          <p>After {config.maxReferralsForFullDiscount} referrals = {config.fullDiscountRewardType === "free_basic_service" ? "Free basic service" : "Free extra service"}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save Referral Config"}
        </button>
        {saved && <span className="text-green-600 text-sm font-medium">✓ Saved</span>}
      </div>
    </div>
  );
}
