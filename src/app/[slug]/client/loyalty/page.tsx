"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { loyaltyTransactionsCol } from "@/lib/collections";
import { ClientProfile, LoyaltyTransaction } from "@/types/tenant";
import { resolveTier } from "@/engines/loyalty";

export default function LoyaltyPage() {
  const { profile } = useAuth();
  const { tenant, loyaltyConfig } = useTenant();
  const client = profile as ClientProfile | null;
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant || !client) return;
    getDocs(
      query(
        collection(db, loyaltyTransactionsCol(tenant.id)),
        where("clientId", "==", client.id),
        orderBy("createdAt", "desc")
      )
    ).then((snap) => {
      setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data() } as LoyaltyTransaction)));
      setLoading(false);
    });
  }, [tenant, client]);

  if (!client || !tenant) return null;

  const config = loyaltyConfig;
  const currentTier = config ? resolveTier(client.loyaltyPoints, config) : null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Loyalty Program</h1>

      {/* Current status */}
      <div className="bg-gradient-to-br from-primary to-secondary text-white rounded-2xl p-6 shadow-sm">
        <p className="text-sm opacity-80 mb-1">Current Tier</p>
        <p className="text-4xl font-extrabold mb-2">{client.loyaltyTier ?? "Bronze"} 🏅</p>
        <p className="text-3xl font-bold">{client.loyaltyPoints.toLocaleString()} pts</p>
        {currentTier && (
          <p className="mt-2 text-sm opacity-80">{currentTier.discountPercent}% discount on services</p>
        )}
      </div>

      {/* Tiers */}
      {config && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-lg mb-4">Tier Benefits</h2>
          <div className="space-y-4">
            {config.tiers.map((tier) => (
              <div key={tier.name} className={`border rounded-xl p-4 ${client.loyaltyTier === tier.name ? "border-primary bg-blue-50" : ""}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-bold text-base">{tier.name}</span>
                    {client.loyaltyTier === tier.name && (
                      <span className="ml-2 text-xs bg-primary text-white px-2 py-0.5 rounded-full">Current</span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500">{tier.minPoints.toLocaleString()}+ pts</span>
                </div>
                <p className="text-sm text-primary font-medium">{tier.discountPercent}% discount</p>
                {tier.benefits.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {tier.benefits.map((b, i) => (
                      <li key={i} className="text-sm text-gray-600 flex items-center gap-2">
                        <span className="text-green-500">✓</span> {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
          {config.pointsPerCurrencyUnit && (
            <p className="mt-4 text-sm text-gray-500">
              Earn {config.pointsPerCurrencyUnit} point{config.pointsPerCurrencyUnit !== 1 ? "s" : ""} for every $1 spent.
            </p>
          )}
        </div>
      )}

      {/* Transaction history */}
      <div className="bg-white border rounded-2xl p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-4">Points History</h2>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading…</p>
        ) : transactions.length === 0 ? (
          <p className="text-gray-400 text-sm">No points transactions yet.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-gray-400">{new Date(tx.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`font-bold text-sm ${tx.type === "earned" ? "text-green-600" : "text-red-500"}`}>
                  {tx.type === "earned" ? "+" : "-"}{tx.points} pts
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
