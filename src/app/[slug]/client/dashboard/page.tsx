"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { appointmentsCol, receiptsCol } from "@/lib/collections";
import { Appointment, ClientProfile, Receipt } from "@/types/tenant";

export default function ClientDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const { tenant, loyaltyConfig } = useTenant();
  const client = profile as ClientProfile | null;

  const [nextAppt, setNextAppt] = useState<Appointment | null>(null);
  const [recentReceipt, setRecentReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!tenant || !client) return;
    const fetchData = async () => {
      // Next upcoming appointment
      const now = new Date().toISOString();
      const apptSnap = await getDocs(
        query(
          collection(db, appointmentsCol(tenant.id)),
          where("clientId", "==", client.id),
          where("status", "==", "scheduled"),
          orderBy("scheduledAt"),
          limit(1)
        )
      );
      if (!apptSnap.empty) {
        setNextAppt({ id: apptSnap.docs[0].id, ...apptSnap.docs[0].data() } as Appointment);
      }

      // Most recent receipt
      const receiptSnap = await getDocs(
        query(
          collection(db, receiptsCol(tenant.id)),
          where("clientId", "==", client.id),
          orderBy("createdAt", "desc"),
          limit(1)
        )
      );
      if (!receiptSnap.empty) {
        setRecentReceipt({ id: receiptSnap.docs[0].id, ...receiptSnap.docs[0].data() } as Receipt);
      }
    };
    fetchData();
  }, [tenant, client]);

  if (!client) return null;

  const currentTier = client.loyaltyTier ?? "Bronze";
  const tierConfig = loyaltyConfig?.tiers?.find((t) => t.name === currentTier);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {client.name} 👋</h1>
        <p className="text-gray-500 text-sm mt-1">Here's your overview</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Loyalty Points" value={client.loyaltyPoints.toString()} icon="⭐" color="bg-yellow-50 border-yellow-200" />
        <StatCard label="Tier" value={currentTier} icon="🏅" color="bg-blue-50 border-blue-200" />
        <StatCard label="Tier Discount" value={`${tierConfig?.discountPercent ?? 0}%`} icon="🎉" color="bg-green-50 border-green-200" />
        {recentReceipt && (
          <StatCard label="Last Visit" value={new Date(recentReceipt.createdAt).toLocaleDateString()} icon="📅" color="bg-purple-50 border-purple-200" />
        )}
      </div>

      {/* Next appointment */}
      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-3">Next Appointment</h2>
        {nextAppt ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-medium">{nextAppt.serviceNames.join(", ")}</p>
              <p className="text-sm text-gray-500">
                {new Date(nextAppt.scheduledAt).toLocaleString()} · with {nextAppt.workerName}
              </p>
              <p className="text-sm text-gray-500">{nextAppt.totalDurationMinutes} min · ${nextAppt.totalPrice.toFixed(2)}</p>
            </div>
            <span className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold
              ${nextAppt.status === "scheduled" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
              {nextAppt.status}
            </span>
          </div>
        ) : (
          <div className="text-gray-400 text-sm flex items-center justify-between">
            <span>No upcoming appointments.</span>
            <Link href={`/${slug}/client/schedule`} className="btn-primary text-sm px-4 py-1.5">Book Now</Link>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <ActionCard href={`/${slug}/client/schedule`} icon="📅" label="Book Appointment" />
        <ActionCard href={`/${slug}/client/loyalty`} icon="⭐" label="View Loyalty" />
        <ActionCard href={`/${slug}/client/referrals`} icon="🎁" label="Refer a Friend" />
        <ActionCard href={`/${slug}/client/receipts`} icon="🧾" label="My Receipts" />
        <ActionCard href={`/${slug}/client/profile`} icon="👤" label="Edit Profile" />
        <ActionCard href={`/${slug}/pricing`} icon="💰" label="View Pricing" />
      </div>

      {/* Recent receipt */}
      {recentReceipt && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-lg mb-3">Last Receipt</h2>
          <div className="flex justify-between text-sm">
            <div>
              <p>{recentReceipt.lineItems.map((i) => i.name).join(", ")}</p>
              <p className="text-gray-400">{new Date(recentReceipt.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-accent">${recentReceipt.total.toFixed(2)}</p>
              <p className="text-gray-400 text-xs">+{recentReceipt.loyaltyPointsEarned} pts</p>
            </div>
          </div>
          <Link href={`/${slug}/client/receipts`} className="mt-3 text-primary text-sm hover:underline">
            View all receipts →
          </Link>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <div className={`border rounded-2xl p-4 ${color}`}>
      <p className="text-2xl mb-1">{icon}</p>
      <p className="font-bold text-lg leading-tight">{value}</p>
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
