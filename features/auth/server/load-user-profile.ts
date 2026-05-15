import "server-only";

import { z } from "zod";

import { env } from "@/core/config/env";
import { Timestamp } from "firebase-admin/firestore";

import {
  getFirebaseAdminAuth,
  getFirebaseAdminFirestore,
} from "@/core/lib/firebase-admin";

import type { User } from "../types";

const firestoreProfileSchema = z.object({
  fullName: z.string(),
  accessLevel: z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
  ]),
  divisionIds: z.array(z.string()).default([]),
  areaIds: z.array(z.string()).default([]),
  facilityIds: z.array(z.string()).default([]),
  avatarUrl: z.string().nullable().optional(),
  phone: z.string().optional().default(""),
  contactEmail: z.string().nullable().optional(),
  address: z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (typeof v === "string" ? v.trim() : "")),
  jobTitle: z.string().optional().default(""),
});

export async function loadUserProfileForUid(uid: string): Promise<User | null> {
  const db = getFirebaseAdminFirestore();
  const snap = await db
    .collection(env.FIREBASE_USER_PROFILES_COLLECTION)
    .doc(uid)
    .get();

  if (!snap.exists) {
    return null;
  }

  const parsed = firestoreProfileSchema.safeParse(snap.data());
  if (!parsed.success) {
    return null;
  }

  const data = parsed.data;
  const authUser = await getFirebaseAdminAuth().getUser(uid);

  const rawUpdated = snap.data()?.updatedAt;
  const updatedAt =
    rawUpdated instanceof Timestamp ? rawUpdated.toDate().toISOString() : null;

  const contact =
    typeof data.contactEmail === "string" && data.contactEmail.trim().length > 0
      ? data.contactEmail.trim()
      : null;

  return {
    id: uid,
    email: authUser.email ?? "",
    fullName: data.fullName,
    accessLevel: data.accessLevel,
    divisionIds: data.divisionIds,
    areaIds: data.areaIds,
    facilityIds: data.facilityIds,
    avatarUrl: data.avatarUrl ?? authUser.photoURL ?? null,
    phone: data.phone ?? "",
    contactEmail: contact,
    address: data.address ?? "",
    jobTitle: data.jobTitle ?? "",
    updatedAt,
  };
}
