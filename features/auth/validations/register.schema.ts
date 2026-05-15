import { z } from "zod";

export const registerSchema = z
  .object({
    fullName: z
      .string({ error: "氏名を入力してください。" })
      .trim()
      .min(2, { error: "氏名は2文字以上で入力してください。" })
      .max(100, { error: "氏名は100文字以内で入力してください。" }),
    email: z.email({ error: "メールアドレスの形式が正しくありません。" }),
    password: z
      .string({ error: "パスワードを入力してください。" })
      .min(8, { error: "パスワードは8文字以上で入力してください。" })
      .regex(/[a-zA-Z]/, {
        error: "パスワードには英字を1文字以上含めてください。",
      })
      .regex(/[0-9]/, {
        error: "パスワードには数字を1文字以上含めてください。",
      }),
    confirmPassword: z.string({ error: "確認用パスワードを入力してください。" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "パスワードが一致しません。",
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
