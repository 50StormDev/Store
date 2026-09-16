# ServiceStore Platform

A production-grade, multi-tenant service store platform built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase** (Auth + Firestore + Storage).

## Features

### Multi-Tenant Architecture
- Each store is an isolated tenant with its own data, theme, and configuration
- Dynamic theme engine — colors, fonts, and logo loaded from Firebase and applied as CSS variables
- Tenant routing via URL slug: `/[slug]/...`

### Three User Roles
| Role | Portal | Capabilities |
|------|--------|-------------|
| **Client** | `/[slug]/client/` | Book appointments, loyalty, referrals, receipts |
| **Worker** | `/[slug]/worker/` | Today's schedule, agenda/availability, stats, POS |
| **Admin** | `/[slug]/admin/` | Manage services, workers, landing page, settings, loyalty, referrals, NFC |

### Public-Facing Pages (per tenant)
- `/[slug]` — Landing page (hero, about snippet, featured services, CTA)
- `/[slug]/about` — About page (story, mission, history, opening hours)
- `/[slug]/pricing` — All services with category filter
- `/[slug]/location` — Map, address, directions, hours
- `/[slug]/login` — Email/password, Google OAuth, phone (SMS) sign-in/sign-up

### Client Portal
- **Dashboard** — Next appointment, loyalty stats, quick actions
- **Schedule** — Booking flow with worker/service/slot selection; upcoming & past appointments
- **Loyalty** — Points balance, tier status, transaction history
- **Referrals** — Unique referral link + QR code, referral tracking
- **Receipts** — Full receipt history with detail modal
- **Profile** — Edit name, phone, avatar, notification preferences

### Worker Portal
- **Dashboard** — Today's appointments, revenue summary, quick links
- **Today's Schedule** — Mark arrived → start → complete; cancel appointments
- **Agenda** — Manage default weekly availability + exceptions (day-off / custom hours)
- **Stats** — Monthly revenue chart, top services, unique clients

### Admin Portal
- **Services** — Create/edit/activate/deactivate services with pricing and duration
- **Workers** — Create worker accounts (Firebase Auth + Firestore), toggle active state
- **Landing Page** — Edit hero, about block, SEO meta, featured services
- **Settings** — Store info, theme colors, location, opening hours
- **Loyalty** — Configure points per dollar, tiers (names, thresholds, discounts, benefits)
- **Referrals** — Configure discount per referral, max referrals for full reward, reward type
- **NFC Tags** — Generate and manage NFC tags for clients, workers, promos, and store entry

### POS / Cashier Module
1. Identify client (search by name/phone)
2. Auto-load today's linked appointment
3. Select/modify services
4. Auto-calculate referral + loyalty discounts
5. Choose payment method (cash / card / online)
6. Generate receipt → update loyalty points → mark appointment complete

### Business Engines
- **Scheduling Engine** — Slot generation, conflict checking, multi-service duration summing
- **Loyalty Engine** — Points accrual, tier resolution, atomic balance updates
- **Referral Engine** — Code generation, referral tracking, discount calculation, reward detection

### PWA
- Web App Manifest (`/public/manifest.json`)
- Service Worker (`/public/sw.js`) — offline caching + push notifications
- Installable on iOS/Android home screens

### Firebase Security Rules
- Full multi-tenant isolation (no cross-tenant reads/writes)
- Role-based: clients can only access their own data; workers can read tenant data; admins control everything

## Project Structure

```
src/
├── app/
│   ├── page.tsx                     # Root — tenant directory
│   └── [slug]/
│       ├── layout.tsx               # TenantProvider + AuthProvider
│       ├── page.tsx                 # Landing page
│       ├── about/page.tsx
│       ├── pricing/page.tsx
│       ├── location/page.tsx
│       ├── login/page.tsx
│       ├── client/
│       │   ├── layout.tsx
│       │   ├── dashboard/page.tsx
│       │   ├── schedule/page.tsx
│       │   ├── loyalty/page.tsx
│       │   ├── referrals/page.tsx
│       │   ├── receipts/page.tsx
│       │   └── profile/page.tsx
│       ├── worker/
│       │   ├── layout.tsx
│       │   ├── dashboard/page.tsx
│       │   ├── schedule/page.tsx
│       │   ├── agenda/page.tsx
│       │   └── stats/page.tsx
│       ├── admin/
│       │   ├── layout.tsx
│       │   ├── services/page.tsx
│       │   ├── workers/page.tsx
│       │   ├── landing/page.tsx
│       │   ├── settings/page.tsx
│       │   ├── loyalty/page.tsx
│       │   ├── referrals/page.tsx
│       │   └── nfc/page.tsx
│       └── pos/
│           ├── layout.tsx
│           └── page.tsx
├── engines/
│   ├── scheduling.ts                # Slot generation + appointment creation
│   ├── loyalty.ts                   # Points + tier management
│   ├── referral.ts                  # Referral codes + discount calculation
│   └── pos.ts                       # POS checkout flow
├── lib/
│   ├── firebase.ts                  # Firebase app init
│   ├── collections.ts               # Firestore path helpers
│   ├── tenant-context.tsx           # Tenant loading + theme application
│   └── auth-context.tsx             # Firebase Auth + role resolution
├── types/
│   └── tenant.ts                    # All TypeScript interfaces
└── components/
    └── layout/
        └── PortalLayout.tsx         # Shared sidebar + mobile nav for all portals
public/
├── manifest.json                    # PWA manifest
└── sw.js                            # Service worker
firestore.rules                      # Firebase Security Rules
scripts/seed.ts                      # Seed script for demo tenants
```

## Firestore Data Model

```
tenants/{tenantId}                   # TenantSettings
tenants/{tenantId}/config/landing    # LandingConfig
tenants/{tenantId}/config/loyalty    # LoyaltyConfig
tenants/{tenantId}/config/referral   # ReferralConfig
tenants/{tenantId}/services/{id}     # Service
tenants/{tenantId}/workers/{uid}     # Worker
tenants/{tenantId}/users/{uid}       # ClientProfile
tenants/{tenantId}/appointments/{id} # Appointment
tenants/{tenantId}/receipts/{id}     # Receipt
tenants/{tenantId}/loyaltyTransactions/{id}
tenants/{tenantId}/referrals/{id}    # ReferralRecord
tenants/{tenantId}/availabilityExceptions/{id}
tenants/{tenantId}/nfcTags/{id}      # NfcTag
```

## NFC Tag Payloads

| Type | Payload | URL |
|------|---------|-----|
| Store | `tenantId:tenantId` | `/slug` |
| Client | `tenantId:clientUid` | `/slug/client/dashboard` |
| Worker | `tenantId:workerUid` | `/slug/worker/dashboard` |
| Promo | `tenantId:promoId` | `/slug/login?promo=promoId` |

## Getting Started

### 1. Clone and install
```bash
npm install
```

### 2. Configure Firebase
```bash
cp .env.example .env.local
# Fill in your Firebase project credentials
```

### 3. Deploy Firebase Security Rules
```bash
firebase deploy --only firestore:rules
```

### 4. Seed demo tenants
```bash
# Requires GOOGLE_APPLICATION_CREDENTIALS set
npx ts-node --project tsconfig.seed.json scripts/seed.ts
```

### 5. Run development server
```bash
npm run dev
```

Visit `http://localhost:3000` to see the tenant directory.  
Demo stores: `/downtown-barbers` and `/glamour-nails`.

## Supported Service Business Types
Barbershops · Nail Design Studios · Beauty Salons · Tattoo Studios · Massage Therapists · Pet Grooming · Any service-based business
