const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { createAuthMiddlewares } = require("./middlewares/auth");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");
const { createUsersRouter } = require("./routes/users.routes");
const { createDecoratorsRouter } = require("./routes/decorators.routes");
const { createCatalogRouter } = require("./routes/catalog.routes");
const { createBookingsRouter } = require("./routes/bookings.routes");
const { createPaymentsRouter } = require("./routes/payments.routes");
const { createAnalyticsRouter } = require("./routes/analytics.routes");
const { createEngagementRouter } = require("./routes/engagement.routes");

function createApp({ collections, stripeClient, verifyIdToken, env }) {
  const app = express();
  app.set("trust proxy", 1);

  app.use(helmet());

  const allowedOrigins = (env.corsOrigins || [
    env.SITE_DOMAIN || "http://localhost:5173",
    "https://style-decor-44738.web.app",
    "https://style-decor-44738.firebaseapp.com",
    "http://localhost:5173",
  ]).map((o) => String(o).replace(/\/+$/, ""));

  app.use(
    cors({
      origin(origin, callback) {
        const cleanOrigin = origin ? origin.replace(/\/+$/, "") : origin;
        if (!cleanOrigin || allowedOrigins.includes(cleanOrigin) || env.NODE_ENV === "test") {
          return callback(null, true);
        }
        const err = new Error("CORS origin not allowed");
        err.statusCode = 403;
        return callback(err);
      },
      credentials: true,
    })
  );

  if (env.NODE_ENV !== "test") {
    app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 300,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        validate: { forwardedHeader: false },
      })
    );
  }

  const auth = createAuthMiddlewares({
    collections,
    verifyIdToken,
    demoEmails: env.demoEmails,
  });
  const payments = createPaymentsRouter({ collections, auth, stripeClient, env });

  // Stripe webhook requires raw body before express.json()
  app.post(
    "/webhooks/stripe",
    express.raw({ type: "application/json" }),
    payments.webhookHandler
  );

  app.use(express.json({ limit: "1mb" }));

  app.get("/", (req, res) => {
    res.send("Style Decor API is running");
  });

  app.get("/health", async (req, res) => {
    const safeCount = (col) =>
      typeof col?.estimatedDocumentCount === "function"
        ? col.estimatedDocumentCount().catch(() => 0)
        : Promise.resolve(0);
    const [services, packages, decorators] = await Promise.all([
      safeCount(collections.servicesCollection),
      safeCount(collections.packagesCollection),
      safeCount(collections.decoratorsCollection),
    ]);
    res.send({
      status: "ok",
      uptime: process.uptime(),
      firebaseConfigured: Boolean(verifyIdToken),
      dbHost: env.dbHost || null,
      dbName: env.DB_NAME || "Style-Decor_DB",
      uriSource: env.uriSource || (env.MONGODB_URI ? "MONGODB_URI" : "DB_USER/DB_PASS"),
      catalogCounts: { services, packages, decorators },
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/users", createUsersRouter({ collections, auth }));
  app.use("/decorators", createDecoratorsRouter({ collections, auth }));
  app.use("/", createCatalogRouter({ collections, auth }));
  app.use("/bookings", createBookingsRouter({ collections, auth }));
  app.use("/", payments.router);
  app.use("/", createAnalyticsRouter({ collections, auth }));
  app.use("/", createEngagementRouter({ collections, auth }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
