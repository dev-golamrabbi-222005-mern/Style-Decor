import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { ObjectId } from "mongodb";
import { createApp } from "../src/app.js";

function createMemoryCollection(initial = []) {
  const docs = initial.map((d) => ({ ...d, _id: d._id || new ObjectId() }));
  const matches = (doc, query = {}) =>
    Object.entries(query).every(([k, v]) =>
      v instanceof ObjectId ? String(doc[k]) === String(v) : doc[k] === v
    );
  return {
    async findOne(query) {
      return docs.find((d) => matches(d, query)) || null;
    },
    find(query = {}) {
      let res = docs.filter((d) => matches(d, query));
      const cursor = {
        sort() {
          return cursor;
        },
        skip(n) {
          res = res.slice(n);
          return cursor;
        },
        limit(n) {
          res = res.slice(0, n);
          return cursor;
        },
        async toArray() {
          return res;
        },
      };
      return cursor;
    },
    async insertOne(doc) {
      const inserted = { ...doc, _id: doc._id || new ObjectId() };
      docs.push(inserted);
      return { acknowledged: true, insertedId: inserted._id };
    },
    async updateOne(filter, update) {
      const idx = docs.findIndex((d) => matches(d, filter));
      if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
      if (update.$set) Object.assign(docs[idx], update.$set);
      return { matchedCount: 1, modifiedCount: 1 };
    },
    async deleteOne(filter) {
      const idx = docs.findIndex((d) => matches(d, filter));
      if (idx === -1) return { deletedCount: 0 };
      docs.splice(idx, 1);
      return { deletedCount: 1 };
    },
    async countDocuments(query = {}) {
      return docs.filter((d) => matches(d, query)).length;
    },
    async estimatedDocumentCount() {
      return docs.length;
    },
    aggregate() {
      return { async toArray() { return []; } };
    },
  };
}

