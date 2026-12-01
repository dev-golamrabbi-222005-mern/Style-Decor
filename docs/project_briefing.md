# StyleDecor — Project Briefing

## 1. Product Summary
StyleDecor is a full-stack operations and appointment platform designed for a modern interior and event decoration studio. It digitizes service discovery, custom package quoting, consultation scheduling, Stripe checkout, decorator dispatch, and live on-site execution tracking across **Clients**, **Decorators**, and **Admins**.

---

## 2. System Architecture

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, DaisyUI, TanStack Query | Role-scoped SPA with lazy-loaded routes, interactive quote configurator, Leaflet 64-district map, Recharts analytics, and jsPDF receipts |
| **Backend** | Node.js, Express 5, Zod, Helmet, Rate Limiter | Modular REST API enforcing schema validation, RBAC, IDOR checks, deterministic pricing, and booking state transitions |
| **Auth** | Firebase Authentication + Firebase Admin SDK | Email/password, Google OAuth, password recovery, and server-side Bearer ID token verification |
| **Database** | MongoDB Atlas | Collections for `users`, `decorators`, `services`, `packages`, `bookings`, `payments`, `reviews`, `coverageAreas`, `contacts`, `newsletter` |
| **Payments** | Stripe Checkout + `/webhooks/stripe` | Server-priced checkout sessions with idempotent payment recording and unique `transactionId` indexing |

---

## 3. Access Control & Sandbox Matrix

| Role | Read Scope | Write Scope |
| :--- | :--- | :--- |
| **Public** | Services, packages, coverage map, sanitized top decorators, client reviews | Contact & newsletter submissions (rate-limited) |
| **Client (`user`)** | Own bookings, own payment history, dashboard spend summary | Create/edit/cancel unpaid bookings, initiate checkout, post reviews on completed orders |
| **Decorator (`decorator`)** | Assigned bookings, earnings summary (`75%` share) | Accept/reject dispatched projects, advance active workflow stages, toggle availability |
| **Admin (`admin`)** | All users, decorator applications, bookings, payments, revenue analytics | Approve/reject/ban/promote users & decorators, dispatch orders, create services |
| **Shared Demo Accounts (`isDemo: true`)** | Full read-only access to the respective role's dashboards, charts, trackers, and PDFs | **Blocked (`403 DEMO_READ_ONLY`)** via `blockDemoMutations` middleware to protect live data integrity |

---

## 4. Key Domain Guarantees
1. **Booking State Machine:** Transitions must follow `pendingToPay → paymentDone → pending-approval → decorator-assigned → planning-phase → materials-prepared → on-the-way → setup-in-progress → completed` (with cancellation restricted to unpaid bookings and decline returning to `paymentDone`).
2. **Authoritative Pricing:** Package quote multipliers (`intimate`, `standard`, `grand`) and add-ons are mirrored on client and server (`pricing.js`), with MongoDB acting as the single source of truth during booking creation and Stripe checkout.
3. **CI/CD & Test Coverage:** Unified GitHub Actions pipeline (`.github/workflows/ci.yml`) runs ESLint, Vitest + Supertest API security/state-machine suites, Vitest + React Testing Library UI suites, and production Vite bundling.
