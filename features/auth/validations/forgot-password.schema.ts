import { z } from "zod";

export const forgotPasswordSchema = z.object({
  email: z.email({ error: "メールアドレスの形式が正しくありません。" }),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
