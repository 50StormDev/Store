"use client";

import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { receiptsCol } from "@/lib/collections";
import { ClientProfile, Receipt } from "@/types/tenant";

export default function ReceiptsPage() {
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const client = profile as ClientProfile | null;
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!tenant || !client) return;
    getDocs(
      query(
        collection(db, receiptsCol(tenant.id)),
        where("clientId", "==", client.id),
        orderBy("createdAt", "desc")
      )
    ).then((snap) => {
      setReceipts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Receipt)));
      setLoading(false);
    });
  }, [tenant, client]);

  if (!client || !tenant) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">My Receipts 🧾</h1>

      {loading && <p className="text-gray-400">Loading receipts…</p>}
      {!loading && receipts.length === 0 && (
        <p className="text-gray-400">No receipts yet. Book your first appointment!</p>
      )}

      <div className="space-y-3">
        {receipts.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelected(r)}
            className="w-full bg-white border rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium text-sm">{r.lineItems.map((i) => i.name).join(", ")}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(r.createdAt).toLocaleString()} · {r.workerName}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-accent">${r.total.toFixed(2)}</p>
                {r.loyaltyPointsEarned > 0 && (
                  <p className="text-xs text-green-600">+{r.loyaltyPointsEarned} pts</p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Receipt detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-4">
              <p className="text-2xl mb-1">🧾</p>
              <h2 className="font-bold text-lg">{tenant.name}</h2>
              <p className="text-xs text-gray-400">{new Date(selected.createdAt).toLocaleString()}</p>
            </div>
            <div className="space-y-2 border-t border-b py-4 mb-4">
              {selected.lineItems.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span>${item.price.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 text-sm">
              <Row label="Subtotal" value={`$${selected.subtotal.toFixed(2)}`} />
              {selected.referralDiscount > 0 && (
                <Row label="Referral Discount" value={`-$${selected.referralDiscount.toFixed(2)}`} className="text-green-600" />
              )}
              {selected.loyaltyDiscount > 0 && (
                <Row label="Loyalty Discount" value={`-$${selected.loyaltyDiscount.toFixed(2)}`} className="text-green-600" />
              )}
              <Row label="Total" value={`$${selected.total.toFixed(2)}`} className="font-bold text-base" />
              <Row label="Payment" value={selected.paymentMethod} />
              <Row label="Worker" value={selected.workerName} />
              <Row label="Points Earned" value={`+${selected.loyaltyPointsEarned} pts`} className="text-green-600" />
            </div>
            <button onClick={() => setSelected(null)} className="mt-5 w-full btn-primary">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between ${className}`}>
      <span className="text-gray-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}
