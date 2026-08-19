"use client";

import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { nfcTagsCol } from "@/lib/collections";
import { NfcTag, NfcTagType } from "@/types/tenant";

const TAG_TYPES: NfcTagType[] = ["client", "worker", "promo", "store"];

export default function AdminNFCPage() {
  const { tenant } = useTenant();
  const [tags, setTags] = useState<NfcTag[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ type: "store" as NfcTagType, targetId: "", label: "" });
  const [saving, setSaving] = useState(false);

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function load() {
    if (!tenant) return;
    const snap = await getDocs(collection(db, nfcTagsCol(tenant.id)));
    setTags(snap.docs.map((d) => ({ id: d.id, ...d.data() } as NfcTag)));
  }

  useEffect(() => { load(); }, [tenant]); // eslint-disable-line react-hooks/exhaustive-deps

  function buildPayload(type: NfcTagType, targetId: string): { payload: string; url: string } {
    const slug = tenant!.slug;
    const payload = `${tenant!.id}:${targetId || tenant!.id}`;
    let url = "";
    switch (type) {
      case "client": url = `${origin}/${slug}/client/dashboard`; break;
      case "worker": url = `${origin}/${slug}/worker/dashboard`; break;
      case "promo":  url = `${origin}/${slug}/login?promo=${targetId}`; break;
      case "store":  url = `${origin}/${slug}`; break;
    }
    return { payload, url };
  }

  async function handleCreate() {
    if (!tenant || !form.label) return;
    setSaving(true);
    const { payload, url } = buildPayload(form.type, form.targetId);
    const now = new Date().toISOString();
    const tag: Omit<NfcTag, "id"> = {
      tenantId: tenant.id,
      type: form.type,
      targetId: form.targetId || tenant.id,
      label: form.label,
      payload,
      url,
      active: true,
      createdAt: now,
    };
    const ref = await addDoc(collection(db, nfcTagsCol(tenant.id)), tag);
    setTags([...tags, { id: ref.id, ...tag }]);
    setCreating(false);
    setForm({ type: "store", targetId: "", label: "" });
    setSaving(false);
  }

  async function toggleActive(tag: NfcTag) {
    await updateDoc(doc(db, nfcTagsCol(tenant!.id), tag.id), { active: !tag.active });
    await load();
  }

  async function removeTag(id: string) {
    await deleteDoc(doc(db, nfcTagsCol(tenant!.id), id));
    setTags(tags.filter((t) => t.id !== id));
  }

  if (!tenant) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">NFC Tags 📡</h1>
        <button onClick={() => setCreating(true)} className="btn-primary text-sm">+ New Tag</button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">How NFC tags work:</p>
        <p><strong>Client</strong> — tap to open client portal · <strong>Worker</strong> — tap to open worker portal · <strong>Promo</strong> — tap to apply promotion · <strong>Store</strong> — tap to open public landing page</p>
      </div>

      <div className="space-y-3">
        {tags.map((tag) => (
          <div key={tag.id} className="bg-white border rounded-2xl p-4 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold">{tag.label}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                    tag.type === "store" ? "bg-blue-100 text-blue-700" :
                    tag.type === "client" ? "bg-green-100 text-green-700" :
                    tag.type === "worker" ? "bg-purple-100 text-purple-700" :
                    "bg-orange-100 text-orange-700"
                  }`}>{tag.type}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${tag.active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                    {tag.active ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-xs text-gray-400 font-mono">{tag.payload}</p>
                <p className="text-xs text-blue-500 mt-0.5 break-all">{tag.url}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => toggleActive(tag)} className="text-xs px-3 py-1.5 border rounded-lg hover:bg-gray-50">
                  {tag.active ? "Disable" : "Enable"}
                </button>
                <button onClick={() => removeTag(tag.id)} className="text-xs px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {tags.length === 0 && <p className="text-gray-400 text-sm">No NFC tags yet. Create your first tag!</p>}
      </div>

      {/* Create modal */}
      {creating && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setCreating(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-bold text-xl mb-5">New NFC Tag</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Label</label>
                <input type="text" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="e.g. Front door tag" className="w-full border rounded-xl px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as NfcTagType })}
                  className="w-full border rounded-xl px-3 py-2 text-sm">
                  {TAG_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
                </select>
              </div>
              {form.type !== "store" && (
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    {form.type === "client" ? "Client UID" : form.type === "worker" ? "Worker UID" : "Promo ID"}
                  </label>
                  <input type="text" value={form.targetId} onChange={(e) => setForm({ ...form, targetId: e.target.value })}
                    placeholder="ID of the target" className="w-full border rounded-xl px-3 py-2 text-sm" />
                </div>
              )}
              <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-500 font-mono break-all">
                <p>Payload: {tenant.id}:{form.targetId || tenant.id}</p>
                <p>URL: {buildPayload(form.type, form.targetId).url}</p>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setCreating(false)} className="flex-1 border rounded-xl py-2.5 text-sm">Cancel</button>
              <button onClick={handleCreate} disabled={saving || !form.label} className="flex-1 btn-primary disabled:opacity-50">
                {saving ? "Creating…" : "Create Tag"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
