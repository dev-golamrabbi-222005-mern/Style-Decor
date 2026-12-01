# StyleDecor — Event & Interior Decoration Operations Platform

**StyleDecor** is a full-stack appointment scheduling, custom quote estimation, and on-site service coordination platform built for decoration studios handling residential makeovers, weddings, and corporate events.

It replaces manual phone bookings and scattered spreadsheets with a unified system connecting **Clients**, **Decorators**, and **Studio Administrators**—covering everything from package discovery and interactive pricing to Stripe checkout, decorator dispatch, and real-time 9-stage setup tracking.

**Live Application:** https://style-decor-44738.web.app

---

## Repository Structure

```text
Style-Decor/
├── Style-Decor_Client/        # React 19 + Vite SPA (Tailwind CSS v4, DaisyUI, TanStack Query)
├── Style-Decor_Server/        # Express 5 REST API (MongoDB Atlas, Firebase Admin, Stripe, Zod)
├── docs/
│   └── project_briefing.md    # Technical & operational overview
├── .github/workflows/ci.yml   # Unified monorepo CI (lint, Vitest suites, production build)
└── README.md
```

---

## Architecture & Workflow

```mermaid
flowchart LR
  UI["React 19 SPA (Client / Decorator / Admin)"] -->|Firebase ID Token| API["Express 5 API + Zod + RBAC"]
  API -->|Indexed Queries & Pipelines| DB[("MongoDB Atlas")]
  API -->|Checkout & Verified Webhooks| Stripe["Stripe Payments"]
  UI -->|Auth & Password Recovery| Firebase["Firebase Auth"]
```

### Booking Lifecycle State Machine

Every booking progresses through a server-enforced state machine (`Style-Decor_Server/src/services/bookingStateMachine.js`) so invalid stage jumps or unauthorized edits are rejected at the API boundary:

```mermaid
stateDiagram-v2
  [*] --> pendingToPay
  pendingToPay --> paymentDone: Stripe Checkout / Webhook
  pendingToPay --> cancelled: Owner Cancels
  paymentDone --> pending_approval: Admin Dispatches Decorator
  pending_approval --> decorator_assigned: Decorator Accepts
  pending_approval --> paymentDone: Decorator Declines
  decorator_assigned --> planning_phase
  planning_phase --> materials_prepared
  materials_prepared --> on_the_way
  on_the_way --> setup_in_progress
  setup_in_progress --> completed
```

---

## Core Capabilities

- **Client Experience**
  - **Service & Package Discovery:** Filterable catalog by service category, price tier, and search query, plus an interactive **64-district Leaflet coverage map** (`Coverage.jsx`).
  - **Interactive Quote Configurator (`/package/:id`):** Adjust guest capacity (`Intimate`, `Standard`, `Grand`), toggle service mode (`On-Site` vs. `In-Studio`), and select signature add-ons with instant pricing calculations mirrored on the server.
  - **Consultation Scheduler (`/consultation`):** Book dedicated in-studio or on-site design walkthroughs.
  - **Live 9-Stage Tracker & Reviews:** Visual milestone progress tracker, verified post-completion star ratings, and instant **PDF payment receipts** (`jsPDF`).

- **Decorator Workspace**
  - **Assignment Queue:** Review pending admin dispatch requests with client venue details and accept/decline jobs atomically.
  - **On-Site Stage Progression:** Step active jobs from planning through material prep, transit, setup, and completion.
  - **Earnings Ledger:** Project-by-project payout breakdown (`75%` share) with Recharts trend visualization.

- **Studio Administration**
  - **Role & Application Governance:** Approve/reject incoming decorator applications, manage user roles, and toggle account status.
  - **Order Dispatch:** Match paid bookings against currently available decorators.
  - **Revenue & Demand Analytics:** Aggregated daily revenue area charts, service popularity histograms, and active coverage monitoring.

---

## Engineering & Security Design

- **Server-Authoritative Pricing & Stripe Webhooks:** Booking quotes and Stripe Checkout `unit_amount` values are computed/fetched strictly from MongoDB on the server—client-submitted prices are never trusted. Payment completion is idempotent across both client redirect verification and `/webhooks/stripe` (`transactionId` unique index).
- **Strict RBAC & Mass-Assignment Protection:** Every protected endpoint verifies Firebase ID tokens via Firebase Admin SDK, validates payloads through Zod schemas (`src/validators/schemas.js`), checks resource ownership to block IDOR, and locks `POST /users` to `role: "user"`.
- **Read-Only Sandbox Mode:** Shared preview accounts (`Client`, `Decorator`, `Admin`) can inspect every dashboard, chart, and tracker while a server-side `blockDemoMutations` middleware blocks destructive or permanent database writes (`403 DEMO_READ_ONLY`).
- **Performance Optimization:** Route-level `React.lazy` + `Suspense` splitting and Vite `manualChunks` keep the main entry JS bundle at **129 kB** (`46.7 kB` gzipped), isolating `recharts`, `leaflet`, `firebase`, `framer-motion`, and `jspdf` into separate async chunks.
- **Automated Quality Gates:** 26 automated tests across Vitest + Supertest (server) and Vitest + React Testing Library (client), zero-error ESLint config, and GitHub Actions CI.

---

## Getting Started Locally

### Prerequisites
- Node.js `>= 20`
- MongoDB Atlas (or local MongoDB URI)
- Firebase project (Web SDK + Admin SDK service account JSON)
- Stripe test account

### 1. Configure Environment Variables

**Server (`Style-Decor_Server/.env`)** — copy from `Style-Decor_Server/.env.example`:
```env
PORT=3333
SITE_DOMAIN=http://localhost:5173
DB_USER=your_mongodb_username
DB_PASS=your_mongodb_password
# Optional override for local MongoDB:
# MONGODB_URI=mongodb://127.0.0.1:27017
STRIPE_SECRET=sk_test_your_stripe_secret_key
FB_SERVICE_KEY=your_base64_encoded_firebase_admin_service_account_json
```

**Client (`Style-Decor_Client/.env`)** — copy from `Style-Decor_Client/.env.example`:
```env
VITE_API_URL=http://localhost:3333
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=style-decor-44738.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=style-decor-44738
VITE_FIREBASE_STORAGE_BUCKET=style-decor-44738.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_IMAGE_HOST_KEY=your_imgbb_api_key
```

### 2. Install, Seed & Run

```bash
# Install dependencies
npm --prefix Style-Decor_Server install
npm --prefix Style-Decor_Client install

# (Optional) Seed sample services, packages, and reviews
npm --prefix Style-Decor_Server run seed

# Start backend (http://localhost:3333) and frontend (http://localhost:5173)
npm --prefix Style-Decor_Server run dev
npm --prefix Style-Decor_Client run dev
```

### 3. Run Tests & Checks

```bash
# Server unit & API security tests
npm --prefix Style-Decor_Server test

# Client lint, unit/UI tests, and production build
npm --prefix Style-Decor_Client run lint
npm --prefix Style-Decor_Client test
npm --prefix Style-Decor_Client run build
```

---

## Deployment Notes

- **Vercel (Backend):** Configure project **Root Directory** as `Style-Decor_Server` (uses `Style-Decor_Server/vercel.json`).
- **Firebase Hosting (Frontend):** Configure project **Root Directory** as `Style-Decor_Client` (`npm run build` outputs to `dist/`).
- **Docker:** Dedicated `Dockerfile`s are included in both `Style-Decor_Server/` and `Style-Decor_Client/`.
