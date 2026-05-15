"use server";

import { FieldValue } from "firebase-admin/firestore";

import { env } from "@/core/config/env";
import { getFirebaseAdminFirestore } from "@/core/lib/firebase-admin";
import { getCurrentUser } from "@/features/auth/server";
import { loadUserProfileForUid } from "@/features/auth/server/load-user-profile";
import type { ActionResult, User } from "@/features/auth/types";

import { profileEditSchema } from "../validations/profile-edit.schema";

export async function updateProfileAction(
  input: unknown,
): Promise<ActionResult<{ user: User }>> {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return {
      ok: false,
      message: "セッションが無効です。再度ログインしてください。",
    };
  }

  const parsed = profileEditSchema.safeParse(input);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    const fieldErrors: Record<string, string[]> = {};
    for (const [key, messages] of Object.entries(flat)) {
      if (messages?.length) {
        fieldErrors[key] = messages;
      }
    }
    return {
      ok: false,
      message: "入力内容を確認してください。",
      fieldErrors: Object.keys(fieldErrors).length ? fieldErrors : undefined,
    };
  }

  const contactTrimmed = parsed.data.contactEmail.trim();
  const addressTrimmed = parsed.data.address.trim();
  const jobTitleTrimmed = parsed.data.jobTitle.trim();

  try {
    const db = getFirebaseAdminFirestore();
    await db.collection(env.FIREBASE_USER_PROFILES_COLLECTION).doc(sessionUser.id).set(
      {
        fullName: parsed.data.fullName.trim(),
        jobTitle: jobTitleTrimmed === "" ? "" : jobTitleTrimmed,
        phone: parsed.data.phone.trim(),
        contactEmail: contactTrimmed === "" ? null : contactTrimmed,
        address: addressTrimmed === "" ? null : addressTrimmed,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    const nextUser = await loadUserProfileForUid(sessionUser.id);
    if (!nextUser) {
      return {
        ok: false,
        message: "プロフィールの保存後にユーザー情報を読み込めませんでした。",
      };
    }

    return { ok: true, data: { user: nextUser } };
  } catch {
    return {
      ok: false,
      message: "保存に失敗しました。時間をおいて再度お試しください。",
    };
  }
}
