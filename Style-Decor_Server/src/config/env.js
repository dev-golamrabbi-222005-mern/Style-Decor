const { z } = require("zod");

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3333),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SITE_DOMAIN: z.string().url().default("http://localhost:5173"),
  CORS_ORIGIN: z.string().optional(),
  MONGODB_URI: z.string().optional(),
  DB_USER: z.string().optional(),
  DB_PASS: z.string().optional(),
  DB_NAME: z.string().default("Style-Decor_DB"),
  STRIPE_SECRET: z.string().min(1, "STRIPE_SECRET is required"),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  FB_SERVICE_KEY: z.string().optional(),
  DEMO_EMAILS: z
    .string()
    .default(
      "demoUser.styledecor@gmail.com,demoDecorator.styledecor@gmail.com,demoAdmin.styledecor@gmail.com"
    ),
});

function stripWrappingQuotes(value) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function extractMongoHost(mongoUri) {
  if (!mongoUri || typeof mongoUri !== "string") return null;
  const atIndex = mongoUri.lastIndexOf("@");
  const afterCreds = atIndex !== -1 ? mongoUri.slice(atIndex + 1) : mongoUri.replace(/^mongodb(\+srv)?:\/\//i, "");
  return afterCreds.split(/[/?]/)[0] || null;
}

function loadEnv(rawEnv = process.env) {
  const sanitizedEnv = Object.fromEntries(
    Object.entries(rawEnv).map(([key, value]) => [key, stripWrappingQuotes(value)])
  );
  const parsed = envSchema.safeParse(sanitizedEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  const data = parsed.data;
  if (!data.MONGODB_URI && (!data.DB_USER || !data.DB_PASS)) {
    throw new Error(
      "Database configuration missing: provide either MONGODB_URI or both DB_USER and DB_PASS."
    );
  }

  // Prefer explicit DB_USER/DB_PASS when set so auto-injected integration MONGODB_URI values cannot override primary cluster credentials
  const hasExplicitCreds = Boolean(data.DB_USER && data.DB_PASS);
  const uriSource = hasExplicitCreds ? "DB_USER/DB_PASS" : "MONGODB_URI";
  const mongoUri = hasExplicitCreds
    ? `mongodb+srv://${encodeURIComponent(data.DB_USER)}:${encodeURIComponent(data.DB_PASS)}@cluster0.gh1jtid.mongodb.net/?appName=Cluster0`
    : data.MONGODB_URI;
  const dbHost = extractMongoHost(mongoUri);

  const normalizedSiteDomain = data.SITE_DOMAIN.replace(/\/+$/, "");
  const defaultOrigins = [
    normalizedSiteDomain,
    "https://style-decor-44738.web.app",
    "https://style-decor-44738.firebaseapp.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];
  const extraOrigins = data.CORS_ORIGIN
    ? data.CORS_ORIGIN.split(",")
        .map((o) => o.trim().replace(/\/+$/, ""))
        .filter(Boolean)
    : [];

  return {
    ...data,
    SITE_DOMAIN: normalizedSiteDomain,
    mongoUri,
    uriSource,
    dbHost,
    demoEmails: data.DEMO_EMAILS.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
    corsOrigins: [...new Set([...defaultOrigins, ...extraOrigins])],
  };
}

module.exports = { loadEnv };
