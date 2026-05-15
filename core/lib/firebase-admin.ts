import "server-only";

import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

let app: App | undefined;

function getServiceAccountJson(): Record<string, unknown> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw?.trim()) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_JSON is not set. Add your Firebase service account JSON as a single-line string.",
    );
  }
  return JSON.parse(raw) as Record<string, unknown>;
}

function initAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0] as App;
  }
  const serviceAccount = getServiceAccountJson() as ServiceAccount;
  app = initializeApp({
    credential: cert(serviceAccount),
  });
  return app;
}

export function getFirebaseAdminAuth() {
  initAdminApp();
  return getAuth();
}

export function getFirebaseAdminFirestore() {
  initAdminApp();
  return getFirestore();
}
