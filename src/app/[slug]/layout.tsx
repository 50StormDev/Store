"use client";

import { TenantProvider } from "@/lib/tenant-context";
import { AuthProvider } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-context";
import { useParams } from "next/navigation";

function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { tenant, loading } = useTenant();
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!tenant) return <div className="p-8 text-center text-red-600">Store not found.</div>;
  return <AuthProvider tenantId={tenant.id}>{children}</AuthProvider>;
}

export default function SlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ slug: string }>();
  return (
    <TenantProvider slug={params.slug}>
      <AuthWrapper>{children}</AuthWrapper>
    </TenantProvider>
  );
}
