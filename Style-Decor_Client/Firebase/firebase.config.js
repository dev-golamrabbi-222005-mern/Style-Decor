import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

function cleanEnvValue(value) {
  if (typeof value !== "string") return value;
  return value.trim().replace(/^["']+|["']+$/g, "").trim();
}

export function buildFirebaseConfig(env = import.meta.env) {
  return {
    apiKey: cleanEnvValue(env.VITE_FIREBASE_API_KEY),
    authDomain: cleanEnvValue(env.VITE_FIREBASE_AUTH_DOMAIN),
    projectId: cleanEnvValue(env.VITE_FIREBASE_PROJECT_ID),
    storageBucket: cleanEnvValue(env.VITE_FIREBASE_STORAGE_BUCKET),
    messagingSenderId: cleanEnvValue(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
    appId: cleanEnvValue(env.VITE_FIREBASE_APP_ID),
  };
}

const firebaseConfig = buildFirebaseConfig(import.meta.env);

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
