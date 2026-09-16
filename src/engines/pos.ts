/**
 * POS (Point of Sale) Engine
 * Handles transaction flow: identify client → build cart → apply discounts → generate receipt.
 */

import { addDoc, collection, doc, getDoc, query, where, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { receiptsCol, usersCol } from "@/lib/collections";
import {
  ClientProfile,
  PaymentMethod,
  Receipt,
  ReceiptLineItem,
  Service,
} from "@/types/tenant";
import { awardPoints, getLoyaltyDiscountPercent } from "./loyalty";
import { getReferralDiscountPercent, markReferralDiscountApplied, qualifyReferral } from "./referral";
import { updateAppointmentStatus } from "./scheduling";

export interface POSCart {
  tenantId: string;
  client: ClientProfile;
  workerId: string;
  workerName: string;
  lineItems: ReceiptLineItem[];
  appointmentId?: string;
}

export interface POSDiscounts {
  referralDiscountPercent: number;
  loyaltyDiscountPercent: number;
  referralDiscountAmount: number;
  loyaltyDiscountAmount: number;
  totalDiscount: number;
  total: number;
  referralUnappliedCount: number; // how many referral records should be burned on checkout
}

/** Calculate the total and discounts for a cart. */
export async function calculateCart(cart: POSCart): Promise<POSDiscounts> {
  const subtotal = cart.lineItems.reduce((sum, item) => sum + item.price, 0);

  const [{ discountPercent: refPct, unappliedCount }, loyaltyPct] = await Promise.all([
    getReferralDiscountPercent(cart.tenantId, cart.client.id),
    getLoyaltyDiscountPercent(cart.tenantId, cart.client.loyaltyPoints),
  ]);

  const referralDiscountAmount = Math.round((subtotal * refPct) / 100 * 100) / 100;
  const afterReferral = subtotal - referralDiscountAmount;
  const loyaltyDiscountAmount = Math.round((afterReferral * loyaltyPct) / 100 * 100) / 100;
  const totalDiscount = referralDiscountAmount + loyaltyDiscountAmount;
  const total = Math.max(0, subtotal - totalDiscount);

  return {
    referralDiscountPercent: refPct,
    loyaltyDiscountPercent: loyaltyPct,
    referralDiscountAmount,
    loyaltyDiscountAmount,
    totalDiscount,
    total,
    referralUnappliedCount: unappliedCount,
  };
}

/** Finalize the transaction: create receipt, award points, update appointment. */
export async function checkoutPOS(
  cart: POSCart,
  discounts: POSDiscounts,
  paymentMethod: PaymentMethod
): Promise<Receipt> {
  const subtotal = cart.lineItems.reduce((sum, i) => sum + i.price, 0);
  const now = new Date().toISOString();

  const receipt: Omit<Receipt, "id"> = {
    tenantId: cart.tenantId,
    clientId: cart.client.id,
    clientName: cart.client.name,
    workerId: cart.workerId,
    workerName: cart.workerName,
    appointmentId: cart.appointmentId,
    lineItems: cart.lineItems,
    subtotal,
    referralDiscount: discounts.referralDiscountAmount,
    loyaltyDiscount: discounts.loyaltyDiscountAmount,
    totalDiscount: discounts.totalDiscount,
    total: discounts.total,
    paymentMethod,
    loyaltyPointsEarned: 0, // will update below
    createdAt: now,
  };

  const receiptRef = await addDoc(
    collection(db, receiptsCol(cart.tenantId)),
    receipt
  );
  const receiptId = receiptRef.id;

  // Award loyalty points on the total paid (after discounts)
  const pointsEarned = await awardPoints(
    cart.tenantId,
    cart.client.id,
    discounts.total,
    receiptId
  );

  // Update receipt with points earned
  await updateDoc(doc(db, receiptsCol(cart.tenantId), receiptId), {
    loyaltyPointsEarned: pointsEarned,
  });

  // Mark only the referral records that contributed to the applied discount
  if (discounts.referralDiscountAmount > 0) {
    await markReferralDiscountApplied(cart.tenantId, cart.client.id, discounts.referralUnappliedCount);
  }

  // Qualify any pending referral for this client (their first transaction)
  await qualifyReferral(cart.tenantId, cart.client.id);

  // Mark appointment completed if linked
  if (cart.appointmentId) {
    await updateAppointmentStatus(cart.tenantId, cart.appointmentId, "completed");
  }

  return { ...receipt, id: receiptId, loyaltyPointsEarned: pointsEarned };
}

/** Find a client by phone number or name (fuzzy). */
export async function findClientForPOS(
  tenantId: string,
  search: string
): Promise<ClientProfile[]> {
  // Search by phone first (exact)
  const byPhone = query(
    collection(db, usersCol(tenantId)),
    where("phone", "==", search)
  );
  const phoneSnap = await getDocs(byPhone);
  if (!phoneSnap.empty) {
    return phoneSnap.docs.map(
      (d) => ({ id: d.id, ...d.data() } as ClientProfile)
    );
  }

  // Fallback: get all clients and filter by name (small tenant scenario)
  const allSnap = await getDocs(collection(db, usersCol(tenantId)));
  const lower = search.toLowerCase();
  return allSnap.docs
    .map((d) => ({ id: d.id, ...d.data() } as ClientProfile))
    .filter((c) => c.name?.toLowerCase().includes(lower));
}
