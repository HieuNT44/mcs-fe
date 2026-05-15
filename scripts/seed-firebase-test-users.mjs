/**
 * Seeds Firebase Auth users + Firestore userProfiles for local / QA.
 *
 * Planned accounts (see SEED_USERS below). Change emails/passwords there if needed.
 *
 * Load env with ONE of:
 *   node --env-file=.env.local scripts/seed-firebase-test-users.mjs
 *   node --env-file=.env scripts/seed-firebase-test-users.mjs
 *
 * If Firestore stays empty after seed: check terminal for `Admin SDK target project_id`
 * and match it to Firebase Console → Project settings → Project ID.
 * Requires FIREBASE_SERVICE_ACCOUNT_JSON in the env file (single-line JSON).
 * Optional: FIREBASE_USER_PROFILES_COLLECTION (default userProfiles).
 */

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

const COLLECTION =
  process.env.FIREBASE_USER_PROFILES_COLLECTION ?? "userProfiles";

/**
 * Default password — must match `features/auth/demo-accounts.ts` DEMO_AUTH_PASSWORD
 * (shown on /login for customer demos).
 */
const SEED_PASSWORD = "McsDemo2026!";

/**
 * Three demo accounts aligned with `seed/account-sheets` naming + login page note.
 */
const SEED_USERS = [
  {
    email: "division@example.com",
    fullName: "MCS Demo — 全社（Division）",
    accessLevel: 0,
    divisionIds: [],
    areaIds: [],
    facilityIds: [],
  },
  {
    email: "area-tokyo-kanagawa-1@example.com",
    fullName: "MCS Demo — 東京・神奈川第1（Area）",
    accessLevel: 2,
    divisionIds: ["division-tokyo-kanagawa"],
    areaIds: ["area-tokyo-kanagawa-1"],
    facilityIds: [],
  },
  {
    email: "homucho-gh254@example.com",
    fullName: "MCS Demo — GH254 江戸川鹿骨（Homucho）",
    accessLevel: 3,
    divisionIds: [],
    areaIds: [],
    facilityIds: ["facility-gh254"],
  },
];

function initAdmin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw?.trim()) {
    console.error(
      "Missing FIREBASE_SERVICE_ACCOUNT_JSON. Load it via --env-file=.env.local",
    );
    process.exit(1);
  }
  const serviceAccount = JSON.parse(raw);
  if (typeof serviceAccount.project_id !== "string" || !serviceAccount.project_id) {
    console.error("FIREBASE_SERVICE_ACCOUNT_JSON must include a string project_id field.");
    process.exit(1);
  }
  console.log(`Admin SDK target project_id: ${serviceAccount.project_id}`);
  if (getApps().length === 0) {
    initializeApp({ credential: cert(serviceAccount) });
  }
}

async function ensureUserAndProfile(auth, db, row) {
  let uid;
  try {
    const existing = await auth.getUserByEmail(row.email);
    uid = existing.uid;
    console.log(`Exists (Auth): ${row.email} → ${uid}`);
  } catch (e) {
    if (e?.code !== "auth/user-not-found") {
      throw e;
    }
    const created = await auth.createUser({
      email: row.email,
      password: SEED_PASSWORD,
      displayName: row.fullName,
      emailVerified: false,
      disabled: false,
    });
    uid = created.uid;
    console.log(`Created (Auth): ${row.email} → ${uid}`);
  }

  await db
    .collection(COLLECTION)
    .doc(uid)
    .set(
      {
        email: row.email,
        fullName: row.fullName,
        accessLevel: row.accessLevel,
        divisionIds: row.divisionIds,
        areaIds: row.areaIds,
        facilityIds: row.facilityIds,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

  console.log(`Upserted (Firestore): ${COLLECTION}/${uid}`);
  console.log(
    `  → Console: Firestore → collection "${COLLECTION}" → document "${uid}"`,
  );
}

async function main() {
  initAdmin();
  const auth = getAuth();
  const db = getFirestore();

  console.log(`Collection: ${COLLECTION}`);
  console.log(`Default password for new Auth users: ${SEED_PASSWORD}\n`);

  for (const row of SEED_USERS) {
    await ensureUserAndProfile(auth, db, row);
  }

  console.log("\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
