"use client";

import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { servicesCol, appointmentsCol } from "@/lib/collections";
import { Appointment, ClientProfile, PaymentMethod, Service, Worker } from "@/types/tenant";
import { findClientForPOS } from "@/engines/pos";
import { calculateCart, checkoutPOS, POSCart } from "@/engines/pos";
import { Receipt } from "@/types/tenant";

type POSStep = "identify" | "services" | "payment" | "receipt";

export default function POSPage() {
  const { profile } = useAuth();
  const { tenant } = useTenant();
  const worker = profile as Worker | null;

  const [step, setStep] = useState<POSStep>("identify");
  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ClientProfile[]>([]);
  const [client, setClient] = useState<ClientProfile | null>(null);
  const [linkedAppt, setLinkedAppt] = useState<Appointment | null>(null);

  const [allServices, setAllServices] = useState<Service[]>([]);
  const [cart, setCart] = useState<Service[]>([]);

  const [discounts, setDiscounts] = useState<Awaited<ReturnType<typeof calculateCart>> | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!tenant) return;
    getDocs(query(collection(db, servicesCol(tenant.id)), where("active", "==", true))).then((snap) => {
      setAllServices(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Service)));
    });
  }, [tenant]);

  async function handleSearch() {
    if (!tenant || !search.trim()) return;
    setSearching(true);
    const results = await findClientForPOS(tenant.id, search.trim());
    setSearchResults(results);
    setSearching(false);
  }

  async function selectClient(c: ClientProfile) {
    setClient(c);
    setSearchResults([]);
    setSearch("");
    // Try to find a linked appointment for today
    const today = new Date().toISOString().split("T")[0];
    const snap = await getDocs(
      query(
        collection(db, appointmentsCol(tenant!.id)),
        where("clientId", "==", c.id),
        where("status", "in", ["scheduled", "arrived"])
      )
    );
    const todayAppts = snap.docs
      .map((d) => ({ id: d.id, ...d.data() } as Appointment))
      .filter((a) => a.scheduledAt.startsWith(today));
    if (todayAppts.length > 0) {
      setLinkedAppt(todayAppts[0]);
      // Pre-fill cart with appointment services
      const svcIds = todayAppts[0].serviceIds;
      setCart(allServices.filter((s) => svcIds.includes(s.id)));
    }
    setStep("services");
  }

  async function goToPayment() {
    if (!tenant || !client || !worker) return;
    setCalculating(true);
    const posCart: POSCart = {
      tenantId: tenant.id,
      client,
      workerId: worker.uid,
      workerName: worker.name,
      lineItems: cart.map((s) => ({ serviceId: s.id, name: s.name, price: s.price })),
      appointmentId: linkedAppt?.id,
    };
    const disc = await calculateCart(posCart);
    setDiscounts(disc);
    setCalculating(false);
    setStep("payment");
  }

  async function handleCheckout() {
    if (!tenant || !client || !worker || !discounts) return;
    setProcessing(true);
    const posCart: POSCart = {
      tenantId: tenant.id,
      client,
      workerId: worker.uid,
      workerName: worker.name,
      lineItems: cart.map((s) => ({ serviceId: s.id, name: s.name, price: s.price })),
      appointmentId: linkedAppt?.id,
    };
    const r = await checkoutPOS(posCart, discounts, paymentMethod);
    setReceipt(r);
    setStep("receipt");
    setProcessing(false);
  }

  function reset() {
    setStep("identify");
    setClient(null);
    setLinkedAppt(null);
    setCart([]);
    setDiscounts(null);
    setReceipt(null);
    setSearch("");
  }

  if (!worker || !tenant) return null;

  return (
    <div className="max-w-lg mx-auto">
      {/* Progress steps */}
      <div className="flex items-center gap-1 mb-8">
        {(["identify","services","payment","receipt"] as POSStep[]).map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
              step === s ? "bg-primary text-white" :
              (["identify","services","payment","receipt"].indexOf(step) > i) ? "bg-green-500 text-white" :
              "bg-gray-200 text-gray-500"
            }`}>{i + 1}</div>
            {i < 3 && <div className={`flex-1 h-1 rounded ${["identify","services","payment","receipt"].indexOf(step) > i ? "bg-green-400" : "bg-gray-200"}`} />}
          </div>
        ))}
      </div>

      {/* Step 1: Identify client */}
      {step === "identify" && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-xl">Identify Client</h2>
          <div className="flex gap-2">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Name or phone number…"
              className="flex-1 border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            <button onClick={handleSearch} disabled={searching} className="btn-primary text-sm px-4 disabled:opacity-50">
              {searching ? "…" : "Search"}
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="border rounded-xl overflow-hidden divide-y">
              {searchResults.map((c) => (
                <button key={c.id} onClick={() => selectClient(c)}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors">
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-gray-400">{c.phone ?? c.email} · {c.loyaltyPoints} pts · {c.loyaltyTier}</p>
                </button>
              ))}
            </div>
          )}
          {searchResults.length === 0 && search && !searching && (
            <p className="text-sm text-gray-400">No clients found. Try a different search.</p>
          )}
        </div>
      )}

      {/* Step 2: Services */}
      {step === "services" && client && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-bold text-xl">Services</h2>
              <p className="text-sm text-gray-500">Client: <span className="font-medium">{client.name}</span></p>
              {linkedAppt && <p className="text-xs text-blue-500 mt-0.5">Linked appointment found ✓</p>}
            </div>
            <button onClick={() => setStep("identify")} className="text-xs text-gray-400 hover:text-gray-600">← Back</button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {allServices.map((svc) => {
              const inCart = cart.some((s) => s.id === svc.id);
              return (
                <label key={svc.id} className="flex items-center gap-3 border rounded-xl px-3 py-2.5 cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" checked={inCart} className="accent-primary"
                    onChange={() => setCart(inCart ? cart.filter((s) => s.id !== svc.id) : [...cart, svc])} />
                  <div className="flex-1 text-sm">
                    <span className="font-medium">{svc.name}</span>
                    <span className="text-gray-400 ml-2">{svc.durationMinutes}min</span>
                  </div>
                  <span className="font-semibold text-accent text-sm">${svc.price.toFixed(2)}</span>
                </label>
              );
            })}
          </div>

          {cart.length > 0 && (
            <div className="border-t pt-3 flex justify-between items-center">
              <p className="text-sm text-gray-600">{cart.length} service{cart.length > 1 ? "s" : ""} · ${cart.reduce((s, sv) => s + sv.price, 0).toFixed(2)}</p>
              <button onClick={goToPayment} disabled={calculating} className="btn-primary disabled:opacity-50">
                {calculating ? "Calculating…" : "Proceed to Payment →"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Payment */}
      {step === "payment" && client && discounts && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-xl">Payment</h2>

          {/* Order summary */}
          <div className="space-y-2 border-b pb-3">
            {cart.map((svc) => (
              <div key={svc.id} className="flex justify-between text-sm">
                <span>{svc.name}</span>
                <span>${svc.price.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <Row label="Subtotal" value={`$${cart.reduce((s, sv) => s + sv.price, 0).toFixed(2)}`} />
            {discounts.referralDiscountAmount > 0 && (
              <Row label={`Referral Discount (${discounts.referralDiscountPercent}%)`} value={`-$${discounts.referralDiscountAmount.toFixed(2)}`} className="text-green-600" />
            )}
            {discounts.loyaltyDiscountAmount > 0 && (
              <Row label={`Loyalty Discount (${discounts.loyaltyDiscountPercent}%)`} value={`-$${discounts.loyaltyDiscountAmount.toFixed(2)}`} className="text-green-600" />
            )}
            <Row label="Total" value={`$${discounts.total.toFixed(2)}`} className="font-bold text-lg" />
          </div>

          {/* Payment method */}
          <div>
            <p className="font-medium text-sm mb-2">Payment Method</p>
            <div className="flex gap-2">
              {(["cash","card","online"] as PaymentMethod[]).map((m) => (
                <button key={m} onClick={() => setPaymentMethod(m)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium border capitalize transition-colors ${
                    paymentMethod === m ? "bg-primary text-white border-primary" : "hover:border-primary"
                  }`}>
                  {m === "cash" ? "💵 Cash" : m === "card" ? "💳 Card" : "📱 Online"}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep("services")} className="flex-1 border rounded-xl py-2.5 text-sm">← Back</button>
            <button onClick={handleCheckout} disabled={processing} className="flex-1 btn-primary disabled:opacity-50">
              {processing ? "Processing…" : `Charge $${discounts.total.toFixed(2)}`}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Receipt */}
      {step === "receipt" && receipt && (
        <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
          <div className="text-center py-2">
            <p className="text-4xl mb-2">✅</p>
            <h2 className="font-bold text-xl text-green-600">Payment Complete</h2>
          </div>

          <div className="border rounded-xl p-4 space-y-3 bg-gray-50">
            <div className="flex justify-between text-sm font-bold">
              <span>Receipt #{receipt.id.slice(0, 8).toUpperCase()}</span>
              <span>{new Date(receipt.createdAt).toLocaleString()}</span>
            </div>
            <div className="border-t pt-3 space-y-1.5">
              {receipt.lineItems.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span>${item.price.toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="border-t pt-3 space-y-1 text-sm">
              <Row label="Subtotal" value={`$${receipt.subtotal.toFixed(2)}`} />
              {receipt.referralDiscount > 0 && <Row label="Referral Discount" value={`-$${receipt.referralDiscount.toFixed(2)}`} className="text-green-600" />}
              {receipt.loyaltyDiscount > 0 && <Row label="Loyalty Discount" value={`-$${receipt.loyaltyDiscount.toFixed(2)}`} className="text-green-600" />}
              <Row label="Total Paid" value={`$${receipt.total.toFixed(2)}`} className="font-bold text-base" />
              <Row label="Payment" value={receipt.paymentMethod} />
              <Row label="Points Earned" value={`+${receipt.loyaltyPointsEarned} pts`} className="text-green-600" />
            </div>
          </div>

          <button onClick={reset} className="w-full btn-primary">Start New Transaction</button>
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
