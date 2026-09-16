"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { workersCol } from "@/lib/collections";
import { Worker } from "@/types/tenant";
import { createWorkerAction } from "@/actions/createWorker";

const DAYS = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"] as const;
const useMockDesignMode =
  process.env.NEXT_PUBLIC_DISABLE_FIREBASE === "true";

const MOCK_WORKERS_STORAGE_KEY = "mock-workers-by-tenant";

function defaultAvailability() {
  return Object.fromEntries(
    DAYS.map((d) => [d, { open: d !== "sunday", start: "09:00", end: "18:00" }])
  ) as Worker["defaultAvailability"];
}

function loadMockWorkers(tenantId: string): Worker[] {
  const raw = localStorage.getItem(MOCK_WORKERS_STORAGE_KEY);
  const parsed = raw ? (JSON.parse(raw) as Record<string, Worker[]>) : {};
  const existing = parsed[tenantId];

  if (existing?.length) return existing;

  const now = new Date().toISOString();
  return [
    {
      id: "mock-worker-1",
      uid: "mock-worker-1",
      tenantId,
      name: "Marco Silva",
      email: "marco@downtownbarbers.com",
      phone: "+1-555-0101",
      role: "admin",
      bio: "Master barber with 15 years of experience.",
      whatsapp: "15550101",
      avatarUrl: "",
      defaultAvailability: defaultAvailability(),
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function saveMockWorkers(tenantId: string, workers: Worker[]) {
  const raw = localStorage.getItem(MOCK_WORKERS_STORAGE_KEY);
  const parsed = raw ? (JSON.parse(raw) as Record<string, Worker[]>) : {};
  parsed[tenantId] = workers;
  localStorage.setItem(MOCK_WORKERS_STORAGE_KEY, JSON.stringify(parsed));
}

export default function AdminWorkersPage() {
  const { tenant } = useTenant();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "worker", phone: "", bio: "", whatsapp: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    if (!tenant) return;
    if (useMockDesignMode) {
      const localWorkers = loadMockWorkers(tenant.id);
      setWorkers(localWorkers);
      saveMockWorkers(tenant.id, localWorkers);
      return;
    }

    const { collection, getDocs } = await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");
    const snap = await getDocs(collection(db, workersCol(tenant.id)));
    setWorkers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Worker)));
  }

  useEffect(() => { load(); }, [tenant]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCreate() {
    if (!tenant || !form.name || !form.email || !form.password) return;

    if (useMockDesignMode) {
      const now = new Date().toISOString();
      const worker: Worker = {
        id: `mock-worker-${Date.now()}`,
        uid: `mock-worker-${Date.now()}`,
        tenantId: tenant.id,
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role as "worker" | "admin",
        bio: form.bio,
        whatsapp: form.whatsapp,
        avatarUrl: "",
        defaultAvailability: defaultAvailability(),
        active: true,
        createdAt: now,
        updatedAt: now,
      };

      const updatedWorkers = [worker, ...workers];
      setWorkers(updatedWorkers);
      saveMockWorkers(tenant.id, updatedWorkers);
      setCreating(false);
      setForm({ name: "", email: "", password: "", role: "worker", phone: "", bio: "", whatsapp: "" });
      return;
    }

    setSaving(true);
    setError("");
    // Use server action so the admin's client-side Auth session is unaffected
    const result = await createWorkerAction({
      tenantId: tenant.id,
      name: form.name,
      email: form.email,
      password: form.password,
      phone: form.phone,
      bio: form.bio,
      whatsapp: form.whatsapp,
      role: form.role as "worker" | "admin",
    });
    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }
    await load();
    setCreating(false);
    setForm({ name: "", email: "", password: "", role: "worker", phone: "", bio: "", whatsapp: "" });
    setSaving(false);
  }

  async function toggleActive(w: Worker) {
    if (useMockDesignMode) {
      const updated = workers.map((item) =>
        item.id === w.id
          ? { ...item, active: !item.active, updatedAt: new Date().toISOString() }
          : item
      );
      setWorkers(updated);
      saveMockWorkers(tenant!.id, updated);
      return;
    }

    const { updateDoc, doc } = await import("firebase/firestore");
    const { db } = await import("@/lib/firebase");
    await updateDoc(doc(db, workersCol(tenant!.id), w.id), { active: !w.active, updatedAt: new Date().toISOString() });
    await load();
  }

  if (!tenant) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Workers 👥</h1>
        <button onClick={() => setCreating(true)} className="btn-primary text-sm">+ Add Worker</button>
      </div>

      <div className="space-y-3">
        {workers.map((w) => (
          <div key={w.id} className="bg-white border rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold">{w.name}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${w.role === "admin" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"}`}>{w.role}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${w.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{w.active ? "Active" : "Inactive"}</span>
              </div>
              <p className="text-sm text-gray-500">{w.email} {w.phone ? `· ${w.phone}` : ""}</p>
            </div>
            <button onClick={() => toggleActive(w)} className={`text-xs px-3 py-1.5 rounded-lg shrink-0 ${w.active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-700 hover:bg-green-100"}`}>
              {w.active ? "Deactivate" : "Activate"}
            </button>
          </div>
        ))}
        {workers.length === 0 && <p className="text-gray-400 text-sm">No workers yet.</p>}
      </div>

      {/* Create modal */}
      {creating && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setCreating(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-xl mb-5">Add Worker</h2>
            <div className="space-y-3">
              {[
                { label: "Full Name", key: "name", type: "text" },
                { label: "Email", key: "email", type: "email" },
                { label: "Password", key: "password", type: "password" },
                { label: "Phone", key: "phone", type: "tel" },
                { label: "WhatsApp Number", key: "whatsapp", type: "tel" },
                { label: "Bio", key: "bio", type: "text" },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                  <input type={type} value={(form as Record<string,string>)[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full border rounded-xl px-3 py-2 text-sm" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2 text-sm">
                  <option value="worker">Worker</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
            <div className="flex gap-3 mt-5">
              <button onClick={() => setCreating(false)} className="flex-1 border rounded-xl py-2.5 text-sm">Cancel</button>
              <button onClick={handleCreate} disabled={saving || !form.name || !form.email || !form.password} className="flex-1 btn-primary disabled:opacity-50">
                {saving ? "Creating…" : "Create Worker"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
