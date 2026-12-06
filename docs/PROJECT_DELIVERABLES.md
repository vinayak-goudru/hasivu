# Hasuvu — Final Project Deliverables

## 1. System Architecture & ER Diagram

```mermaid
erDiagram
    User ||--o| Organisation : "owns"
    User ||--o{ FoodListing : "donates"
    User ||--o{ DonationRequest : "requests"
    User ||--o{ Pickup : "delivers"
    User ||--o{ Report : "files"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "performs"
    FoodListing ||--o{ DonationRequest : "receives"
    FoodListing ||--o{ Report : "flagged_in"
    DonationRequest ||--o| Pickup : "fulfilled_by"

    User {
        string id PK
        string name
        string phone
        string email UK
        string passwordHash
        string role "DONOR | RECIPIENT | VOLUNTEER | ADMIN"
        string status "ACTIVE | SUSPENDED"
        datetime createdAt
    }

    Organisation {
        string id PK
        string userId FK
        string organisationName
        string type "NGO | SHELTER | COMMUNITY_KITCHEN | RESTAURANT | HOTEL | HOSTEL | EVENT"
        string address
        string areaName
        int capacityPortions
        string verificationStatus "PENDING | VERIFIED | REJECTED"
        string documentsRef
    }

    FoodListing {
        string id PK
        string donorId FK
        string title
        string category "COOKED_MEAL | BAKERY | PRODUCE | PACKAGED"
        string dietaryType "VEG | NON_VEG | VEGAN"
        float quantityKg
        int totalPortions
        int remainingPortions
        datetime preparedAt
        datetime collectBefore
        string storageCondition "HOT | CHILLED | AMBIENT"
        string allergens
        boolean safetyChecklistConfirmed
        string areaName
        string exactAddress
        float latitude
        float longitude
        string status "AVAILABLE | PARTIALLY_CLAIMED | CLAIMED | EXPIRED | CANCELLED | REJECTED"
    }

    DonationRequest {
        string id PK
        string listingId FK
        string recipientId FK
        int requestedPortions
        string pickupWindow
        string status "PENDING | ACCEPTED | REJECTED | CANCELLED | COMPLETED"
    }

    Pickup {
        string id PK
        string requestId FK
        string volunteerId FK
        string handoverOtpHash
        string handoverOtpCode
        datetime collectedAt
        datetime deliveredAt
        string status "SCHEDULED | PICKED_UP | DELIVERED | FAILED"
    }
```

---

## 2. API Documentation

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register as `DONOR`, `RECIPIENT`, or `VOLUNTEER`; creates HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Sign in with email + password; blocks `SUSPENDED` accounts |
| `POST` | `/api/auth/logout` | Any | Clears session cookie |
| `GET` | `/api/auth/me` | Authenticated | Returns current user profile, organisation, and latest notifications |
| `PATCH` | `/api/notifications` | Authenticated | Marks unread in-app notifications as read |
| `GET` | `/api/impact` | Public | Returns `portionsDelivered`, `foodSavedKg`, `completedPickups`, `successfulPickupRate`, `verifiedPartners`, `activeListingsCount` |
| `GET` | `/api/listings` | Public / Auth | Auto-expires past-due listings; masks `exactAddress` unless owner/admin/accepted NGO |
| `POST` | `/api/listings` | `DONOR` / `ADMIN` | Publishes listing; requires `safetyChecklistConfirmed: true` |
| `PATCH` | `/api/listings/[id]` | Owner / `ADMIN` | Cancels or moderates listing status |
| `GET` | `/api/requests` | `RECIPIENT` / `DONOR` | Lists requests; unlocks `exactAddress` for accepted NGOs & `handoverOtpCode` for Donors |
| `POST` | `/api/requests` | Verified `RECIPIENT` | Requests partial/full portions (`<= remainingPortions`) |
| `PATCH` | `/api/requests/[id]` | Donor / Recipient / `ADMIN` | `ACCEPT` (atomic decrement + OTP generation), `REJECT`, or `CANCEL` |
| `GET` | `/api/pickups` | `VOLUNTEER` / `ADMIN` | Lists open & assigned pickups (hides OTP from volunteers) |
| `PATCH` | `/api/pickups/[id]` | `VOLUNTEER` / `RECIPIENT` / `ADMIN` | `CLAIM`, `VERIFY_OTP` (`PICKED_UP`), `DELIVER` (`DELIVERED` + completes request), `FAIL` |
| `POST` | `/api/reports` | Authenticated | Submits food-safety or pickup issue report |
| `GET` | `/api/admin` | `ADMIN` | Returns organisations, users, reports, listings, audit logs; supports `?export=csv` & `?export=html` |
| `PATCH` | `/api/admin` | `ADMIN` | Approves/rejects organisations, suspends/activates users, resolves reports |
| `GET` | `/api/apk-status` | Public | Checks if `public/downloads/hasuvu.apk` exists and returns size |

