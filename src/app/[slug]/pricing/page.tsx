"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { servicesCol } from "@/lib/collections";
import { Service } from "@/types/tenant";

export default function PricingPage() {
  const { slug } = useParams<{ slug: string }>();
  const { tenant, landingConfig, loading } = useTenant();
  const [services, setServices] = useState<Service[]>([]);
  const [loadingSvc, setLoadingSvc] = useState(true);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");

  useEffect(() => {
    if (!tenant) return;
    getDocs(
      query(collection(db, servicesCol(tenant.id)), where("active", "==", true))
    ).then((snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Service));
      setServices(all);
      const cats = Array.from(new Set(all.map((s) => s.category).filter(Boolean))) as string[];
      setCategories(cats);
      setLoadingSvc(false);
    });
  }, [tenant]);

  if (loading || loadingSvc) return <Spinner />;
  if (!tenant) return null;

  const displayed =
    selectedCategory === "All"
      ? services
      : services.filter((s) => s.category === selectedCategory);

  return (
    <div className="min-h-screen">
      <NavBar slug={slug} tenantName={tenant.name} logoUrl={tenant.theme.logoUrl} />

      <header className="bg-primary text-white py-16 text-center px-4">
        <h1 className="text-4xl font-extrabold">Our Services & Pricing</h1>
        <p className="mt-2 text-lg opacity-80">Transparent pricing with no hidden fees</p>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Category filter */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8 justify-center">
            {["All", ...categories].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  selectedCategory === cat
                    ? "bg-primary text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayed.map((svc) => (
            <div
              key={svc.id}
              className="border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              {svc.imageUrl && (
                <Image
                  src={svc.imageUrl}
                  alt={svc.name}
                  width={400}
                  height={200}
                  className="rounded-xl object-cover mb-4 w-full h-40"
                />
              )}
              <h3 className="text-xl font-semibold mb-1">{svc.name}</h3>
              {svc.category && (
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full mb-2 self-start">
                  {svc.category}
                </span>
              )}
              <p className="text-gray-600 text-sm flex-1 mb-4">{svc.description}</p>
              <div className="flex items-center justify-between mt-auto">
                <span className="text-accent font-bold text-xl">${svc.price.toFixed(2)}</span>
                <span className="text-gray-400 text-sm">{svc.durationMinutes} min</span>
              </div>
              <Link
                href={`/${slug}/login`}
                className="mt-4 btn-primary text-center text-sm rounded-xl"
              >
                Book Now
              </Link>
            </div>
          ))}
          {displayed.length === 0 && (
            <p className="col-span-3 text-center text-gray-500 py-12">No services found.</p>
          )}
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
