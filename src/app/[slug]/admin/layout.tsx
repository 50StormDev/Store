"use client";

import { useParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";

const ADMIN_NAV = (slug: string) => [
  { href: `/${slug}/admin/services`, label: "Services", icon: "✂️" },
  { href: `/${slug}/admin/workers`, label: "Workers", icon: "👥" },
  { href: `/${slug}/admin/landing`, label: "Landing Page", icon: "🏠" },
  { href: `/${slug}/admin/settings`, label: "Settings", icon: "⚙️" },
  { href: `/${slug}/admin/loyalty`, label: "Loyalty", icon: "⭐" },
  { href: `/${slug}/admin/referrals`, label: "Referrals", icon: "🎁" },
  { href: `/${slug}/admin/nfc`, label: "NFC Tags", icon: "📡" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <PortalLayout navItems={ADMIN_NAV(slug)} portalTitle="Admin Portal" requiredRole="admin">
      {children}
    </PortalLayout>
  );
}
