"use client";

import { useParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";

const POS_NAV = (slug: string) => [
  { href: `/${slug}/pos`, label: "POS", icon: "💳" },
  { href: `/${slug}/worker/dashboard`, label: "Dashboard", icon: "🏠" },
];

export default function POSLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <PortalLayout navItems={POS_NAV(slug)} portalTitle="Point of Sale" requiredRole="worker">
      {children}
    </PortalLayout>
  );
}
