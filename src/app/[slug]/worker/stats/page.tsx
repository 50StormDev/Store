"use client";

import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { appointmentsCol, receiptsCol } from "@/lib/collections";
import { Appointment, Receipt, Worker } from "@/types/tenant";

export default function WorkerStatsPage() {
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const worker = profile as Worker | null;

  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant || !worker) return;
    Promise.all([
      getDocs(query(collection(db, receiptsCol(tenant.id)), where("workerId", "==", worker.uid), orderBy("createdAt", "desc"), limit(200))),
      getDocs(query(collection(db, appointmentsCol(tenant.id)), where("workerId", "==", worker.uid), orderBy("scheduledAt", "desc"), limit(200))),
    ]).then(([rSnap, aSnap]) => {
      setReceipts(rSnap.docs.map((d) => d.data() as Receipt));
      setAppointments(aSnap.docs.map((d) => d.data() as Appointment));
      setLoading(false);
    });
  }, [tenant, worker]);

  if (!worker || !tenant) return null;

  const totalRevenue = receipts.reduce((s, r) => s + r.total, 0);
  const completedAppts = appointments.filter((a) => a.status === "completed").length;
  const canceledAppts = appointments.filter((a) => a.status === "canceled").length;

  // Most popular services
  const serviceCounts: Record<string, number> = {};
  for (const a of appointments) {
    for (const name of a.serviceNames ?? []) {
      serviceCounts[name] = (serviceCounts[name] ?? 0) + 1;
    }
  }
  const topServices = Object.entries(serviceCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Unique clients
  const uniqueClients = new Set(appointments.map((a) => a.clientId)).size;

  // Monthly revenue (last 6 months)
  const now = new Date();
  const monthlyData: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyData[key] = 0;
  }
  for (const r of receipts) {
    const key = r.createdAt.slice(0, 7);
    if (key in monthlyData) monthlyData[key] += r.total;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Stats 📊</h1>

      {loading && <p className="text-gray-400">Loading stats…</p>}

      {!loading && (
        <>
          {/* Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Total Revenue" value={`$${totalRevenue.toFixed(2)}`} icon="💰" color="bg-green-50 border-green-200" />
            <StatCard label="Completed" value={completedAppts.toString()} icon="✅" color="bg-blue-50 border-blue-200" />
            <StatCard label="Canceled" value={canceledAppts.toString()} icon="❌" color="bg-red-50 border-red-200" />
            <StatCard label="Unique Clients" value={uniqueClients.toString()} icon="👥" color="bg-purple-50 border-purple-200" />
          </div>

          {/* Monthly revenue */}
          <div className="bg-white border rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-lg mb-4">Monthly Revenue (Last 6 Months)</h2>
            <div className="space-y-2">
              {Object.entries(monthlyData).map(([month, rev]) => {
                const maxRev = Math.max(...Object.values(monthlyData), 1);
                return (
                  <div key={month} className="flex items-center gap-3">
                    <span className="w-16 text-xs text-gray-500">{month}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all"
                        style={{ width: `${(rev / maxRev) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 text-xs font-medium text-right">${rev.toFixed(0)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top services */}
          {topServices.length > 0 && (
            <div className="bg-white border rounded-2xl p-6 shadow-sm">
              <h2 className="font-bold text-lg mb-4">Most Popular Services</h2>
              <div className="space-y-2">
                {topServices.map(([name, count]) => (
                  <div key={name} className="flex justify-between text-sm border-b pb-2 last:border-0 last:pb-0">
                    <span>{name}</span>
                    <span className="font-semibold text-primary">{count}×</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <div className={`border rounded-2xl p-4 ${color}`}>
      <p className="text-2xl mb-1">{icon}</p>
      <p className="font-bold text-xl">{value}</p>
      <p className="text-gray-500 text-xs mt-0.5">{label}</p>
    </div>
  );
}
