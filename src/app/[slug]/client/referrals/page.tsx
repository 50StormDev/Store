"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { referralsCol } from "@/lib/collections";
import { ClientProfile, ReferralRecord } from "@/types/tenant";
import QRCode from "qrcode";

export default function ReferralsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { profile } = useAuth();
  const { tenant, referralConfig } = useTenant();
  const client = profile as ClientProfile | null;
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const referralLink = client
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/${slug}/login?ref=${client.referralCode}`
    : "";

  useEffect(() => {
    if (!tenant || !client) return;
    getDocs(
      query(collection(db, referralsCol(tenant.id)), where("referrerId", "==", client.id))
    ).then((snap) => {
      setReferrals(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ReferralRecord)));
    });
  }, [tenant, client]);

  useEffect(() => {
    if (!referralLink) return;
    QRCode.toDataURL(referralLink, { width: 200 }).then(setQrDataUrl);
  }, [referralLink]);

  if (!client || !tenant || !referralConfig) return null;

  const qualifiedCount = referrals.filter((r) => r.status === "qualified").length;
  const discountEarned = Math.min(
    qualifiedCount * referralConfig.discountPerReferralPercent,
    100
  );
  const isFullReward = qualifiedCount >= referralConfig.maxReferralsForFullDiscount;

  function copyLink() {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Referral Program 🎁</h1>

      {!referralConfig.enabled && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4 text-yellow-800 text-sm">
          The referral program is currently disabled for this store.
        </div>
      )}

      {referralConfig.enabled && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <StatCard label="Friends Referred" value={referrals.length.toString()} />
            <StatCard label="Qualified" value={qualifiedCount.toString()} />
            <StatCard label="Discount Earned" value={`${discountEarned}%`} />
          </div>

          {isFullReward && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-green-800 text-sm font-medium">
              🎉 Congratulations! You&apos;ve earned a{" "}
              {referralConfig.fullDiscountRewardType === "free_basic_service"
                ? "free basic service"
                : "free extra service"}! Show this to your worker at checkout.
            </div>
          )}

          {/* Referral link */}
          <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="font-bold text-lg">Your Referral Link</h2>
            <div className="flex gap-2">
              <input
                readOnly
                value={referralLink}
                className="flex-1 border rounded-xl px-3 py-2 text-sm bg-gray-50 font-mono text-xs"
              />
              <button onClick={copyLink} className="btn-primary text-sm px-4">
                {copied ? "✓ Copied" : "Copy"}
              </button>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-gray-500">Or share your QR code:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="Referral QR Code" className="border rounded-xl p-2" />
                <a
                  href={qrDataUrl}
                  download="referral-qr.png"
                  className="text-primary text-sm hover:underline"
                >
                  Download QR
                </a>
              </div>
            )}
          </div>

          {/* How it works */}
          <div className="bg-white border rounded-2xl p-6 shadow-sm">
            <h2 className="font-bold text-lg mb-3">How It Works</h2>
            <ol className="space-y-2 text-sm text-gray-700 list-decimal list-inside">
              <li>Share your referral link or QR code with friends.</li>
              <li>When they sign up and complete their first purchase, you earn a {referralConfig.discountPerReferralPercent}% discount.</li>
              <li>Refer {referralConfig.maxReferralsForFullDiscount} friends to earn a{" "}
                {referralConfig.fullDiscountRewardType === "free_basic_service"
                  ? "free basic service"
                  : "free extra service"}!
              </li>
            </ol>
          </div>

          {/* Referral list */}
          {referrals.length > 0 && (
            <div className="bg-white border rounded-2xl p-6 shadow-sm">
              <h2 className="font-bold text-lg mb-4">Your Referrals</h2>
              <div className="space-y-2">
                {referrals.map((r) => (
                  <div key={r.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{r.referredClientName}</p>
                      <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      r.status === "qualified" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border rounded-2xl p-4 shadow-sm text-center">
      <p className="text-2xl font-bold text-primary">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </div>
  );
}
