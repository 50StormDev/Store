"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usersCol } from "@/lib/collections";
import { ClientProfile } from "@/types/tenant";

export default function ClientProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile, user } = useAuth();
  const { tenant } = useTenant();
  const client = profile as ClientProfile | null;

  const [name, setName] = useState(client?.name ?? "");
  const [phone, setPhone] = useState(client?.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(client?.avatarUrl ?? "");
  const [notifications, setNotifications] = useState(client?.notificationsEnabled ?? true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!client || !tenant) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, usersCol(tenant!.id), client!.id), {
        name,
        phone,
        avatarUrl,
        notificationsEnabled: notifications,
        updatedAt: new Date().toISOString(),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Profile</h1>

      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <form onSubmit={handleSave} className="space-y-5">
          <Field label="Full Name" type="text" value={name} onChange={setName} />
          <Field label="Email (read-only)" type="email" value={client.email} onChange={() => {}} disabled />
          <Field label="Phone Number" type="tel" value={phone} onChange={setPhone} />
          <Field label="Avatar URL" type="url" value={avatarUrl} onChange={setAvatarUrl} />

          <div className="flex items-center gap-3">
            <input
              id="notifications"
              type="checkbox"
              checked={notifications}
              onChange={(e) => setNotifications(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <label htmlFor="notifications" className="text-sm font-medium text-gray-700">
              Enable push notifications
            </label>
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? "Saving…" : "Save Changes"}
            </button>
            {saved && <span className="text-green-600 text-sm font-medium">✓ Saved successfully</span>}
          </div>
        </form>
      </div>

      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-2">Account Info</h2>
        <p className="text-sm text-gray-600">Referral code: <span className="font-mono font-semibold text-primary">{client.referralCode}</span></p>
        <p className="text-sm text-gray-600">Member since: {new Date(client.createdAt).toLocaleDateString()}</p>
        <p className="text-sm text-gray-600">UID: {client.uid}</p>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange, disabled }: {
  label: string; type: string; value: string; onChange: (v: string) => void; disabled?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-50 disabled:text-gray-400"
      />
    </div>
  );
}
