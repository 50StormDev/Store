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
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { ClientProfile, Worker, UserRole } from "@/types/tenant";
import { usersCol, workersCol } from "@/lib/collections";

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

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && tenantId) {
        await resolveProfile(u.uid, tenantId);
      } else {
        setProfile(null);
        setRole(null);
      }
      setLoading(false);
    });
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
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await resolveProfile(cred.user.uid, tid);
  }

  async function signUpEmail(email: string, password: string, name: string, tid: string) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    // Profile creation handled by caller
    await resolveProfile(cred.user.uid, tid);
  }

  async function signInGoogle(tid: string) {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    await resolveProfile(cred.user.uid, tid);
  }

  async function signInPhone(phone: string, _tid: string) {
    const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    });
    return signInWithPhoneNumber(auth, phone, verifier);
  }

  async function signOut() {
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
