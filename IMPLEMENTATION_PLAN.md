# RentEase 2.0 — Codebase Audit & Implementation Plan

> **Branch:** `rentease-v2` (branched from `main` at commit `b108ffae76ce7a7661b2f2497d88e72bb04d16b9`)  
> **Target Operating Cost:** ₹0/month (open-source + verified free tiers only)

---

## 1. Initial Codebase Audit Findings

### What Was Verified in the Real Repository (`rentease/`)
| Area | Status | Actual Implementation |
|---|---|---|
| Auth | Working (needs hardening) | JWT + bcryptjs signup/login, `tenant`/`landlord`/`admin` roles |
| Listings CRUD | Working (needs schema/indexes) | Express controllers, Cloudinary base64 image upload |
| Saved Listings | Working | `SavedListing` model with unique `{userId, listingId}` index |
| Messaging | REST-only | `Conversation` + `Message` models, no Socket.IO real-time layer |
| Admin Panel | Working (security issue) | Stats, user/listing/conversation lists & deletes |
| Maps | City-level iframe | Hardcoded `CITY_COORDINATES` OpenStreetMap embed iframe |
| Reviews / Visits / AI / ETL / Analytics / Alerts | Missing | Not present in `main` |

### Critical Security Vulnerabilities Found
1. **Hardcoded admin credentials & destructive startup wipe** (`backend/src/server.js`): `rentease.admin@gmail.com` / `RentEase@2026` + `await User.deleteMany({ role: 'admin' })` on every restart.
2. **Hardcoded admin credentials in script** (`backend/ensureAdmin.js`): `admin@rentease.com` / `admin123`.
3. **Missing security middleware**: No `helmet`, no `express-rate-limit`, no centralized `ObjectId`/Zod validation.
4. **Overly large global JSON payload limit**: `15mb` globally on `express.json()`.
5. **Unverified client auth state**: `AuthContext` trusts `localStorage.user` without calling `/api/auth/me`.
6. **Hardcoded `process.env.JWT_SECRET` without startup validation**.

### Architecture, Database & Performance Issues Found
1. **Zero indexes on `Listing`** (no text index, no compound filter index, no `2dsphere` geospatial index).
2. **No pagination**: `getListings` hard-limits to 50 documents with no total count.
3. **No structured error handling** for Mongoose `CastError` / `ValidationError` / duplicate key `11000`.
4. **No graceful shutdown** or DB reconnect backoff.
5. **Unnecessary root dependency** (`mongod`).
6. **UI/UX**: Dark neon glassmorphism theme (`#080810`), no split-screen map discovery, no property comparison, no move-in cost breakdown, no loading skeletons, no accessible design system.

---

## 2. Target Architecture (Zero-Cost Stack)

- **Frontend:** React 18 + Vite + Tailwind CSS + Framer Motion + Leaflet/React-Leaflet + Recharts + Lucide React + Socket.IO Client (Vercel free tier)
- **Backend:** Node.js + Express 4 + Socket.IO + Mongoose 7 + Zod + Helmet + Express Rate Limit + Swagger/OpenAPI (Render free tier)
- **Database:** MongoDB Atlas M0 with `2dsphere`, text, and compound indexes
- **Images:** Cloudinary free tier (with safe remote URL support for demo/licensed photography)
- **AI Search:** Optional Gemini API free tier (`GEMINI_API_KEY`) with strict Zod validation + deterministic keyword/regex parser fallback (works 100% with no API key)
- **ETL Pipeline:** Modular adapters (JSON/CSV/demo-adapter) with normalization, fingerprinting, deduplication, price history, stale detection, and GitHub Actions scheduled workflow
- **Testing:** Node.js built-in test runner / Vitest + Supertest (mocked DB/services)

---

## 3. Implementation Phases

### Phase 0 — Audit & Stabilization ✅
- Clone real repository `raunakai-dev/Rentease`, create branch `rentease-v2`.
- Complete audit, write `IMPLEMENTATION_PLAN.md` and `IMPLEMENTATION_STATUS.md`.

