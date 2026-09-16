"use client";

import { useParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";

const CLIENT_NAV = (slug: string) => [
  { href: `/${slug}/client/dashboard`, label: "Dashboard", icon: "🏠" },
  { href: `/${slug}/client/schedule`, label: "Schedule", icon: "📅" },
  { href: `/${slug}/client/loyalty`, label: "Loyalty", icon: "⭐" },
  { href: `/${slug}/client/referrals`, label: "Referrals", icon: "🎁" },
  { href: `/${slug}/client/receipts`, label: "Receipts", icon: "🧾" },
  { href: `/${slug}/client/profile`, label: "Profile", icon: "👤" },
];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <PortalLayout navItems={CLIENT_NAV(slug)} portalTitle="Client Portal" requiredRole="client">
      {children}
    </PortalLayout>
  );
}
