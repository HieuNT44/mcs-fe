"use server";

import { FieldValue } from "firebase-admin/firestore";

import { env } from "@/core/config/env";
import {
  getFirebaseAdminAuth,
  getFirebaseAdminFirestore,
} from "@/core/lib/firebase-admin";

import type { ActionResult } from "../types";
import {
  firebaseErrorToJaMessage,
  getFirebaseAuthErrorCode,
} from "../lib/firebase-error-map";
import {
  registerSchema,
  type RegisterFormData,
} from "../validations/register.schema";

export type RegisterCreated = { uid: string };

/**
 * Creates a Firebase Auth user and matching Firestore profile with
 * default Homucho (level 3) scope — admins elevate access in Firestore.
 */
export async function registerAction(
  input: RegisterFormData,
): Promise<ActionResult<RegisterCreated>> {
  const parsed = registerSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "入力内容を確認してください。",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const auth = getFirebaseAdminAuth();
    const db = getFirebaseAdminFirestore();

    const userRecord = await auth.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      displayName: parsed.data.fullName,
      emailVerified: false,
      disabled: false,
    });

    await db.collection(env.FIREBASE_USER_PROFILES_COLLECTION).doc(userRecord.uid).set({
      email: parsed.data.email,
      fullName: parsed.data.fullName,
      accessLevel: 3,
      divisionIds: [],
      areaIds: [],
      facilityIds: [],
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { ok: true, data: { uid: userRecord.uid } };
  } catch (error) {
    const code = getFirebaseAuthErrorCode(error);
    return {
      ok: false,
      message: firebaseErrorToJaMessage(code ?? ""),
    };
  }
}
