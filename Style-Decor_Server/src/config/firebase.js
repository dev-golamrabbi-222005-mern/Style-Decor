const admin = require("firebase-admin");

function initFirebaseAdmin(base64Key, nodeEnv = "development") {
  const isPlaceholder =
    !base64Key ||
    base64Key === "your_base64_encoded_firebase_admin_service_account_json";

  if (isPlaceholder) {
    if (nodeEnv === "production") {
      throw new Error("FB_SERVICE_KEY is required in production.");
    }
    console.warn(
      "⚠️  FB_SERVICE_KEY is not configured in .env. Protected routes will return 503 until a valid base64 Firebase Admin JSON key is provided."
    );
    return null;
  }

  try {
    if (!admin.apps.length) {
      const decoded = Buffer.from(base64Key, "base64").toString("utf8");
      const serviceAccount = JSON.parse(decoded);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    return async (idToken) => admin.auth().verifyIdToken(idToken);
  } catch (err) {
    throw new Error(`Failed to initialize Firebase Admin SDK: ${err.message}`);
  }
}

module.exports = { initFirebaseAdmin };
