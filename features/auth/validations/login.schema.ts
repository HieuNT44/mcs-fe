import { z } from "zod";

export const loginSchema = z.object({
  email: z.email({ error: "メールアドレスの形式が正しくありません。" }),
  password: z
    .string({ error: "パスワードを入力してください。" })
    .min(8, { error: "パスワードは8文字以上で入力してください。" }),
  remember: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;
