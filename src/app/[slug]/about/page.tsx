"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";

export default function AboutPage() {
  const { slug } = useParams<{ slug: string }>();
  const { tenant, landingConfig, loading } = useTenant();

  if (loading) return <Spinner />;
  if (!tenant) return null;

  const about = landingConfig?.about;

  return (
    <div className="min-h-screen">
      <NavBar slug={slug} tenantName={tenant.name} logoUrl={tenant.theme.logoUrl} />

      <header className="bg-primary text-white py-16 text-center px-4">
        <h1 className="text-4xl font-extrabold">About {tenant.name}</h1>
        <p className="mt-2 text-lg opacity-80">{tenant.category}</p>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 space-y-12">
        {/* About body */}
        {about && (
          <section className="flex flex-col md:flex-row gap-8 items-start">
            {about.imageUrl && (
              <Image
                src={about.imageUrl}
                alt="About"
                width={400}
                height={300}
                className="rounded-2xl object-cover w-full md:w-1/2"
              />
            )}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-primary">{about.title}</h2>
              <p className="text-gray-700 leading-relaxed">{about.body}</p>
              {about.mission && (
                <div>
                  <h3 className="font-semibold text-lg mt-4">Our Mission</h3>
                  <p className="text-gray-600">{about.mission}</p>
                </div>
              )}
              {about.history && (
                <div>
                  <h3 className="font-semibold text-lg mt-4">Our History</h3>
                  <p className="text-gray-600">{about.history}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Store details */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <InfoCard title="Contact">
            <p>{tenant.phone}</p>
            <p>{tenant.email}</p>
            {tenant.website && <a href={tenant.website} className="text-primary underline">{tenant.website}</a>}
          </InfoCard>
          <InfoCard title="Address">
            <p>{tenant.address}</p>
            <p>{tenant.city}, {tenant.state} {tenant.zip}</p>
            <p>{tenant.country}</p>
          </InfoCard>
        </section>

        {/* Opening hours */}
        <section>
          <h2 className="text-2xl font-bold text-primary mb-4">Opening Hours</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.entries(tenant.openingHours).map(([day, hours]) => (
              <div key={day} className="flex justify-between border-b pb-2 capitalize">
                <span className="font-medium">{day}</span>
                <span className="text-gray-600">
                  {hours.open ? `${hours.start} – ${hours.end}` : "Closed"}
                </span>
              </div>
            ))}
          </div>
        </section>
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

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border rounded-2xl p-6 shadow-sm">
      <h3 className="font-bold text-lg mb-3 text-primary">{title}</h3>
      <div className="space-y-1 text-gray-700 text-sm">{children}</div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );
}
