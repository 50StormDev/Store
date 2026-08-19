"use client";

import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { appointmentsCol } from "@/lib/collections";
import { Appointment, AppointmentStatus, Worker } from "@/types/tenant";
import { updateAppointmentStatus } from "@/engines/scheduling";

export default function TodaySchedulePage() {
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const worker = profile as Worker | null;
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split("T")[0];

  async function loadAppts() {
    if (!tenant || !worker) return;
    const snap = await getDocs(
      query(
        collection(db, appointmentsCol(tenant.id)),
        where("workerId", "==", worker.uid),
        orderBy("scheduledAt")
      )
    );
    const all = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Appointment))
      .filter((a) => a.scheduledAt.startsWith(today));
    setAppointments(all);
    setLoading(false);
  }

  useEffect(() => { loadAppts(); }, [tenant, worker]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleStatus(apptId: string, status: AppointmentStatus) {
    await updateAppointmentStatus(tenant!.id, apptId, status);
    await loadAppts();
  }

  if (!worker || !tenant) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">
        Today&apos;s Schedule 📋{" "}
        <span className="text-gray-400 text-lg font-normal">{new Date().toLocaleDateString()}</span>
      </h1>

      {loading && <p className="text-gray-400">Loading…</p>}
      {!loading && appointments.length === 0 && (
        <p className="text-gray-400 text-sm">No appointments scheduled for today.</p>
      )}

      <div className="space-y-4">
        {appointments.map((a) => (
          <div key={a.id} className="bg-white border rounded-2xl p-5 shadow-sm">
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-bold text-base">{a.clientName}</p>
                <p className="text-sm text-gray-500">{a.serviceNames.join(", ")}</p>
                <p className="text-sm text-gray-400">
                  {new Date(a.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  {" · "}{a.totalDurationMinutes}min · ${a.totalPrice.toFixed(2)}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-semibold ${statusColor(a.status)}`}>
                {a.status}
              </span>
            </div>

            {a.notes && <p className="text-sm text-gray-600 italic mb-3">📝 {a.notes}</p>}

            <div className="flex flex-wrap gap-2">
              {a.status === "scheduled" && (
                <ActionBtn label="Mark Arrived" color="blue" onClick={() => handleStatus(a.id, "arrived")} />
              )}
              {a.status === "arrived" && (
                <ActionBtn label="Start" color="purple" onClick={() => handleStatus(a.id, "in_progress")} />
              )}
              {(a.status === "arrived" || a.status === "in_progress") && (
                <ActionBtn label="Complete" color="green" onClick={() => handleStatus(a.id, "completed")} />
              )}
              {a.status === "scheduled" && (
                <ActionBtn label="Cancel" color="red" onClick={() => handleStatus(a.id, "canceled")} />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function statusColor(status: AppointmentStatus) {
  const map: Record<AppointmentStatus, string> = {
    scheduled: "bg-blue-100 text-blue-700",
    arrived: "bg-purple-100 text-purple-700",
    in_progress: "bg-yellow-100 text-yellow-700",
    completed: "bg-green-100 text-green-700",
    canceled: "bg-red-100 text-red-600",
    no_show: "bg-gray-100 text-gray-500",
  };
  return map[status] ?? "bg-gray-100 text-gray-500";
}

function ActionBtn({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-100 text-blue-700 hover:bg-blue-200",
    purple: "bg-purple-100 text-purple-700 hover:bg-purple-200",
    green: "bg-green-100 text-green-700 hover:bg-green-200",
    red: "bg-red-100 text-red-600 hover:bg-red-200",
  };
  return (
    <button
      onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${colorMap[color]}`}
    >
      {label}
    </button>
  );
}
