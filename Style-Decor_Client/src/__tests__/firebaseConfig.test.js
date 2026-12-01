import { describe, it, expect, vi } from "vitest";

vi.mock("firebase/app", () => ({
  initializeApp: vi.fn((cfg) => ({ cfg })),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn((app) => ({ app })),
}));

describe("buildFirebaseConfig", () => {
  it("strips accidental wrapping quotes from VITE_FIREBASE_* env values", async () => {
    const { buildFirebaseConfig } = await import("../../Firebase/firebase.config");
    const cfg = buildFirebaseConfig({
      VITE_FIREBASE_API_KEY: '"AIzaSyExampleKey"',
      VITE_FIREBASE_AUTH_DOMAIN: '""style-decor.firebaseapp.com""',
      VITE_FIREBASE_PROJECT_ID: "'style-decor-44738'",
      VITE_FIREBASE_STORAGE_BUCKET: '"style-decor.appspot.com"',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '"341247775160"',
      VITE_FIREBASE_APP_ID: '"1:341247775160:web:abc"',
    });

    expect(cfg).toEqual({
      apiKey: "AIzaSyExampleKey",
      authDomain: "style-decor.firebaseapp.com",
      projectId: "style-decor-44738",
      storageBucket: "style-decor.appspot.com",
      messagingSenderId: "341247775160",
      appId: "1:341247775160:web:abc",
    });
  });
});
