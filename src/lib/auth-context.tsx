"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signOut as firebaseSignOut,
  RecaptchaVerifier,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  ConfirmationResult,
  Auth,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { db, getClientAuth } from "@/lib/firebase";
import { ClientProfile, Worker, UserRole } from "@/types/tenant";
import { usersCol, workersCol } from "@/lib/collections";

const useMockDesignMode =
  process.env.NEXT_PUBLIC_DISABLE_FIREBASE === "true";

interface AuthContextValue {
  user: User | null;
  profile: ClientProfile | Worker | null;
  role: UserRole | null;
  tenantId: string | null;
  loading: boolean;
  signInEmail: (email: string, password: string, tenantId: string) => Promise<void>;
  signUpEmail: (email: string, password: string, name: string, tenantId: string) => Promise<void>;
  signInGoogle: (tenantId: string) => Promise<void>;
  signInPhone: (phone: string, tenantId: string) => Promise<ConfirmationResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({} as AuthContextValue);

export function AuthProvider({
  tenantId,
  children,
}: {
  tenantId: string;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ClientProfile | Worker | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  function ensureAuth(): Auth {
    return getClientAuth();
  }

  useEffect(() => {
    if (useMockDesignMode) {
      setLoading(false);
      return;
    }

    let unsub = () => {};
    try {
      const auth = ensureAuth();
      unsub = onAuthStateChanged(auth, async (u) => {
        setUser(u);
        if (u && tenantId) {
          await resolveProfile(u.uid, tenantId);
        } else {
          setProfile(null);
          setRole(null);
        }
        setLoading(false);
      });
    } catch (err) {
      console.error("Failed to initialize Firebase Auth", err);
      setLoading(false);
    }
    return () => unsub();
  }, [tenantId]);

  async function resolveProfile(uid: string, tid: string) {
    // Check worker first (includes admins)
    const workerDoc = await getDoc(doc(db, workersCol(tid), uid));
    if (workerDoc.exists()) {
      const data = { id: workerDoc.id, ...workerDoc.data() } as Worker;
      setProfile(data);
      setRole(data.role as UserRole);
      return;
    }
    // Then check client profile
    const clientDoc = await getDoc(doc(db, usersCol(tid), uid));
    if (clientDoc.exists()) {
      setProfile({ id: clientDoc.id, ...clientDoc.data() } as ClientProfile);
      setRole("client");
    }
  }

  async function signInEmail(email: string, password: string, tid: string) {
    if (useMockDesignMode) {
      if (email === "teste@teste.com" && password === "teste123") {
        setUser({ uid: "mock-client-uid", email } as User);
        setRole("admin");
        setProfile({
          id: "mock-client-uid",
          uid: "mock-client-uid",
          tenantId: tid,
          name: "Test Admin",
          email,
          role: "admin",
          phone: "+1-555-0101",
          avatarUrl: "",
          defaultAvailability: {
            monday: { open: true, start: "09:00", end: "18:00" },
            tuesday: { open: true, start: "09:00", end: "18:00" },
            wednesday: { open: true, start: "09:00", end: "18:00" },
            thursday: { open: true, start: "09:00", end: "18:00" },
            friday: { open: true, start: "09:00", end: "18:00" },
            saturday: { open: true, start: "09:00", end: "18:00" },
            sunday: { open: false, start: "09:00", end: "18:00" },
          },
          active: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        return;
      }

      throw new Error("Invalid mock credentials.");
    }

    const auth = ensureAuth();
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await resolveProfile(cred.user.uid, tid);
  }

  async function signUpEmail(email: string, password: string, name: string, tid: string) {
    if (useMockDesignMode) {
      setUser({ uid: "mock-client-uid", email } as User);
      setRole("client");
      setProfile({
        id: "mock-client-uid",
        uid: "mock-client-uid",
        tenantId: tid,
        name,
        email,
        notificationsEnabled: true,
        referralCode: "MOCKREF",
        loyaltyPoints: 0,
        loyaltyTier: "Bronze",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const auth = ensureAuth();
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    // Profile creation handled by caller
    await resolveProfile(cred.user.uid, tid);
  }

  async function signInGoogle(tid: string) {
    if (useMockDesignMode) {
      setUser({ uid: "mock-google-client", email: "mock@google.local" } as User);
      setRole("client");
      setProfile({
        id: "mock-google-client",
        uid: "mock-google-client",
        tenantId: tid,
        name: "Mock Google User",
        email: "mock@google.local",
        notificationsEnabled: true,
        referralCode: "MOCKREF",
        loyaltyPoints: 0,
        loyaltyTier: "Bronze",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    const auth = ensureAuth();
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    await resolveProfile(cred.user.uid, tid);
  }

  async function signInPhone(phone: string, _tid: string) {
    if (useMockDesignMode) {
      throw new Error(`Phone auth is disabled in mock mode (${phone}).`);
    }

    const auth = ensureAuth();
    const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    });
    return signInWithPhoneNumber(auth, phone, verifier);
  }

  async function signOut() {
    if (useMockDesignMode) {
      setUser(null);
      setProfile(null);
      setRole(null);
      return;
    }

    const auth = ensureAuth();
    await firebaseSignOut(auth);
    setProfile(null);
    setRole(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, role, tenantId, loading, signInEmail, signUpEmail, signInGoogle, signInPhone, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
