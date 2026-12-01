import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { ObjectId } from "mongodb";
import { createApp } from "../src/app.js";

function createMemoryCollection(initial = []) {
  let docs = initial.map((d) => ({ ...d, _id: d._id || new ObjectId() }));

  const matches = (doc, query = {}) =>
    Object.entries(query).every(([k, v]) => {
      if (v instanceof ObjectId) return String(doc[k]) === String(v);
      return doc[k] === v;
    });

  return {
    _docs: () => docs,
    async findOne(query, options = {}) {
      const found = docs.find((d) => matches(d, query)) || null;
      if (!found) return null;
      return applyProjection(found, options.projection);
    },
    find(query = {}, options = {}) {
      let result = docs.filter((d) => matches(d, query));
      if (options.projection) {
        result = result.map((d) => applyProjection(d, options.projection));
      }
      const cursor = {
        sort(sortSpec) {
          const [[field, dir]] = Object.entries(sortSpec);
          result = [...result].sort((a, b) => {
            const av = a[field] ?? 0;
            const bv = b[field] ?? 0;
            return dir === -1 ? (bv > av ? 1 : -1) : (av > bv ? 1 : -1);
          });
          return cursor;
        },
        skip(n) {
          result = result.slice(n);
          return cursor;
        },
        limit(n) {
          result = result.slice(0, n);
          return cursor;
        },
        async toArray() {
          return result;
        },
      };
      return cursor;
    },
    async insertOne(doc) {
      const newDoc = { ...doc, _id: doc._id || new ObjectId() };
      docs.push(newDoc);
      return { acknowledged: true, insertedId: newDoc._id };
    },
    async updateOne(filter, update) {
      const idx = docs.findIndex((d) => matches(d, filter));
      if (idx === -1) return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
      const target = { ...docs[idx] };
      if (update.$set) Object.assign(target, update.$set);
      if (update.$unset) {
        for (const k of Object.keys(update.$unset)) delete target[k];
      }
      docs[idx] = target;
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    },
    async deleteOne(filter) {
      const idx = docs.findIndex((d) => matches(d, filter));
      if (idx === -1) return { acknowledged: true, deletedCount: 0 };
      docs.splice(idx, 1);
      return { acknowledged: true, deletedCount: 1 };
    },
    async countDocuments(query = {}) {
      return docs.filter((d) => matches(d, query)).length;
    },
    async estimatedDocumentCount() {
      return docs.length;
    },
    aggregate(pipeline) {
      return {
        async toArray() {
          let current = [...docs];
          for (const stage of pipeline) {
            if (stage.$match) {
              current = current.filter((d) => matches(d, stage.$match));
            } else if (stage.$group) {
              const groups = new Map();
              for (const doc of current) {
                let key = null;
                if (typeof stage.$group._id === "string" && stage.$group._id.startsWith("$")) {
                  key = doc[stage.$group._id.slice(1)];
                } else if (stage.$group._id?.$dateToString) {
                  const dateVal = new Date(doc[stage.$group._id.$dateToString.date.slice(1)]);
                  key = dateVal.toISOString().slice(0, 10);
                }
                const g = groups.get(key) || { _id: key, total: 0, count: 0 };
                if (stage.$group.total) {
                  g.total += Number(doc.amount || 0);
                }
                if (stage.$group.count) {
                  g.count += 1;
                }
                groups.set(key, g);
              }
              current = [...groups.values()];
            } else if (stage.$project) {
              current = current.map((d) => {
                const out = {};
                for (const [k, expr] of Object.entries(stage.$project)) {
                  if (k === "_id" && expr === 0) continue;
                  if (typeof expr === "string" && expr.startsWith("$")) {
                    out[k] = d[expr.slice(1)];
                  } else {
                    out[k] = d[k];
                  }
                }
                return out;
              });
            }
          }
          return current;
        },
      };
    },
  };
}

function applyProjection(doc, projection) {
  if (!projection) return { ...doc };
  const out = {};
  const entries = Object.entries(projection);
  const isExclusion = entries.some(([, v]) => v === 0);
  if (isExclusion) {
    Object.assign(out, doc);
    for (const [k, v] of entries) {
      if (v === 0) delete out[k];
    }
    return out;
  }
  out._id = doc._id;
  for (const [k, v] of entries) {
    if (v === 1 && doc[k] !== undefined) out[k] = doc[k];
  }
  return out;
}

