import { z } from "zod";

export const firebaseIdTokenSchema = z.object({
  idToken: z.string().min(1, "IDトークンが無効です。"),
});

export type FirebaseIdTokenInput = z.infer<typeof firebaseIdTokenSchema>;
