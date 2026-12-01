const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const express = require("express");
const Stripe = require("stripe");
const { loadEnv } = require("./src/config/env");
const { createDbClient } = require("./src/config/db");
const { initFirebaseAdmin } = require("./src/config/firebase");
const { createApp } = require("./src/app");

const env = loadEnv(process.env);
const stripeClient = new Stripe(env.STRIPE_SECRET);
const verifyIdToken = initFirebaseAdmin(env.FB_SERVICE_KEY, env.NODE_ENV);
const { connect } = createDbClient(env.mongoUri, env.DB_NAME);

// Serverless & local hybrid entry: initializes app once DB connects
let cachedApp = null;
const rootApp = express();

async function getConfiguredApp() {
  if (!cachedApp) {
    const { db, collections } = await connect();
    console.info(
      `[DB] Connected (${env.uriSource}) -> host=${env.dbHost}, db=${db?.databaseName || env.DB_NAME}`
    );
    cachedApp = createApp({ collections, stripeClient, verifyIdToken, env });
  }
  return cachedApp;
}

rootApp.use(async (req, res, next) => {
  try {
    const app = await getConfiguredApp();
    return app(req, res, next);
  } catch (err) {
    next(err);
  }
});

rootApp.use((err, req, res, _next) => {
  console.error("Bootstrap error:", err);
  res.status(500).send({
    message:
      process.env.NODE_ENV === "production"
        ? "Service initialization failed"
        : err.message,
  });
});

if (require.main === module) {
  getConfiguredApp()
    .then(() => {
      rootApp.listen(env.PORT, () => {
        console.log(`🚀 Style Decor server listening on http://localhost:${env.PORT}`);
      });
    })
    .catch((err) => {
      console.error("❌ Failed to start Style Decor server:", err.message);
      process.exit(1);
    });
}

module.exports = rootApp;
