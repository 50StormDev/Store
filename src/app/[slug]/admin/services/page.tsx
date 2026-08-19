"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, addDoc, updateDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { servicesCol } from "@/lib/collections";
import { Service } from "@/types/tenant";

const EMPTY: Omit<Service, "id" | "tenantId" | "createdAt" | "updatedAt"> = {
  name: "", description: "", price: 0, durationMinutes: 30, category: "", tags: [], imageUrl: "", active: true,
};

export default function AdminServicesPage() {
  const { tenant } = useTenant();
  const [services, setServices] = useState<Service[]>([]);
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!tenant) return;
    try {
      setError(null);
      const snap = await getDocs(collection(db, servicesCol(tenant.id)));
      setServices(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Service)));
    } catch {
      setServices([]);
      setError("You do not have permission to read services for this store.");
    }
  }

  useEffect(() => { load(); }, [tenant]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave() {
    if (!tenant || !editing) return;
    try {
      setSaving(true);
      setError(null);
      const now = new Date().toISOString();
      if (editing.id) {
        await updateDoc(doc(db, servicesCol(tenant.id), editing.id), { ...editing, updatedAt: now });
      } else {
        await addDoc(collection(db, servicesCol(tenant.id)), { ...EMPTY, ...editing, tenantId: tenant.id, createdAt: now, updatedAt: now });
      }
      await load();
      setEditing(null);
    } catch {
      setError("You do not have permission to save services for this store.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(svc: Service) {
    try {
      setError(null);
      await updateDoc(doc(db, servicesCol(tenant!.id), svc.id), { active: !svc.active, updatedAt: new Date().toISOString() });
      await load();
    } catch {
      setError("You do not have permission to update services for this store.");
    }
  }

  if (!tenant) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Services Management ✂️</h1>
        <button onClick={() => setEditing(EMPTY)} className="btn-primary text-sm">+ Add Service</button>
      </div>

      <div className="space-y-3">
        {error && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">{error}</p>}
        {services.map((svc) => (
          <div key={svc.id} className="bg-white border rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold">{svc.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${svc.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {svc.active ? "Active" : "Inactive"}
                </span>
                {svc.category && <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{svc.category}</span>}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{svc.description}</p>
              <p className="text-sm mt-1"><span className="font-medium text-accent">${svc.price.toFixed(2)}</span> · {svc.durationMinutes}min</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setEditing(svc)} className="text-xs px-3 py-1.5 border rounded-lg hover:bg-gray-50">Edit</button>
              <button onClick={() => toggleActive(svc)} className={`text-xs px-3 py-1.5 rounded-lg ${svc.active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-700 hover:bg-green-100"}`}>
                {svc.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        ))}
        {services.length === 0 && <p className="text-gray-400 text-sm">No services yet. Add your first service!</p>}
      </div>

      {/* Edit/Create modal */}
      {editing !== null && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-xl mb-5">{editing.id ? "Edit Service" : "New Service"}</h2>
            <div className="space-y-4">
              <FormField label="Name" value={editing.name ?? ""} onChange={(v) => setEditing({ ...editing, name: v })} />
              <FormField label="Description" value={editing.description ?? ""} onChange={(v) => setEditing({ ...editing, description: v })} textarea />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Price ($)</label>
                  <input type="number" min="0" step="0.01" value={editing.price ?? 0}
                    onChange={(e) => setEditing({ ...editing, price: parseFloat(e.target.value) || 0 })}
                    className="w-full border rounded-xl px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Duration (min)</label>
                  <input type="number" min="5" step="5" value={editing.durationMinutes ?? 30}
                    onChange={(e) => setEditing({ ...editing, durationMinutes: parseInt(e.target.value) || 30 })}
                    className="w-full border rounded-xl px-3 py-2 text-sm" />
                </div>
              </div>
              <FormField label="Category" value={editing.category ?? ""} onChange={(v) => setEditing({ ...editing, category: v })} />
              <FormField label="Image URL (optional)" value={editing.imageUrl ?? ""} onChange={(v) => setEditing({ ...editing, imageUrl: v })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={editing.active ?? true} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} className="accent-primary" />
                Active
              </label>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setEditing(null)} className="flex-1 border rounded-xl py-2.5 text-sm">Cancel</button>
              <button onClick={handleSave} disabled={saving || !editing.name} className="flex-1 btn-primary disabled:opacity-50">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField({ label, value, onChange, textarea }: { label: string; value: string; onChange: (v: string) => void; textarea?: boolean }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      {textarea ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3}
          className="w-full border rounded-xl px-3 py-2 text-sm resize-none" />
      ) : (
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
          className="w-full border rounded-xl px-3 py-2 text-sm" />
      )}
    </div>
  );
}
