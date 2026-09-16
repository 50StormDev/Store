"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usersCol } from "@/lib/collections";
import { generateReferralCode } from "@/engines/referral";

export default function LoginPage() {
  const { slug } = useParams<{ slug: string }>();
  const { tenant, loading: tenantLoading } = useTenant();
  const { user, role, signInEmail, signUpEmail, signInGoogle, loading } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Parse referral code from URL query param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) { setReferralCode(ref); setMode("signup"); }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (!user || !role) return;
    if (role === "admin") {
      router.replace(`/${slug}/admin/services`);
    } else if (role === "worker") {
      router.replace(`/${slug}/worker/dashboard`);
    } else {
      router.replace(`/${slug}/client/dashboard`);
    }
  }, [user, role, slug, router]);

  if (tenantLoading || loading) return <Spinner />;
  if (!tenant) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signInEmail(email, password, tenant!.id);
      } else {
        await signUpEmail(email, password, name, tenant!.id);
        // Create client profile
        const { getClientAuth } = await import("@/lib/firebase");
        const auth = getClientAuth();
        const uid = auth.currentUser!.uid;
        const code = generateReferralCode(tenant!.id, uid);
        await setDoc(doc(db, usersCol(tenant!.id), uid), {
          id: uid,
          tenantId: tenant!.id,
          uid,
          name,
          email,
          referralCode: code,
          referredBy: referralCode || null,
          loyaltyPoints: 0,
          loyaltyTier: "Bronze",
          notificationsEnabled: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        // Register referral if provided
        if (referralCode) {
          const { registerReferral } = await import("@/engines/referral");
          await registerReferral(tenant!.id, referralCode, uid, name);
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError("");
    try {
      await signInGoogle(tenant!.id);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <NavBar slug={slug} tenantName={tenant.name} logoUrl={tenant.theme.logoUrl} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            {tenant.theme.logoUrl && (
              <img
                src={tenant.theme.logoUrl}
                alt={tenant.name}
                width={64}
                height={64}
                className="rounded-full mx-auto mb-4"
              />
            )}
            <h1 className="text-3xl font-extrabold">{tenant.name}</h1>
            <p className="text-gray-500 mt-1">{mode === "login" ? "Sign in to your account" : "Create your account"}</p>
          </div>

          <div className="bg-white border rounded-2xl shadow-sm p-8 space-y-6">
            {/* Tab switcher */}
            <div className="flex rounded-xl overflow-hidden border">
              <button
                onClick={() => setMode("login")}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mode === "login" ? "bg-primary text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100"}`}
              >
                Sign In
              </button>
              <button
                onClick={() => setMode("signup")}
                className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mode === "signup" ? "bg-primary text-white" : "bg-gray-50 text-gray-600 hover:bg-gray-100"}`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <Input label="Full Name" type="text" value={name} onChange={setName} required />
              )}
              <Input label="Email" type="email" value={email} onChange={setEmail} required />
              <Input label="Password" type="password" value={password} onChange={setPassword} required />
              {mode === "signup" && (
                <Input label="Referral Code (optional)" type="text" value={referralCode} onChange={setReferralCode} />
              )}
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-primary py-2.5 text-base disabled:opacity-50"
              >
                {submitting ? "Please wait…" : mode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
              <div className="relative text-center text-sm text-gray-400 bg-white px-3">or</div>
            </div>

            <button
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-3 border rounded-xl py-2.5 hover:bg-gray-50 text-sm font-medium"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>

            {/* Recaptcha container (invisible) */}
            <div id="recaptcha-container" />
          </div>

          <p className="text-center text-sm text-gray-400 mt-6">
            By continuing, you agree to {tenant.name}&apos;s terms of service.
          </p>
        </div>
      </main>
    </div>
  );
}

function Input({ label, type, value, onChange, required }: {
  label: string; type: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );
}

function NavBar({ slug, tenantName, logoUrl }: { slug: string; tenantName: string; logoUrl?: string }) {
  return (
    <nav className="bg-primary text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
        {logoUrl && (
          <img
            src={logoUrl}
            alt={tenantName}
            width={36}
            height={36}
            className="rounded-full"
          />
        )}
        <Link href={`/${slug}`} className="font-bold text-lg">{tenantName}</Link>
      </div>
    </nav>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );
}