describe("Style-Decor API Security & Core Workflows", () => {
  let app;
  let collections;
  let capturedStripeSessionInput;
  const bookingId = new ObjectId();
  const otherBookingId = new ObjectId();
  const packageId = new ObjectId();

  beforeEach(() => {
    capturedStripeSessionInput = null;
    collections = {
      usersCollection: createMemoryCollection([
        { email: "admin@test.com", displayName: "Admin", role: "admin", status: "active" },
        { email: "user@test.com", displayName: "User", role: "user", status: "active" },
        { email: "other@test.com", displayName: "Other", role: "user", status: "active" },
        { email: "dec@test.com", displayName: "Decorator", role: "decorator", status: "active" },
      ]),
      decoratorsCollection: createMemoryCollection([
        {
          email: "dec@test.com",
          displayName: "Elena Vance",
          photoURL: "https://example.com/dec.jpg",
          experience: 6,
          applicationStatus: "approved",
          role: "decorator",
          status: "available",
        },
      ]),
      coverageCollection: createMemoryCollection([{ district: "Dhaka", covered_area: ["Uttara"] }]),
      reviewsCollection: createMemoryCollection([]),
      servicesCollection: createMemoryCollection([
        { service_name: "Wedding Stage", cost: 5000, unit: "event", category: "wedding", description: "Luxury wedding decor." },
      ]),
      packagesCollection: createMemoryCollection([
        {
          _id: packageId,
          package_name: "Royal Floral Stage",
          parent_service: "Wedding Stage",
          price: 85000,
          delivery_time: "2 Days",
          description: "Grand floral setup",
          features: ["Stage", "Lighting"],
          image: "https://example.com/pkg.jpg",
        },
      ]),
      bookingsCollection: createMemoryCollection([
        {
          _id: bookingId,
          userEmail: "user@test.com",
          userName: "User",
          packageId: String(packageId),
          packageName: "Royal Floral Stage",
          serviceName: "Wedding Stage",
          price: 85000,
          bookingDate: "2026-12-25",
          location: "Dhaka",
          status: "pendingToPay",
          paymentStatus: "unPaid",
        },
        {
          _id: otherBookingId,
          userEmail: "other@test.com",
          userName: "Other",
          packageName: "Royal Floral Stage",
          serviceName: "Wedding Stage",
          price: 85000,
          bookingDate: "2026-12-26",
          location: "Chittagong",
          decoratorEmail: "dec@test.com",
          status: "decorator-assigned",
          paymentStatus: "Paid",
        },
      ]),
      paymentsCollection: createMemoryCollection([
        {
          amount: 85000,
          currency: "usd",
          customerEmail: "other@test.com",
          bookingId: String(otherBookingId),
          packageName: "Royal Floral Stage",
          transactionId: "pi_123",
          paymentStatus: "paid",
          trackingId: "SDC-20261201-ABC123",
          paidAt: new Date("2026-12-01T00:00:00Z"),
        },
      ]),
      contactsCollection: createMemoryCollection([]),
      newsletterCollection: createMemoryCollection([]),
    };

    const verifyIdToken = async (token) => {
      if (token === "admin-token") return { email: "admin@test.com" };
      if (token === "user-token") return { email: "user@test.com" };
      if (token === "newuser-token") return { email: "attacker@test.com" };
      if (token === "dec-token") return { email: "dec@test.com" };
      throw new Error("Invalid token");
    };

    const stripeClient = {
      checkout: {
        sessions: {
          create: async (payload) => {
            capturedStripeSessionInput = payload;
            return { id: "cs_test_123", url: "https://checkout.stripe.com/pay/cs_test_123" };
          },
          retrieve: async () => ({
            id: "cs_test_123",
            payment_status: "paid",
            payment_intent: "pi_new_999",
            amount_total: 8500000,
            currency: "usd",
            customer_email: "user@test.com",
            metadata: { parcelId: String(bookingId), parcelName: "Royal Floral Stage" },
          }),
        },
      },
      webhooks: {
        constructEvent: () => ({ type: "checkout.session.completed", data: { object: {} } }),
      },
    };

    app = createApp({
      collections,
      stripeClient,
      verifyIdToken,
      env: {
        SITE_DOMAIN: "http://localhost:5173",
        CORS_ORIGIN: "http://localhost:5173",
        NODE_ENV: "test",
      },
    });
  });

  it("blocks unauthenticated POST /users and prevents role escalation", async () => {
    const unauth = await request(app)
      .post("/users")
      .send({ email: "attacker@test.com", role: "admin" });
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .post("/users")
      .set("Authorization", "Bearer newuser-token")
      .send({
        email: "attacker@test.com",
        displayName: "Attacker",
        role: "admin",
        status: "superadmin",
      });
    expect(res.status).toBe(200);
    const saved = await collections.usersCollection.findOne({ email: "attacker@test.com" });
    expect(saved.role).toBe("user");
    expect(saved.status).toBe("active");
  });

  it("protects /revenue-stats with admin-only RBAC and includes totalBookings", async () => {
    expect((await request(app).get("/revenue-stats")).status).toBe(401);
    expect(
      (await request(app).get("/revenue-stats").set("Authorization", "Bearer user-token")).status
    ).toBe(403);

    const adminRes = await request(app)
      .get("/revenue-stats")
      .set("Authorization", "Bearer admin-token");
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.totalRevenue).toBe(85000);
    expect(adminRes.body.totalBookings).toBe(2);
  });

  it("prevents IDOR on GET /bookings and GET /bookings/:id", async () => {
    const listAllAsUser = await request(app)
      .get("/bookings")
      .set("Authorization", "Bearer user-token");
    expect(listAllAsUser.status).toBe(403);

    const readOtherById = await request(app)
      .get(`/bookings/${otherBookingId}`)
      .set("Authorization", "Bearer user-token");
    expect(readOtherById.status).toBe(403);

    const readOwnById = await request(app)
      .get(`/bookings/${bookingId}`)
      .set("Authorization", "Bearer user-token");
    expect(readOwnById.status).toBe(200);
  });

  it("returns 400 for malformed ObjectId instead of crashing", async () => {
    const res = await request(app)
      .get("/bookings/not-a-valid-id")
      .set("Authorization", "Bearer admin-token");
    expect(res.status).toBe(400);
  });

  it("rejects client-tampered price in Stripe checkout and uses authoritative DB price", async () => {
    const unauth = await request(app)
      .post("/StyleDecor-checkout-session")
      .send({ bookingId: String(bookingId), price: 1 });
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .post("/StyleDecor-checkout-session")
      .set("Authorization", "Bearer user-token")
      .send({
        bookingId: String(bookingId),
        price: 1, // tampered!
        packageName: "Hacked",
        userEmail: "user@test.com",
      });
    expect(res.status).toBe(200);
    expect(capturedStripeSessionInput.line_items[0].price_data.unit_amount).toBe(85000 * 100);
    expect(capturedStripeSessionInput.line_items[0].price_data.product_data.name).toBe(
      "Royal Floral Stage"
    );
  });

  it("prevents mass-assignment on PATCH /bookings/:id", async () => {
    const blockedStatus = await request(app)
      .patch(`/bookings/${bookingId}`)
      .set("Authorization", "Bearer user-token")
      .send({ status: "completed" });
    expect(blockedStatus.status).toBe(400);

    const res = await request(app)
      .patch(`/bookings/${bookingId}`)
      .set("Authorization", "Bearer user-token")
      .send({
        bookingDate: "2026-12-30",
        location: "Banani, Dhaka",
        paymentStatus: "Paid",
        price: 1,
      });
    expect(res.status).toBe(200);
    const updated = await collections.bookingsCollection.findOne({ _id: bookingId });
    expect(updated.bookingDate).toBe("2026-12-30");
    expect(updated.location).toBe("Banani, Dhaka");
    expect(updated.paymentStatus).toBe("unPaid");
    expect(updated.price).toBe(85000);
    expect(updated.status).toBe("pendingToPay");
  });

  it("computes authoritative package quote on POST /bookings and validates completed-only reviews", async () => {
    const createRes = await request(app)
      .post("/bookings")
      .set("Authorization", "Bearer user-token")
      .send({
        packageId: String(packageId),
        packageName: "Royal Floral Stage",
        serviceName: "Wedding Stage",
        price: 1, // tampered client price!
        bookingDate: "2026-12-28",
        location: "Gulshan, Dhaka",
        serviceMode: "on-site",
        guestTier: "standard", // 1.15 * 85000 = 97750
        addons: ["Ambient Fairy Lighting"], // + 5000 => 102750
      });
    expect(createRes.status).toBe(200);
    const created = await collections.bookingsCollection.findOne({ _id: new ObjectId(createRes.body.insertedId) });
    expect(created.price).toBe(102750);
    expect(created.status).toBe("pendingToPay");

    const earlyReview = await request(app)
      .post("/usersReviews")
      .set("Authorization", "Bearer user-token")
      .send({ bookingId: String(bookingId), ratings: 5, review: "Amazing work!" });
    expect(earlyReview.status).toBe(400);
  });

  it("handles Stripe webhook idempotently", async () => {
    const eventPayload = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_wh_1",
          payment_status: "paid",
          payment_intent: "pi_wh_1",
          amount_total: 8500000,
          currency: "usd",
          customer_email: "user@test.com",
          metadata: { parcelId: String(bookingId), parcelName: "Royal Floral Stage" },
        },
      },
    };
    const first = await request(app)
      .post("/webhooks/stripe")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(eventPayload));
    expect(first.status).toBe(200);

    const second = await request(app)
      .post("/webhooks/stripe")
      .set("Content-Type", "application/json")
      .send(JSON.stringify(eventPayload));
    expect(second.status).toBe(200);

    const payments = await collections.paymentsCollection.find({ transactionId: "pi_wh_1" }).toArray();
    expect(payments.length).toBe(1);
    const booking = await collections.bookingsCollection.findOne({ _id: bookingId });
    expect(booking.paymentStatus).toBe("Paid");
    expect(booking.status).toBe("paymentDone");
  });

  it("enforces booking state machine transitions on PATCH /bookings/:id/status", async () => {
    const invalidJump = await request(app)
      .patch(`/bookings/${otherBookingId}/status`)
      .set("Authorization", "Bearer dec-token")
      .send({ status: "completed" });
    expect(invalidJump.status).toBe(400);

    const validNext = await request(app)
      .patch(`/bookings/${otherBookingId}/status`)
      .set("Authorization", "Bearer dec-token")
      .send({ status: "planning-phase" });
    expect(validNext.status).toBe(200);
  });

  it("returns popular packages even when collection has fewer than 32 items and hides decorator emails on /decorators/top", async () => {
    const popRes = await request(app).get("/popular-packages");
    expect(popRes.status).toBe(200);
    expect(popRes.body.length).toBe(1);

    const decRes = await request(app).get("/decorators/top");
    expect(decRes.status).toBe(200);
    expect(decRes.body.length).toBe(1);
    expect(decRes.body[0].email).toBeUndefined();
    expect(decRes.body[0].displayName).toBe("Elena Vance");
  });

  it("allows production Firebase Hosting origin even when SITE_DOMAIN defaults to localhost", async () => {
    const { loadEnv } = await import("../src/config/env.js");
    const prodEnv = loadEnv({
      NODE_ENV: "production",
      DB_USER: "u",
      DB_PASS: "p",
      STRIPE_SECRET: "sk_test_123",
      FB_SERVICE_KEY: "abc",
    });

    const prodApp = createApp({
      collections,
      stripeClient: {},
      verifyIdToken: async () => ({ email: "user@test.com" }),
      env: prodEnv,
    });

    const res = await request(prodApp)
      .get("/health")
      .set("Origin", "https://style-decor-44738.web.app")
      .set("X-Forwarded-For", "203.0.113.10")
      .set("Forwarded", "for=203.0.113.10;proto=https");
    expect(res.status).toBe(200);
    expect(res.headers["access-control-allow-origin"]).toBe(
      "https://style-decor-44738.web.app"
    );
    expect(prodApp.get("trust proxy")).toBe(1);
  });

  it("exposes non-secret database diagnostics on /health without leaking credentials", async () => {
    const { loadEnv } = await import("../src/config/env.js");
    const envWithCreds = loadEnv({
      NODE_ENV: "production",
      SITE_DOMAIN: '"https://style-decor-44738.web.app/"',
      DB_USER: '"Style-Decor_DB"',
      DB_PASS: "SuperSecretPass123",
      DB_NAME: '"Style-Decor_DB"',
      STRIPE_SECRET: "sk_test_123",
      FB_SERVICE_KEY: "abc",
    });

    const diagApp = createApp({
      collections,
      stripeClient: {},
      verifyIdToken: async () => ({ email: "user@test.com" }),
      env: envWithCreds,
    });

    const res = await request(diagApp).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.dbHost).toBe("cluster0.gh1jtid.mongodb.net");
    expect(res.body.dbName).toBe("Style-Decor_DB");
    expect(res.body.uriSource).toBe("DB_USER/DB_PASS");
    expect(res.body.catalogCounts).toEqual({
      services: 1,
      packages: 1,
      decorators: 1,
    });
    expect(JSON.stringify(res.body)).not.toContain("SuperSecretPass123");
    expect(JSON.stringify(res.body)).not.toContain("mongodb+srv");

    const uriEnv = loadEnv({
      NODE_ENV: "production",
      MONGODB_URI: "mongodb+srv://otheruser:HiddenSecret@other.cluster.mongodb.net/?retryWrites=true",
      STRIPE_SECRET: "sk_test_123",
    });
    expect(uriEnv.uriSource).toBe("MONGODB_URI");
    expect(uriEnv.dbHost).toBe("other.cluster.mongodb.net");

    const explicitCredsOverInjectedUri = loadEnv({
      NODE_ENV: "production",
      MONGODB_URI: "mongodb+srv://auto:pass@atlas-beige-lamp.af4qjgo.mongodb.net/?appName=Cluster0",
      DB_USER: "Style-Decor_DB",
      DB_PASS: "SuperSecretPass123",
      STRIPE_SECRET: "sk_test_123",
    });
    expect(explicitCredsOverInjectedUri.uriSource).toBe("DB_USER/DB_PASS");
    expect(explicitCredsOverInjectedUri.dbHost).toBe("cluster0.gh1jtid.mongodb.net");
  });
});
