"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { appointmentsCol, receiptsCol } from "@/lib/collections";
import { Appointment, Worker, Receipt } from "@/types/tenant";

export default function WorkerDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const worker = profile as Worker | null;

  const [todayAppts, setTodayAppts] = useState<Appointment[]>([]);
  const [totalCompleted, setTotalCompleted] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    if (!tenant || !worker) return;
    const today = new Date().toISOString().split("T")[0];

    Promise.all([
      getDocs(
        query(
          collection(db, appointmentsCol(tenant.id)),
          where("workerId", "==", worker.uid),
          where("status", "in", ["scheduled", "arrived", "in_progress"]),
          orderBy("scheduledAt")
        )
      ),
      getDocs(
        query(
          collection(db, receiptsCol(tenant.id)),
          where("workerId", "==", worker.uid),
          orderBy("createdAt", "desc"),
          limit(50)
        )
      ),
    ]).then(([apptSnap, receiptSnap]) => {
      const appts = apptSnap.docs
        .map((d) => ({ id: d.id, ...d.data() } as Appointment))
        .filter((a) => a.scheduledAt.startsWith(today));
      setTodayAppts(appts);

      const receipts = receiptSnap.docs.map((d) => d.data() as Receipt);
      setTotalCompleted(receipts.length);
      setTotalRevenue(receipts.reduce((sum, r) => sum + r.total, 0));
    });
  }, [tenant, worker]);

  if (!worker || !tenant) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {worker.name} 👋</h1>
        <p className="text-gray-500 text-sm mt-1">Worker Dashboard</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Today's Appointments" value={todayAppts.length.toString()} icon="📋" />
        <StatCard label="Receipts (Last 50)" value={totalCompleted.toString()} icon="🧾" />
        <StatCard label="Revenue (Last 50)" value={`$${totalRevenue.toFixed(2)}`} icon="💰" />
      </div>

      {/* Today's schedule preview */}
      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg">Today&apos;s Schedule</h2>
          <Link href={`/${slug}/worker/schedule`} className="text-primary text-sm hover:underline">See all →</Link>
        </div>
        {todayAppts.length === 0 ? (
          <p className="text-gray-400 text-sm">No appointments today.</p>
        ) : (
          <div className="space-y-3">
            {todayAppts.slice(0, 3).map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="font-medium text-sm">{a.clientName}</p>
                  <p className="text-xs text-gray-400">{a.serviceNames.join(", ")}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    {new Date(a.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="text-xs text-gray-400">{a.totalDurationMinutes}min</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-4">
        <ActionCard href={`/${slug}/pos`} icon="💳" label="Open POS" />
        <ActionCard href={`/${slug}/worker/agenda`} icon="📅" label="Manage Availability" />
        <ActionCard href={`/${slug}/worker/stats`} icon="📊" label="View Stats" />
        {worker.whatsapp && (
          <a
            href={`https://wa.me/${worker.whatsapp.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3"
          >
            <span className="text-2xl">💬</span>
            <span className="font-medium text-sm">WhatsApp</span>
          </a>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="bg-white border rounded-2xl p-4 shadow-sm">
      <p className="text-2xl mb-1">{icon}</p>
      <p className="font-bold text-xl">{value}</p>
      <p className="text-gray-500 text-xs mt-0.5">{label}</p>
    </div>
  );
}

function ActionCard({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} className="bg-white border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow flex items-center gap-3">
      <span className="text-2xl">{icon}</span>
      <span className="font-medium text-sm">{label}</span>
    </Link>
  );
}
