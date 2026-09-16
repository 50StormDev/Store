"use server";

/**
 * Server Action: Create a new worker account.
 * Uses firebase-admin to create the Auth user without affecting
 * the admin's client-side session.
 */

import { initializeApp, getApps, getApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getAdminApp() {
  if (getApps().length) return getApp();
  return initializeApp({ credential: applicationDefault() });
}

export interface CreateWorkerInput {
  tenantId: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  bio: string;
  whatsapp: string;
  role: "worker" | "admin";
}

export interface CreateWorkerResult {
  uid: string;
  error?: string;
}

export async function createWorkerAction(
  input: CreateWorkerInput
): Promise<CreateWorkerResult> {
  try {
    const app = getAdminApp();
    const authAdmin = getAuth(app);
    const dbAdmin = getFirestore(app);

    const userRecord = await authAdmin.createUser({
      email: input.email,
      password: input.password,
      displayName: input.name,
    });

    const uid = userRecord.uid;
    const now = new Date().toISOString();

    const days = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
    const defaultAvailability = Object.fromEntries(
      days.map((d) => [d, { open: d !== "sunday", start: "09:00", end: "18:00" }])
    );

    await dbAdmin
      .collection(`tenants/${input.tenantId}/workers`)
      .doc(uid)
      .set({
        id: uid,
        uid,
        tenantId: input.tenantId,
        name: input.name,
        email: input.email,
        phone: input.phone,
        bio: input.bio,
        whatsapp: input.whatsapp,
        role: input.role,
        avatarUrl: "",
        defaultAvailability,
        active: true,
        createdAt: now,
        updatedAt: now,
      });

    return { uid };
  } catch (err) {
    return { uid: "", error: (err as Error).message };
  }
}
