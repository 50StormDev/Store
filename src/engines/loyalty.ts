/**
 * Loyalty Engine
 * Handles point accrual, tier resolution, and redemption.
 */

import {
  doc,
  updateDoc,
  addDoc,
  collection,
  increment,
  getDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { loyaltyTransactionsCol, usersCol, loyaltyConfigDoc } from "@/lib/collections";
import { LoyaltyConfig, LoyaltyTier, LoyaltyTransaction } from "@/types/tenant";

/** Resolve the tier name for a given point total. */
export function resolveTier(points: number, config: LoyaltyConfig): LoyaltyTier {
  // Sort tiers descending by minPoints; return first one the client qualifies for
  const sorted = [...config.tiers].sort((a, b) => b.minPoints - a.minPoints);
  return sorted.find((t) => points >= t.minPoints) ?? config.tiers[0];
}

/** Calculate points earned for an amount. */
export function calculatePointsEarned(amount: number, config: LoyaltyConfig): number {
  return Math.floor(amount * config.pointsPerCurrencyUnit);
}

/** Award points to a client and update their tier. */
export async function awardPoints(
  tenantId: string,
  clientId: string,
  amount: number,
  receiptId: string
): Promise<number> {
  // Load loyalty config
  const configSnap = await getDoc(doc(db, loyaltyConfigDoc(tenantId)));
  if (!configSnap.exists()) return 0;
  const config = configSnap.data() as LoyaltyConfig;

  const pointsEarned = calculatePointsEarned(amount, config);
  if (pointsEarned === 0) return 0;

  const now = new Date().toISOString();

  // Record transaction
  const tx: Omit<LoyaltyTransaction, "id"> = {
    tenantId,
    clientId,
    type: "earned",
    points: pointsEarned,
    description: `Earned for receipt ${receiptId}`,
    receiptId,
    createdAt: now,
  };
  await addDoc(collection(db, loyaltyTransactionsCol(tenantId)), tx);

  // Update client document using atomic increment then re-read to update tier
  const clientRef = doc(db, usersCol(tenantId), clientId);
  await updateDoc(clientRef, { loyaltyPoints: increment(pointsEarned) });

  // Re-read to determine new tier
  const clientSnap = await getDoc(clientRef);
  if (clientSnap.exists()) {
    const newPoints = clientSnap.data().loyaltyPoints as number;
    const tier = resolveTier(newPoints, config);
    await updateDoc(clientRef, { loyaltyTier: tier.name });
  }

  return pointsEarned;
}

/** Redeem points from a client's balance. */
export async function redeemPoints(
  tenantId: string,
  clientId: string,
  points: number,
  description: string
): Promise<void> {
  const clientRef = doc(db, usersCol(tenantId), clientId);
  const clientSnap = await getDoc(clientRef);
  if (!clientSnap.exists()) throw new Error("Client not found");

  const currentPoints = clientSnap.data().loyaltyPoints as number;
  if (currentPoints < points) throw new Error("Insufficient loyalty points");

  const now = new Date().toISOString();
  const tx: Omit<LoyaltyTransaction, "id"> = {
    tenantId,
    clientId,
    type: "redeemed",
    points,
    description,
    createdAt: now,
  };
  await addDoc(collection(db, loyaltyTransactionsCol(tenantId)), tx);
  await updateDoc(clientRef, { loyaltyPoints: increment(-points) });
}

/** Get loyalty discount percent for a client based on their tier. */
export async function getLoyaltyDiscountPercent(
  tenantId: string,
  loyaltyPoints: number
): Promise<number> {
  const configSnap = await getDoc(doc(db, loyaltyConfigDoc(tenantId)));
  if (!configSnap.exists()) return 0;
  const config = configSnap.data() as LoyaltyConfig;
  const tier = resolveTier(loyaltyPoints, config);
  return tier.discountPercent ?? 0;
}
