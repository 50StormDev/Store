"use client";

import { useParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";

const WORKER_NAV = (slug: string) => [
  { href: `/${slug}/worker/dashboard`, label: "Dashboard", icon: "🏠" },
  { href: `/${slug}/worker/schedule`, label: "Today", icon: "📋" },
  { href: `/${slug}/worker/agenda`, label: "Agenda", icon: "📅" },
  { href: `/${slug}/worker/stats`, label: "Stats", icon: "📊" },
  { href: `/${slug}/pos`, label: "POS", icon: "💳" },
];

export default function WorkerLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <PortalLayout navItems={WORKER_NAV(slug)} portalTitle="Worker Portal" requiredRole="worker">
      {children}
    </PortalLayout>
  );
}
