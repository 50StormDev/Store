"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTenant } from "@/lib/tenant-context";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { servicesCol } from "@/lib/collections";
import { Service } from "@/types/tenant";

export default function LandingPage() {
  const { slug } = useParams<{ slug: string }>();
  const { tenant, landingConfig, loading, error } = useTenant();
  const [featuredServices, setFeaturedServices] = useState<Service[]>([]);
  const [servicesError, setServicesError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenant || !landingConfig?.featuredServiceIds?.length) return;
    const fetchServices = async () => {
      try {
        setServicesError(null);
        const snap = await getDocs(collection(db, servicesCol(tenant.id)));
        const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Service));
        setFeaturedServices(
          all.filter((s) => landingConfig.featuredServiceIds.includes(s.id))
        );
      } catch {
        setFeaturedServices([]);
        setServicesError("Featured services are unavailable in read-only mode.");
      }
    };
    fetchServices();
  }, [tenant, landingConfig]);

  if (loading) return <LoadingSpinner />;
  if (error || !tenant) return <ErrorMessage message={error ?? "Store not found"} />;

  const hero = landingConfig?.hero;

  return (
    <div className="min-h-screen">
      {/* ── NAV ─────────────────────────────────────────────── */}
      <nav className="bg-primary text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {tenant.theme.logoUrl && (
              <img
                src={tenant.theme.logoUrl}
                alt={tenant.name}
                width={40}
                height={40}
                className="rounded-full object-cover"
              />
            )}
            <span className="font-bold text-lg">{tenant.name}</span>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href={`/${slug}/about`} className="hover:opacity-75">About</Link>
            <Link href={`/${slug}/pricing`} className="hover:opacity-75">Pricing</Link>
            <Link href={`/${slug}/location`} className="hover:opacity-75">Location</Link>
            <Link href={`/${slug}/login`} className="bg-white text-primary px-3 py-1 rounded-lg hover:opacity-90">
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────── */}
      <section
        className="relative flex items-center justify-center min-h-[70vh] text-white text-center px-4"
        style={{
          backgroundImage: hero?.backgroundImageUrl
            ? `linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5)), url(${hero.backgroundImageUrl})`
            : undefined,
          backgroundColor: hero?.backgroundImageUrl ? undefined : "var(--color-primary)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-4">
            {hero?.headline ?? tenant.name}
          </h1>
          <p className="text-lg md:text-2xl mb-8 opacity-90">
            {hero?.subheadline ?? tenant.description}
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href={`/${slug}/login`} className="btn-primary text-lg px-6 py-3 rounded-xl">
              {hero?.ctaLabel ?? "Book Now"}
            </Link>
            <Link href={`/${slug}/pricing`} className="bg-white text-primary px-6 py-3 rounded-xl font-semibold text-lg hover:opacity-90">
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* ── ABOUT SNIPPET ───────────────────────────────────── */}
      {landingConfig?.about && (
        <section className="py-16 px-4 bg-gray-50">
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-10">
            {landingConfig.about.imageUrl && (
              <img
                src={landingConfig.about.imageUrl}
                alt="About"
                width={400}
                height={300}
                className="rounded-2xl object-cover w-full md:w-1/2"
              />
            )}
            <div>
              <h2 className="text-3xl font-bold mb-4 text-primary">
                {landingConfig.about.title}
              </h2>
              <p className="text-gray-700 leading-relaxed">{landingConfig.about.body}</p>
              <Link href={`/${slug}/about`} className="mt-4 inline-block text-primary font-semibold hover:underline">
                Learn more →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── FEATURED SERVICES ───────────────────────────────── */}
      {featuredServices.length > 0 && (
        <section className="py-16 px-4">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-10 text-primary">Our Services</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredServices.map((svc) => (
                <div key={svc.id} className="border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <h3 className="text-xl font-semibold mb-2">{svc.name}</h3>
                  <p className="text-gray-600 text-sm mb-3">{svc.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-accent font-bold text-lg">${svc.price.toFixed(2)}</span>
                    <span className="text-gray-400 text-sm">{svc.durationMinutes} min</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-8">
              <Link href={`/${slug}/pricing`} className="btn-primary">See All Services</Link>
            </div>
          </div>
        </section>
      )}
      {servicesError && (
        <section className="py-6 px-4">
          <div className="max-w-6xl mx-auto">
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {servicesError}
            </p>
          </div>
        </section>
      )}

      {/* ── CTA BANNER ──────────────────────────────────────── */}
      <section className="bg-primary text-white py-16 text-center px-4">
        <h2 className="text-3xl font-bold mb-4">Ready to book your appointment?</h2>
        <p className="mb-6 opacity-80">Join our clients and experience the best service in town.</p>
        <Link href={`/${slug}/login`} className="bg-white text-primary px-8 py-3 rounded-xl font-bold text-lg hover:opacity-90">
          Get Started
        </Link>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-gray-400 py-8 px-4 text-center text-sm">
        <p>{landingConfig?.footerText ?? `© ${new Date().getFullYear()} ${tenant.name}. All rights reserved.`}</p>
        <div className="flex gap-4 justify-center mt-3">
          <Link href={`/${slug}/about`} className="hover:text-white">About</Link>
          <Link href={`/${slug}/pricing`} className="hover:text-white">Pricing</Link>
          <Link href={`/${slug}/location`} className="hover:text-white">Location</Link>
        </div>
      </footer>
    </div>
  );
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent" />
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center min-h-screen p-8">
      <p className="text-red-600 text-lg">{message}</p>
    </div>
  );
}
