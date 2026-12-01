# Style Decor — Modular Express 5 API Server

Hardened, modular Node.js + Express 5 backend powering **StyleDecor** with Firebase Admin JWT verification, Zod schema validation, Stripe Checkout + idempotent webhook processing, MongoDB indexing, and strict booking state-machine enforcement.

---

## Architecture & Booking State Machine

```
src/
├── config/         # Zod-validated env, MongoDB + indexes, Firebase Admin init
├── middlewares/    # Firebase auth, Admin/Decorator RBAC, ObjectId & Zod validators, error handler
├── routes/         # Users, Decorators, Catalog, Bookings, Payments (+ Webhook), Analytics, Engagement
├── services/       # Booking state machine, deterministic pricing, tracking ID generator
├── validators/     # Strict Zod request schemas (prevents mass-assignment & role escalation)
└── app.js          # Dependency-injected Express app factory (testable + Vercel-ready)
```

```mermaid
stateDiagram-v2
  [*] --> pendingToPay
  pendingToPay --> paymentDone: Stripe Paid / Webhook
  pendingToPay --> cancelled: Owner Cancels
  paymentDone --> pending_approval: Admin Assigns Decorator
  pending_approval --> decorator_assigned: Decorator Accepts
  pending_approval --> paymentDone: Decorator Rejects
  decorator_assigned --> planning_phase
  planning_phase --> materials_prepared
  materials_prepared --> on_the_way
  on_the_way --> setup_in_progress
  setup_in_progress --> completed
```

## Security Controls Implemented

- **Zero Client Price Trust:** `POST /bookings` (when `packageId` is supplied) and `POST /StyleDecor-checkout-session` compute/read prices exclusively from MongoDB.
- **Role-Lock & IDOR Prevention:** `POST /users` requires Firebase Auth and locks `role: "user"`; `GET /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id`, and `GET /payments` enforce ownership or admin/assigned-decorator checks.
- **Mass-Assignment Protection:** Every mutation route parses `req.body` through strict Zod schemas before touching MongoDB.
- **Admin Analytics Protection:** `GET /revenue-stats` enforces `verifyFirebaseToken` + `requireAdmin`.
- **Hardened HTTP Layer:** `helmet`, origin-restricted `cors`, `express-rate-limit`, and `ObjectId` format validation.

## Local Setup & Commands

1. Copy `.env.example` to `.env` and set `DB_USER`, `DB_PASS` (or `MONGODB_URI`), `STRIPE_SECRET`, `FB_SERVICE_KEY`, `SITE_DOMAIN=http://localhost:5173`.
2. Install, seed sample catalog data, test, and run:
   ```bash
   npm install
   npm run seed
   npm test
   npm run dev
   ```
