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

  app.use(helmet());

  const allowedOrigins = env.corsOrigins || [
    env.SITE_DOMAIN || "http://localhost:5173",
    "http://localhost:5173",
  ];
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV === "test") {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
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

  app.get("/health", (req, res) => {
    res.send({
      status: "ok",
      uptime: process.uptime(),
      firebaseConfigured: Boolean(verifyIdToken),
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
