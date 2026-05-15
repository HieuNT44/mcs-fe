"use client";

import { signInWithEmailAndPassword, signOut as firebaseSignOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { getFirebaseAuth } from "@/core/lib/firebase-client";
import {
  loginAction,
  logoutAction,
  registerAction,
} from "../actions";
import {
  firebaseErrorToJaMessage,
  getFirebaseAuthErrorCode,
} from "../lib/firebase-error-map";
import { useAuthStore } from "../stores/auth-store";
import type { LoginFormData } from "../validations/login.schema";
import type { RegisterFormData } from "../validations/register.schema";

type UseAuthOptions = {
  redirectTo?: string;
};

/**
 * Client convenience hook that wires Firebase client sign-in, session
 * cookies (Server Actions), and the local Zustand cache.
 */
export function useAuth({ redirectTo = "/dashboard" }: UseAuthOptions = {}) {
  const router = useRouter();
  const setUser = useAuthStore((state) => state.setUser);
  const clear = useAuthStore((state) => state.clear);
  const [isPending, startTransition] = useTransition();

  const login = async (input: LoginFormData) => {
    try {
      const auth = getFirebaseAuth();
      const credential = await signInWithEmailAndPassword(
        auth,
        input.email,
        input.password,
      );
      const idToken = await credential.user.getIdToken();
      const result = await loginAction({ idToken });
      if (result.ok) {
        setUser(result.data.user);
        startTransition(() => {
          router.replace(redirectTo);
          router.refresh();
        });
      }
      return result;
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      return {
        ok: false as const,
        message: firebaseErrorToJaMessage(code ?? ""),
      };
    }
  };

  const register = async (input: RegisterFormData) => {
    const created = await registerAction(input);
    if (!created.ok) {
      return created;
    }

    try {
      const auth = getFirebaseAuth();
      const credential = await signInWithEmailAndPassword(
        auth,
        input.email,
        input.password,
      );
      const idToken = await credential.user.getIdToken();
      const result = await loginAction({ idToken });
      if (result.ok) {
        setUser(result.data.user);
        startTransition(() => {
          router.replace(redirectTo);
          router.refresh();
        });
      }
      return result;
    } catch (error) {
      const code = getFirebaseAuthErrorCode(error);
      return {
        ok: false as const,
        message: firebaseErrorToJaMessage(code ?? ""),
      };
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(getFirebaseAuth());
    } catch {
      // Client may already be signed out; continue to clear server cookie.
    }
    await logoutAction();
    clear();
    startTransition(() => {
      router.replace("/login");
      router.refresh();
    });
  };

  return { login, register, logout, isPending };
}