### Phase 1 — Backend Core, Security & Data Foundation
- Remove hardcoded admin credentials & startup `deleteMany`. Add env-based admin provisioning (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- Add `helmet`, `express-rate-limit`, centralized error handler, request timeout, `ObjectId` validator, and `/api/auth/me`.
- Upgrade `Listing` schema (backward-compatible) with GeoJSON `location`, `2dsphere` index, deposit, maintenance, bedrooms, bathrooms, areaSqFt, furnishing, occupancy, status, verificationStatus, source metadata, fingerprint, priceHistory, `isDemo`.
- Add models: `Visit`, `Notification`, `SavedSearch`, `RecentlyViewed`, `IngestionLog`, `Report`, `AuditLog`, `UserPreference`.
- Create idempotent migration script (`npm run migrate`) and demo seed script (`npm run seed:demo` for ~200 realistic properties across 8 Indian cities + `npm run reset:demo`).

### Phase 2 — Discovery, Geospatial, ETL, AI Search & Analytics
- Paginated listing search with bounds (`neLat/neLng/swLat/swLng`), radius (`lat/lng/radiusKm`), deposit, furnishing, occupancy, sourceType, amenities, sorting.
- Modular ETL pipeline (`backend/src/etl/`) with CSV/JSON/Demo adapter, normalization, deduplication, price history tracking, stale detection, ingestion logging, and GitHub Actions schedule (`.github/workflows/sync-etl.yml`).
- AI natural-language search (`backend/src/services/aiSearchService.js`) with Gemini structured JSON + Zod validation + caching + rate limiting + deterministic fallback.
- Transparent content-based recommendation engine (`backend/src/services/recommendationService.js`).
- Rental market analytics & price intelligence (`backend/src/services/analyticsService.js`) with sample-size safeguards and separate demo analytics toggle.

### Phase 3 — Real-Time Messaging, Visits, Notifications & Dashboards
- Socket.IO server (`backend/src/socket.js`) with JWT auth, room authorization, typing indicators, online presence, read receipts, and REST fallback.
- Property visit booking (`Visit` routes/controller) with slot conflict prevention, UTC storage, status transitions, and notifications.
- Centralized Notification + SavedSearch + Price Alert system.
- Upgraded Admin operations dashboard (moderation, reports, ingestion monitoring, duplicate/stale management, audit logs, health).

### Phase 4 — Complete Light Marketplace UI/UX Redesign
- New design system (warm neutral light theme `#FAFAF8`, charcoal `#0F172A`, refined teal `#0D9488`, Inter + Manrope).
- Reusable UI components (`Navbar`, `Footer`, `Button`, `Badge`, `Modal`, `Skeleton`, `ListingCard`, `InteractiveMap`, `AiSearchBar`, `ComparisonDrawer`, `NotificationBell`).
- Redesign all pages: `HomePage`, `BrowsePage` (split-screen grid + interactive Leaflet map), `ListingDetailPage` (gallery, move-in cost, POI links, price intelligence, schedule visit, report, similar listings), `ComparePage`, `AnalyticsPage`, `MessagesPage` (Socket.IO real-time), `DashboardPage` (Tenant & Landlord workspaces), `AdminPage`, `CreateListingPage`, `LoginPage`, `SignupPage`.

### Phase 5 — Verification, Docs, API Spec & CI/CD
- OpenAPI/Swagger spec at `/api/docs`.
- GitHub Actions CI (`.github/workflows/ci.yml`).
- Automated backend tests covering auth, permissions, validation, ETL deduplication, AI parser fallback, recommendations, analytics, visits, and messaging authorization.
- Full frontend production build (`npm run build`), lint check, and comprehensive `README.md` with Mermaid diagrams and `.env.example` updates.

---

## 4. Database Migration Strategy
- Existing listings remain intact — new fields have safe defaults (`sourceType: 'native'`, `status: 'active'`, `isDemo: false`, `furnishing: 'unfurnished'`, `occupancy: 'any'`).
- `backend/src/scripts/migrateListings.js` backfills GeoJSON `location` from city centroids where missing and ensures `priceHistory` has an initial entry.
- `seedDemo.js` uses idempotent `fingerprint` upserts marked `isDemo: true` and never deletes native user listings.
- `resetDemo.js` deletes **only** documents where `isDemo: true`.
