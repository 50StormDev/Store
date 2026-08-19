"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";

export default function LocationPage() {
  const { slug } = useParams<{ slug: string }>();
  const { tenant, landingConfig, loading } = useTenant();

  if (loading) return <Spinner />;
  if (!tenant) return null;

  const mapsQuery = encodeURIComponent(
    `${tenant.address}, ${tenant.city}, ${tenant.state} ${tenant.zip}`
  );
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const embedUrl = tenant.lat && tenant.lng
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${tenant.lng - 0.01},${tenant.lat - 0.01},${tenant.lng + 0.01},${tenant.lat + 0.01}&layer=mapnik&marker=${tenant.lat},${tenant.lng}`
    : null;

  return (
    <div className="min-h-screen">
      <NavBar slug={slug} tenantName={tenant.name} logoUrl={tenant.theme.logoUrl} />

      <header className="bg-primary text-white py-16 text-center px-4">
        <h1 className="text-4xl font-extrabold">Find Us</h1>
        <p className="mt-2 text-lg opacity-80">We&apos;re always happy to see you</p>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Address & contact */}
          <div className="space-y-6">
            <div className="border rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-primary mb-3">Address</h2>
              <p className="text-gray-700">{tenant.address}</p>
              <p className="text-gray-700">{tenant.city}, {tenant.state} {tenant.zip}</p>
              <p className="text-gray-700">{tenant.country}</p>
              {tenant.locationNotes && (
                <p className="mt-3 text-sm text-gray-500 italic">{tenant.locationNotes}</p>
              )}
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block btn-primary text-sm"
              >
                Get Directions
              </a>
            </div>

            <div className="border rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-primary mb-3">Contact</h2>
              <p className="text-gray-700">📞 {tenant.phone}</p>
              <p className="text-gray-700">✉️ {tenant.email}</p>
            </div>

            <div className="border rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-primary mb-3">Hours</h2>
              {Object.entries(tenant.openingHours).map(([day, h]) => (
                <div key={day} className="flex justify-between text-sm capitalize border-b last:border-0 py-1">
                  <span className="font-medium">{day}</span>
                  <span className="text-gray-600">{h.open ? `${h.start} – ${h.end}` : "Closed"}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Map */}
          <div className="rounded-2xl overflow-hidden border shadow-sm h-96 md:h-auto">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                className="w-full h-full"
                title="Store location"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                <div className="text-center p-8">
                  <p className="text-4xl mb-3">📍</p>
                  <p className="font-medium">{tenant.address}</p>
                  <p>{tenant.city}, {tenant.state}</p>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block btn-primary text-sm">
                    Open in Maps
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer slug={slug} tenantName={tenant.name} footerText={landingConfig?.footerText} />
    </div>
  );
}

function NavBar({ slug, tenantName, logoUrl }: { slug: string; tenantName: string; logoUrl?: string }) {
  return (
    <nav className="bg-primary text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {logoUrl && <Image src={logoUrl} alt={tenantName} width={36} height={36} className="rounded-full" />}
          <Link href={`/${slug}`} className="font-bold text-lg">{tenantName}</Link>
        </div>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link href={`/${slug}/about`} className="hover:opacity-75">About</Link>
          <Link href={`/${slug}/pricing`} className="hover:opacity-75">Pricing</Link>
          <Link href={`/${slug}/location`} className="hover:opacity-75">Location</Link>
          <Link href={`/${slug}/login`} className="bg-white text-primary px-3 py-1 rounded-lg hover:opacity-90">Login</Link>
        </div>
      </div>
    </nav>
  );
}

function Footer({ slug, tenantName, footerText }: { slug: string; tenantName: string; footerText?: string }) {
  return (
    <footer className="bg-gray-900 text-gray-400 py-8 px-4 text-center text-sm">
      <p>{footerText ?? `© ${new Date().getFullYear()} ${tenantName}. All rights reserved.`}</p>
      <div className="flex gap-4 justify-center mt-3">
        <Link href={`/${slug}/about`} className="hover:text-white">About</Link>
        <Link href={`/${slug}/pricing`} className="hover:text-white">Pricing</Link>
        <Link href={`/${slug}/location`} className="hover:text-white">Location</Link>
      </div>
    </footer>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );
}