---

## 3. Test Cases & Verification Matrix

| ID | Test Scenario | Expected Result | Status |
| :--- | :--- | :--- | :--- |
| TC-01 | Unauthenticated `GET /api/listings` | `exactAddress` is `null` for all listings | Passed |
| TC-02 | Donor submits listing with `safetyChecklistConfirmed: false` | Rejected with HTTP `400` | Passed |
| TC-03 | Donor submits valid listing with all 4 safety checks | Created with HTTP `201`, status `AVAILABLE` | Passed |
| TC-04 | Pending NGO attempts `POST /api/requests` | Blocked with HTTP `403` | Passed |
| TC-05 | Verified NGO requests more than `remainingPortions` | Rejected with HTTP `400` | Passed |
| TC-06 | Verified NGO requests partial 15 of 25 portions | Created with HTTP `201` | Passed |
| TC-07 | Donor accepts request | Atomic decrement (`remainingPortions = 10`, `PARTIALLY_CLAIMED`), 6-digit OTP created, NGO sees `exactAddress` | Passed |
| TC-08 | Volunteer enters wrong OTP (`000000`) | Rejected with HTTP `400` | Passed |
| TC-09 | Volunteer enters valid 6-digit OTP & marks delivered | Transitions `SCHEDULED` → `PICKED_UP` → `DELIVERED`; `/api/impact` increments | Passed |
| TC-10 | Non-admin accesses `GET /api/admin` | Blocked with HTTP `403` | Passed |
| TC-11 | Admin exports CSV (`?export=csv`) & HTML (`?export=html`) | Returns valid downloadable CSV and printable HTML report | Passed |

---

## 4. Food-Safety Operating Checklist & Incident Procedure

### Donor Screening Checklist (Enforced in UI & API)
1. Food prepared and handled under hygienic conditions.
2. Stored at safe temperature (`HOT`, `CHILLED`, or `AMBIENT`) without contamination.
3. Packed cleanly and within the safe collection time window (`collectBefore`).
4. Allergen and dietary details accurately declared (never labeled "allergen-free" without verification).

### Incident Procedure
1. **Stop:** Immediately cancel the listing or mark pickup `FAILED`.
2. **Isolate:** Do not distribute questionable food; keep remaining batch separated.
3. **Report & Notify:** File a report via the Recipient/Volunteer **Report Issue** button; Admin receives an immediate in-app alert.
4. **Audit:** Admin reviews the `AuditLog` and `Report` queue, suspends unsafe accounts if needed, and logs resolution.

---

## 5. Deployment Guide (Production)

### Local Development / Pilot Server
```bash
npm install
npx prisma db push
npx prisma db seed
npm run build
npm run start
```

### Deploying Online (Vercel + PostgreSQL)
1. **Switch Prisma Provider:** In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. **Environment Variables:** Set `DATABASE_URL` (PostgreSQL connection string from Neon/Supabase/Railway) and a strong `JWT_SECRET`.
3. **Push Schema & Seed:** Run `npx prisma db push` and `npx prisma db seed` against the production database.
4. **Deploy:** Connect the repo to Vercel (`npm run build` / `next build --webpack`) or any Node.js host.
5. **Optional Android APK:** Run `npx cap add android` and build `app-debug.apk` in Android Studio, then place it at `public/downloads/hasuvu.apk` to enable direct APK download on `/download`.
