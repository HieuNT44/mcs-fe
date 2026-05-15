"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

import { firebasePublicConfig } from "../config/firebase-public";

function assertFirebasePublicConfig(): void {
  const { apiKey, authDomain, projectId, appId } = firebasePublicConfig;
  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error(
      "Firebase client env is incomplete. Set NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, and NEXT_PUBLIC_FIREBASE_APP_ID.",
    );
  }
}

export function getFirebaseAppInstance() {
  assertFirebasePublicConfig();
  if (getApps().length === 0) {
    return initializeApp(firebasePublicConfig);
  }
  return getApp();
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseAppInstance());
}
