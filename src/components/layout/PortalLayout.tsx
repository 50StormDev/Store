"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useEffect } from "react";

const useMockDesignMode =
  process.env.NEXT_PUBLIC_DISABLE_FIREBASE === "true";

interface NavItem { href: string; label: string; icon: string; }

export default function PortalLayout({
  children,
  navItems,
  portalTitle,
  requiredRole,
}: {
  children: React.ReactNode;
  navItems: NavItem[];
  portalTitle: string;
  requiredRole: "client" | "worker" | "admin";
}) {
  const { slug } = useParams<{ slug: string }>();
  const { user, role, loading, signOut } = useAuth();
  const { tenant } = useTenant();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (useMockDesignMode) return;
    if (loading) return;
    if (!user) {
      router.replace(`/${slug}/login`);
      return;
    }
    if (requiredRole === "client" && role !== "client") {
      router.replace(`/${slug}/worker/dashboard`);
    }
    if ((requiredRole === "worker" || requiredRole === "admin") && role === "client") {
      router.replace(`/${slug}/client/dashboard`);
    }
  }, [user, role, loading, slug, router, requiredRole]);

  if (!useMockDesignMode && (loading || !user)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col hidden md:flex">
        <div className="px-6 py-5 border-b border-gray-700">
          <p className="text-xs uppercase tracking-widest text-gray-400 mb-1">{portalTitle}</p>
          <p className="font-bold text-lg truncate">{tenant?.name}</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? "bg-primary text-white" : "text-gray-300 hover:bg-gray-800"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-4 border-t border-gray-700">
          <button
            onClick={() => signOut().then(() => router.push(`/${slug}/login`))}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-white"
          >
            <span>🚪</span> Sign Out
          </button>
          <Link
            href={`/${slug}`}
            className="mt-2 flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-gray-400 hover:bg-gray-800 hover:text-white"
          >
            <span>🏠</span> Public Site
          </Link>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile top bar */}
        <header className="md:hidden bg-gray-900 text-white px-4 py-3 flex items-center justify-between">
          <p className="font-bold">{portalTitle}</p>
          <button
            onClick={() => signOut().then(() => router.push(`/${slug}/login`))}
            className="text-sm text-gray-300"
          >
            Sign Out
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
          {children}
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden bg-white border-t flex">
          {navItems.slice(0, 5).map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center py-2 text-xs ${active ? "text-primary font-semibold" : "text-gray-500"}`}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="mt-0.5 truncate w-full text-center px-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
