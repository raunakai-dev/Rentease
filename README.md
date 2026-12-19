# RentEase 2.0 — Intelligent Rental Marketplace

RentEase 2.0 is a full-stack Indian rental marketplace combining geospatial discovery, natural-language AI search, transparent content-based recommendations, rental price intelligence, an automated ETL ingestion pipeline, real-time Socket.IO messaging, visit scheduling, and role-based operations dashboards.

- **Live Demo:** https://rentease-azure.vercel.app/
- **API Docs (Swagger/OpenAPI):** `<backend-url>/api/docs`
- **Target Operating Budget:** ₹0/month (open-source + free-tier services)

---

## Key Features

- **Light Marketplace UI/UX:** Clean warm-neutral interface built with React 18, Vite, Tailwind CSS, Inter & Manrope typography, accessible keyboard focus states, loading skeletons, and responsive mobile drawers.
- **Split-Screen Geospatial Discovery:** Interactive Leaflet + OpenStreetMap property-level rent-pill markers, map-bounds search (`Search this area`), MongoDB GeoJSON `2dsphere` radius filtering, URL-synchronized filters, and mobile list/map toggle.
- **Natural-Language AI Search:** Optional Gemini free-tier integration (`GEMINI_API_KEY`) converting plain-English queries into **Zod-validated** structured parameters with caching, daily rate limits, editable parsed filter chips, and a deterministic keyword/regex fallback so search works 100% without any API key.
- **Personalized Content-Based Recommendations:** Transparent weighted scoring formula (`Budget 25% + Location 25% + Property Type 15% + Amenities 20% + Furnishing 10% + Freshness 5%`) with cold-start handling and human-readable match explanations.
- **Rental Price Intelligence & Market Analytics:** Median/average asking rents by city, type, and furnishing, price distribution charts (Recharts), per-listing comparable median indicators with minimum sample-size safeguards, and strict separation between live and demonstration analytics.
- **Modular ETL Ingestion Pipeline:** Separate CSV/JSON/Demo adapters with schema validation, currency/type/amenity normalization, XSS stripping, SHA-256 deduplication fingerprints, price-history tracking, stale detection, ingestion logs, and scheduled GitHub Actions sync.
- **Property Comparison:** Side-by-side comparison of up to 4 listings (move-in cost breakdown, area, amenities matrix, source, and market benchmark).
- **Real-Time Messaging (Socket.IO):** JWT-authenticated socket rooms, online presence, typing indicators, read receipts, persistent MongoDB history, and REST fallback for free-tier cold starts.
- **Visit Scheduling & Booking:** Tenant request → Landlord confirm/reject/reschedule/complete workflow with UTC storage, IST display, atomic conflict prevention, and in-app notifications.
- **Notifications & Saved Searches:** Real-time bell notifications for messages, visits, price drops, availability updates, and matching saved searches.
- **Role-Based Dashboards:** Tenant workspace, Landlord property manager (views/saves/inquiries + status toggle), and Admin operations dashboard (moderation, reports, user verification, ETL monitoring, audit logs, system health).

---

## System Architecture

```mermaid
flowchart LR
  User["Tenant / Landlord / Admin (Browser)"] --> FE["React 18 + Vite + Tailwind (Vercel)"]
  FE -->|REST + JWT| API["Node.js + Express 4 API (Render)"]
  FE <-->|WebSocket + JWT| WS["Socket.IO Real-Time Server"]
  API --> DB[("MongoDB Atlas M0\n2dsphere + Text Indexes")]
  WS --> DB
  API --> AI["Gemini API (Optional)\n+ Deterministic Fallback"]
  API --> CLD["Cloudinary (Free Tier)\nImage Storage"]
  API --> OSM["Overpass / OpenStreetMap\nCached POIs"]
  GHA["GitHub Actions\nCI + Scheduled ETL"] --> DB
```

## AI Search Flow

```mermaid
flowchart TD
  Q["Natural Language Query"] --> Cache{"TTL Cache Hit?"}
  Cache -->|Yes| Safe["Build Safe Whitelisted Mongo Filter"]
  Cache -->|No| Key{"GEMINI_API_KEY set\n& under daily quota?"}
  Key -->|Yes| Gemini["Gemini Structured JSON Output"]
  Gemini --> Zod{"Zod Schema Valid?"}
  Zod -->|Yes| Safe
  Zod -->|No| Det["Deterministic Regex/Keyword Parser"]
  Key -->|No| Det
  Det --> Safe
  Safe --> DB[("MongoDB Active Listings")]
  DB --> Chips["Return Results + Editable Filter Chips"]
```

## ETL Pipeline Architecture

```mermaid
flowchart LR
  A1["Authorized CSV Adapter"] --> N["Schema Validation & Normalization"]
  A2["Authorized JSON Adapter"] --> N
  A3["Demo Adapter (200 Listings)"] --> N
  N --> FP["SHA-256 Fingerprint Deduplication"]
  FP --> U["Upsert + Price History Update"]
  U --> P{"Price Drop?"}
  P -->|Yes| Notif["Notify Saved Users"]
  U --> S["Stale Listing Detection"]
  S --> Log[("IngestionLog Collection")]
```

---

## Local Setup

```bash
# 1. Install dependencies
npm --prefix backend install
npm --prefix frontend install

# 2. Configure environment variables
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Migrate existing records (safe & backward-compatible)
npm --prefix backend run migrate

# 4. Seed 200 idempotent demonstration listings across 8 Indian cities
npm --prefix backend run seed:demo

# (Optional) Remove ONLY demonstration listings without touching native data
npm --prefix backend run reset:demo

# 5. Start backend and frontend
npm --prefix backend run dev
npm --prefix frontend run dev
```

## Running Tests & Builds

```bash
# Backend automated test suite (Node built-in test runner)
npm --prefix backend test

# Frontend production build
npm --prefix frontend run build
```

## Zero-Cost Free-Tier Breakdown

| Component | Service | Monthly Cost |
|---|---|---|
| Frontend Hosting | Vercel Hobby | ₹0 |
| Backend + Socket.IO | Render Free Web Service | ₹0 |
| Database | MongoDB Atlas M0 (512 MB) | ₹0 |
| Image Storage | Cloudinary Free Tier | ₹0 |
| Maps & POIs | Leaflet + OpenStreetMap (cached) | ₹0 |
| AI Search | Gemini Free Tier (optional) + deterministic fallback | ₹0 |
| CI/CD & Scheduled ETL | GitHub Actions | ₹0 |

## Known Limitations & Data Attribution
- **No unauthorized scraping:** RentEase does not scrape copyrighted Indian property portals. External ingestion uses authorized CSV/JSON partner feed adapters plus a clearly labelled demonstration adapter (`isDemo: true`).
- **Map data:** © OpenStreetMap contributors. Nearby POI distances are straight-line Haversine approximations.
- **Price intelligence:** Derived strictly from asking rents in the database (never described as confirmed transaction prices). Demo analytics are separated from live analytics by default.
- **Free-tier cold starts:** Render free services spin down after inactivity; the frontend uses extended timeouts and REST messaging fallbacks to handle wake-ups gracefully.
