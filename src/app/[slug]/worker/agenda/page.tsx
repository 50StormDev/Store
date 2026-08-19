"use client";

import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, addDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { availabilityExceptionsCol } from "@/lib/collections";
import { AvailabilityException, DayOfWeek, Worker } from "@/types/tenant";
import { updateDoc, doc as fDoc } from "firebase/firestore";
import { workersCol } from "@/lib/collections";

const DAYS: DayOfWeek[] = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];

export default function AgendaPage() {
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const worker = profile as Worker | null;

  const [exceptions, setExceptions] = useState<AvailabilityException[]>([]);
  const [newExc, setNewExc] = useState({ date: "", type: "blocked" as "blocked" | "custom", start: "", end: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const [availability, setAvailability] = useState(worker?.defaultAvailability);

  useEffect(() => {
    if (!tenant || !worker) return;
    getDocs(
      query(collection(db, availabilityExceptionsCol(tenant.id)), where("workerId", "==", worker.uid))
    ).then((snap) => {
      setExceptions(snap.docs.map((d) => ({ id: d.id, ...d.data() } as AvailabilityException)));
    });
    setAvailability(worker.defaultAvailability);
  }, [tenant, worker]);

  async function saveAvailability() {
    if (!tenant || !worker || !availability) return;
    setSaving(true);
    await updateDoc(fDoc(db, workersCol(tenant.id), worker.id), { defaultAvailability: availability });
    setSaving(false);
  }

  async function addException() {
    if (!tenant || !worker || !newExc.date) return;
    const exc: Omit<AvailabilityException, "id"> = {
      workerId: worker.uid,
      tenantId: tenant.id,
      date: newExc.date,
      type: newExc.type,
      start: newExc.type === "custom" ? newExc.start : undefined,
      end: newExc.type === "custom" ? newExc.end : undefined,
      reason: newExc.reason || undefined,
    };
    const ref = await addDoc(collection(db, availabilityExceptionsCol(tenant.id)), exc);
    setExceptions([...exceptions, { id: ref.id, ...exc }]);
    setNewExc({ date: "", type: "blocked", start: "", end: "", reason: "" });
  }

  async function removeException(id: string) {
    await deleteDoc(doc(db, availabilityExceptionsCol(tenant!.id), id));
    setExceptions(exceptions.filter((e) => e.id !== id));
  }

  if (!worker || !tenant || !availability) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Agenda & Availability 📅</h1>

      {/* Weekly availability */}
      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-4">Default Weekly Hours</h2>
        <div className="space-y-3">
          {DAYS.map((day) => {
            const h = availability[day];
            return (
              <div key={day} className="flex items-center gap-3 flex-wrap">
                <span className="capitalize w-24 text-sm font-medium">{day}</span>
                <label className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={h.open}
                    onChange={(e) => setAvailability({ ...availability, [day]: { ...h, open: e.target.checked } })}
                    className="accent-primary"
                  />
                  Open
                </label>
                {h.open && (
                  <>
                    <input
                      type="time"
                      value={h.start}
                      onChange={(e) => setAvailability({ ...availability, [day]: { ...h, start: e.target.value } })}
                      className="border rounded-lg px-2 py-1 text-sm"
                    />
                    <span className="text-gray-400 text-sm">to</span>
                    <input
                      type="time"
                      value={h.end}
                      onChange={(e) => setAvailability({ ...availability, [day]: { ...h, end: e.target.value } })}
                      className="border rounded-lg px-2 py-1 text-sm"
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
        <button onClick={saveAvailability} disabled={saving} className="mt-5 btn-primary disabled:opacity-50">
          {saving ? "Saving…" : "Save Availability"}
        </button>
      </div>

      {/* Add exception */}
      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-4">Add Time-Off / Custom Hours</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Date</label>
            <input type="date" value={newExc.date} onChange={(e) => setNewExc({ ...newExc, date: e.target.value })}
              className="w-full border rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
            <select value={newExc.type} onChange={(e) => setNewExc({ ...newExc, type: e.target.value as "blocked" | "custom" })}
              className="w-full border rounded-xl px-3 py-2 text-sm">
              <option value="blocked">Day Off (Blocked)</option>
              <option value="custom">Custom Hours</option>
            </select>
          </div>
          {newExc.type === "custom" && (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Start</label>
                <input type="time" value={newExc.start} onChange={(e) => setNewExc({ ...newExc, start: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">End</label>
                <input type="time" value={newExc.end} onChange={(e) => setNewExc({ ...newExc, end: e.target.value })}
                  className="w-full border rounded-xl px-3 py-2 text-sm" />
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">Reason (optional)</label>
            <input type="text" value={newExc.reason} onChange={(e) => setNewExc({ ...newExc, reason: e.target.value })}
              placeholder="e.g. Doctor appointment"
              className="w-full border rounded-xl px-3 py-2 text-sm" />
          </div>
        </div>
        <button onClick={addException} disabled={!newExc.date} className="mt-4 btn-primary disabled:opacity-50 text-sm">
          Add Exception
        </button>
      </div>

      {/* Exceptions list */}
      {exceptions.length > 0 && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-lg mb-4">Scheduled Exceptions</h2>
          <div className="space-y-2">
            {exceptions.map((exc) => (
              <div key={exc.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">{exc.date} — <span className="capitalize">{exc.type}</span></p>
                  {exc.type === "custom" && <p className="text-xs text-gray-400">{exc.start} – {exc.end}</p>}
                  {exc.reason && <p className="text-xs text-gray-400 italic">{exc.reason}</p>}
                </div>
                <button onClick={() => removeException(exc.id)} className="text-red-400 hover:text-red-600 text-xs">Remove</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
