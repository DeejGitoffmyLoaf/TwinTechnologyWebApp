# Twin Technologies — Central PA Field Ops, Quoting & Client Portal

**"Building Connections for a Smarter Tomorrow"** · *Central PA — Local. Trusted. Connected.*

An enterprise-grade, dark-mode-first full-stack web platform for **Twin Technologies**, a Central Pennsylvania IT, networking, and low-voltage contractor covering **Structured Cabling**, **CCTV Systems**, **VoIP Phone Systems**, **POS Systems**, and **Network Solutions**.

---

## Architecture

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, `@vis.gl/react-google-maps`
- **Backend Server**: Express (`server.ts`) mounting Vite middleware in development and serving static assets + API endpoints (`/api/uploads`, `/api/maps-grounding`, `/api/payments/create-checkout`, `/api/communications/send`, `/api/coi-document`)
- **Database & Auth**: Firebase Firestore + Firebase Authentication (using hardened `firestore.rules` with token-gated `portalViews/{portalToken}` projections and role-restricted Admin collections). *Note: Cloud SQL/PostgreSQL was ineligible without an active billed GCP project in this environment, so persistence was implemented directly on Firebase Firestore.*
- **Google Maps Platform**: Interactive Central PA coverage & dispatch map (`AdvancedMarker`, `Pin`, `InfoWindow`), Routes API (`Route.computeRoutes`) travel-time calculation, Places Autocomplete (`AutocompleteSuggestion`), and Gemini Maps Grounding (`gemini-4-hydrogen` + `googleMaps` tool).
- **Google Workspace Integration**: Scoped client-side OAuth access (in-memory tokens only, gated by explicit confirmation modals) for Calendar dispatch events, Gmail outreach, Docs proposals, Sheets BOM/port exports, Tasks checklist sync, Forms closeout surveys, and Contacts sync.

---

## Environment Variables

Configure via AI Studio Secrets or `.env`:

- `GEMINI_API_KEY` — Server-side Gemini API key for `/api/maps-grounding`
- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps Platform JS API key
- `STRIPE_SECRET_KEY` *(optional)* — Live Stripe Checkout sessions (falls back cleanly to instant sandbox settlement when unset)
- `RESEND_API_KEY` & `RESEND_FROM_EMAIL` *(optional)* — Live email delivery via Resend

---

## Key Routes & Sample Portals

- `/` — Public landing page, 5 service pillars, interactive Before/After rack slider, Central PA coverage map, and verified reviews showcase
- `/request-job` — 4-step Direct Job Order & Scope Intake Wizard with site photo uploads
- `/reviews` — Verified Central PA reviews & smart reputation routing submission form
- `/portal/ttportal_hershey_bistro_quote_2026` — Sample Client Portal (`QUOTED` state: itemized quote, HTML5 e-signature pad, deposit payment)
- `/portal/ttportal_lancaster_voip_2026` — Sample Client Portal (`COMPLETED` state: As-Built Vault, COI download, smart review routing)
- `/admin/login` — Google Sign-In + Demo Sandbox Workspace (`/admin?demo=1`)
- `/admin/orders/:id/field` — Mobile-first Field Technician Closeout Mode
