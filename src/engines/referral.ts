/**
 * Referral Engine
 * Handles referral code generation, tracking, discount calculation, and rewards.
 */

import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  getDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { referralsCol, usersCol, referralConfigDoc } from "@/lib/collections";
import { ReferralConfig, ReferralRecord } from "@/types/tenant";

/** Generate a unique referral code for a client. */
export function generateReferralCode(tenantId: string, clientId: string): string {
  const base = `${tenantId.slice(0, 4)}-${clientId.slice(0, 6)}`.toUpperCase();
  return base;
}

/**
 * Register a new referral when a client signs up using a referral code.
 * Associates the new client with the referrer.
 */
export async function registerReferral(
  tenantId: string,
  referralCode: string,
  newClientId: string,
  newClientName: string
): Promise<void> {
  // Find referrer by referral code
  const usersRef = collection(db, usersCol(tenantId));
  const q = query(usersRef, where("referralCode", "==", referralCode));
  const snap = await getDocs(q);
  if (snap.empty) return; // invalid code, silently ignore

  const referrerId = snap.docs[0].id;
  if (referrerId === newClientId) return; // can't refer yourself

  const now = new Date().toISOString();
  const record: Omit<ReferralRecord, "id"> = {
    tenantId,
    referrerId,
    referredClientId: newClientId,
    referredClientName: newClientName,
    status: "pending",
    discountApplied: false,
    createdAt: now,
  };
  await addDoc(collection(db, referralsCol(tenantId)), record);

  // Link referred client back to referrer code
  await updateDoc(doc(db, usersCol(tenantId), newClientId), {
    referredBy: referralCode,
  });
}

/**
 * Called when a referred client completes their first qualifying transaction.
 * Marks the referral as qualified.
 */
export async function qualifyReferral(
  tenantId: string,
  referredClientId: string
): Promise<void> {
  const q = query(
    collection(db, referralsCol(tenantId)),
    where("referredClientId", "==", referredClientId),
    where("status", "==", "pending")
  );
  const snap = await getDocs(q);
  if (snap.empty) return;

  const now = new Date().toISOString();
  for (const d of snap.docs) {
    await updateDoc(doc(db, referralsCol(tenantId), d.id), {
      status: "qualified",
      qualifiedAt: now,
    });
  }
}

/** Count qualified referrals for a referrer. */
export async function countQualifiedReferrals(
  tenantId: string,
  referrerId: string
): Promise<number> {
  const q = query(
    collection(db, referralsCol(tenantId)),
    where("referrerId", "==", referrerId),
    where("status", "==", "qualified")
  );
  const snap = await getDocs(q);
  return snap.size;
}

/**
 * Calculate the referral discount percent for a referrer.
 * Only counts qualified referrals that have NOT yet been applied
 * (discountApplied == false), so each referral can only be used once.
 * Returns 0–100.
 */
export async function getReferralDiscountPercent(
  tenantId: string,
  referrerId: string
): Promise<{ discountPercent: number; isFullReward: boolean; unappliedCount: number }> {
  const configSnap = await getDoc(doc(db, referralConfigDoc(tenantId)));
  if (!configSnap.exists()) return { discountPercent: 0, isFullReward: false, unappliedCount: 0 };
  const config = configSnap.data() as ReferralConfig;
  if (!config.enabled) return { discountPercent: 0, isFullReward: false, unappliedCount: 0 };

  // Count only unapplied qualified referrals to avoid reuse
  const q = query(
    collection(db, referralsCol(tenantId)),
    where("referrerId", "==", referrerId),
    where("status", "==", "qualified"),
    where("discountApplied", "==", false)
  );
  const snap = await getDocs(q);
  const unappliedCount = snap.size;

  if (unappliedCount === 0) return { discountPercent: 0, isFullReward: false, unappliedCount: 0 };

  if (unappliedCount >= config.maxReferralsForFullDiscount) {
    return { discountPercent: 100, isFullReward: true, unappliedCount };
  }

  const discount = Math.min(
    unappliedCount * config.discountPerReferralPercent,
    100
  );
  return { discountPercent: discount, isFullReward: false, unappliedCount };
}

/**
 * Mark exactly `countToApply` referral records as applied.
 * This prevents double-counting on future purchases while preserving
 * any referrals beyond the applied set for later use.
 */
export async function markReferralDiscountApplied(
  tenantId: string,
  referrerId: string,
  countToApply: number
): Promise<void> {
  if (countToApply <= 0) return;
  const q = query(
    collection(db, referralsCol(tenantId)),
    where("referrerId", "==", referrerId),
    where("status", "==", "qualified"),
    where("discountApplied", "==", false)
  );
  const snap = await getDocs(q);
  // Apply only the first `countToApply` records (chronological order preserved by query)
  const toMark = snap.docs.slice(0, countToApply);
  for (const d of toMark) {
    await updateDoc(doc(db, referralsCol(tenantId), d.id), {
      discountApplied: true,
    });
  }
}

