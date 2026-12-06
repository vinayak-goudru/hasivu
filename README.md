# Hasuvu — Food Waste Reduction & Food Donation Platform

A responsive, bilingual (**English & ಕನ್ನಡ**) web platform connecting surplus food donors (restaurants, hotels, hostels, events) with verified NGOs, shelters, and trained volunteers.

## Tech Stack
- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4
- **Database & ORM:** Prisma ORM + SQLite (`prisma/dev.db`, easily switchable to PostgreSQL)
- **Maps:** Leaflet + OpenStreetMap (no API key required)
- **Auth:** HTTP-only JWT cookies (`jose`) + `bcryptjs` password & OTP hashing

## Quick Start

```bash
npm install
npx prisma db push
npx prisma db seed
npm run build
npm run start
```

Open **http://localhost:3000** (or **http://localhost:3000/about.html** for the static HTML overview).

## Demo Accounts (Password: `Demo@123`)
| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Food Donor** | `donor@annadaana.org` | Create listings with mandatory 4-point safety checklist, accept/reject NGO requests, view 6-digit handover OTP |
| **Verified NGO** | `ngo@annadaana.org` | Browse OpenStreetMap listings, filter by category/diet, request partial/full portions, unlock exact address upon acceptance |
| **Pending NGO** | `pending-ngo@annadaana.org` | Can browse listings, blocked from requesting until approved by Admin |
| **Volunteer** | `volunteer@annadaana.org` | Claim open pickups, open map navigation, verify donor 6-digit OTP, mark delivered |
| **Admin** | `admin@annadaana.org` | Approve/reject NGOs, resolve safety reports, suspend/activate accounts, view audit logs, export CSV / Printable HTML reports |

## Key API Endpoints
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/impact` — Live verified portions delivered, kg saved, pickup success rate
- `GET / POST /api/listings`, `PATCH /api/listings/[id]` — Auto-expiry, address masking, safety checklist enforcement
- `GET / POST /api/requests`, `PATCH /api/requests/[id]` — Atomic partial-portion claiming & OTP generation
- `GET /api/pickups`, `PATCH /api/pickups/[id]` — Volunteer claim, OTP verification, delivery confirmation
- `POST /api/reports` — Safety & quality issue reporting
- `GET / PATCH /api/admin` — Verification queue, user status, reports, audit logs, `?export=csv`, `?export=html`
