import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: "現在のパスワードを入力してください。" })
      .min(1, { error: "現在のパスワードを入力してください。" }),
    newPassword: z
      .string({ error: "新しいパスワードを入力してください。" })
      .min(8, { error: "パスワードは8文字以上で入力してください。" })
      .regex(/[a-zA-Z]/, {
        error: "パスワードには英字を1文字以上含めてください。",
      })
      .regex(/[0-9]/, {
        error: "パスワードには数字を1文字以上含めてください。",
      }),
    confirmPassword: z.string({ error: "確認用パスワードを入力してください。" }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    error: "パスワードが一致しません。",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    error: "現在のパスワードと異なる値を入力してください。",
  });

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;