describe("3-Role Protected Demo Sandbox", () => {
  let app;
  const userId = new ObjectId();
  const decoratorId = new ObjectId();
  const bookingId = new ObjectId();

  beforeEach(() => {
    const collections = {
      usersCollection: createMemoryCollection([
        { _id: userId, email: "real@test.com", displayName: "Real User", role: "user", status: "active" },
        { email: "demoUser.styledecor@gmail.com", displayName: "Demo Client", role: "user", status: "active" },
        { email: "demoDecorator.styledecor@gmail.com", displayName: "Demo Decorator", role: "decorator", status: "active" },
        { email: "demoAdmin.styledecor@gmail.com", displayName: "Demo Admin", role: "admin", status: "active" },
      ]),
      decoratorsCollection: createMemoryCollection([
        {
          _id: decoratorId,
          email: "demoDecorator.styledecor@gmail.com",
          displayName: "Demo Decorator",
          experience: 5,
          applicationStatus: "approved",
          role: "decorator",
          status: "available",
        },
      ]),
      coverageCollection: createMemoryCollection([]),
      reviewsCollection: createMemoryCollection([]),
      servicesCollection: createMemoryCollection([]),
      packagesCollection: createMemoryCollection([]),
      bookingsCollection: createMemoryCollection([
        {
          _id: bookingId,
          userEmail: "demoUser.styledecor@gmail.com",
          decoratorEmail: "demoDecorator.styledecor@gmail.com",
          packageName: "Royal Stage",
          serviceName: "Wedding",
          price: 50000,
          status: "pending-approval",
          paymentStatus: "Paid",
        },
      ]),
      paymentsCollection: createMemoryCollection([]),
      contactsCollection: createMemoryCollection([]),
      newsletterCollection: createMemoryCollection([]),
    };

    const verifyIdToken = async (token) => {
      const map = {
        "demo-user": "demoUser.styledecor@gmail.com",
        "demo-dec": "demoDecorator.styledecor@gmail.com",
        "demo-admin": "demoAdmin.styledecor@gmail.com",
        "real-user": "real@test.com",
      };
      if (!map[token]) throw new Error("Invalid token");
      return { email: map[token] };
    };

    app = createApp({
      collections,
      stripeClient: { checkout: { sessions: { create: async () => ({ url: "https://stripe.test" }) } } },
      verifyIdToken,
      env: { SITE_DOMAIN: "http://localhost:5173", NODE_ENV: "test" },
    });
  });

  it("identifies all 3 demo roles with isDemo: true while keeping real users isDemo: false", async () => {
    const rClient = await request(app)
      .get("/users/role?email=demoUser.styledecor@gmail.com")
      .set("Authorization", "Bearer demo-user");
    expect(rClient.status).toBe(200);
    expect(rClient.body).toMatchObject({ role: "user", isDemo: true });

    const rDec = await request(app)
      .get("/users/role?email=demoDecorator.styledecor@gmail.com")
      .set("Authorization", "Bearer demo-dec");
    expect(rDec.status).toBe(200);
    expect(rDec.body).toMatchObject({ role: "decorator", isDemo: true });

    const rAdmin = await request(app)
      .get("/users/role?email=demoAdmin.styledecor@gmail.com")
      .set("Authorization", "Bearer demo-admin");
    expect(rAdmin.status).toBe(200);
    expect(rAdmin.body).toMatchObject({ role: "admin", isDemo: true });

    const rReal = await request(app)
      .get("/users/role?email=real@test.com")
      .set("Authorization", "Bearer real-user");
    expect(rReal.status).toBe(200);
    expect(rReal.body.isDemo).toBe(false);
  });

  it("allows all 3 demo roles to read their respective dashboards and analytics", async () => {
    const adminStats = await request(app)
      .get("/revenue-stats")
      .set("Authorization", "Bearer demo-admin");
    expect(adminStats.status).toBe(200);

    const adminUsers = await request(app)
      .get("/users")
      .set("Authorization", "Bearer demo-admin");
    expect(adminUsers.status).toBe(200);

    const decBookings = await request(app)
      .get("/bookings?decoratorEmail=demoDecorator.styledecor@gmail.com")
      .set("Authorization", "Bearer demo-dec");
    expect(decBookings.status).toBe(200);

    const clientDash = await request(app)
      .get("/dashboard-stats")
      .set("Authorization", "Bearer demo-user");
    expect(clientDash.status).toBe(200);
    expect(clientDash.body.isDemo).toBe(true);
  });

  it("blocks destructive and state-mutating operations across all 3 demo roles with 403", async () => {
    const adminDeleteUser = await request(app)
      .delete(`/users/${userId}`)
      .set("Authorization", "Bearer demo-admin");
    expect(adminDeleteUser.status).toBe(403);
    expect(adminDeleteUser.body.message).toMatch(/demo/i);

    const adminBan = await request(app)
      .patch(`/users/ban/${userId}`)
      .set("Authorization", "Bearer demo-admin");
    expect(adminBan.status).toBe(403);

    const adminPromote = await request(app)
      .patch(`/users/admin/${userId}`)
      .set("Authorization", "Bearer demo-admin");
    expect(adminPromote.status).toBe(403);

    const adminAssign = await request(app)
      .patch(`/bookings/assign/${bookingId}`)
      .set("Authorization", "Bearer demo-admin")
      .send({ decoratorEmail: "demoDecorator.styledecor@gmail.com" });
    expect(adminAssign.status).toBe(403);

    const decAccept = await request(app)
      .patch(`/bookings/${bookingId}/accept`)
      .set("Authorization", "Bearer demo-dec");
    expect(decAccept.status).toBe(403);

    const clientBook = await request(app)
      .post("/bookings")
      .set("Authorization", "Bearer demo-user")
      .send({
        packageName: "Royal Stage",
        serviceName: "Wedding",
        price: 50000,
        bookingDate: "2026-12-29",
        location: "Dhaka",
      });
    expect(clientBook.status).toBe(403);

    const clientCheckout = await request(app)
      .post("/StyleDecor-checkout-session")
      .set("Authorization", "Bearer demo-user")
      .send({ bookingId: String(bookingId) });
    expect(clientCheckout.status).toBe(403);
  });

  it("still allows real non-demo users to create bookings normally", async () => {
    const res = await request(app)
      .post("/bookings")
      .set("Authorization", "Bearer real-user")
      .send({
        packageName: "Royal Stage",
        serviceName: "Wedding",
        price: 50000,
        bookingDate: "2026-12-29",
        location: "Dhaka",
      });
    expect(res.status).toBe(200);
  });
});
