import { redirect } from "next/navigation";

/**
 * Root page — redirects to a default tenant slug if configured,
 * otherwise shows a platform directory with demo tenants.
 */
export default function RootPage() {
  const defaultSlug = process.env.NEXT_PUBLIC_DEFAULT_TENANT_SLUG;
  if (defaultSlug) {
    redirect(`/${defaultSlug}`);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-8">
      <div className="text-center max-w-md">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
          ServiceStore Platform
        </h1>
        <p className="text-gray-600 mb-8">
          Multi-tenant service booking platform for barbershops, nail studios,
          beauty salons, and more.
        </p>
        <div className="space-y-3">
          <p className="text-sm text-gray-400 font-medium uppercase tracking-wide mb-4">
            Demo Stores
          </p>
          <a
            href="/downtown-barbers"
            className="block w-full bg-gray-900 text-white py-3 px-6 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity"
          >
            Downtown Barbers 💈
          </a>
          <a
            href="/glamour-nails"
            className="block w-full bg-pink-600 text-white py-3 px-6 rounded-xl font-semibold text-base hover:opacity-90 transition-opacity"
          >
            Glamour Nails 💅
          </a>
        </div>
        <p className="mt-10 text-xs text-gray-400">
          Access any store via{" "}
          <code className="font-mono bg-gray-100 px-1 py-0.5 rounded">
            /your-store-slug
          </code>
        </p>
      </div>
    </div>
  );
}
