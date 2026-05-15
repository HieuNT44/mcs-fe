import { z } from "zod";

export const profileEditSchema = z
  .object({
    fullName: z
      .string({ error: "氏名を入力してください。" })
      .trim()
      .min(2, { error: "氏名は2文字以上で入力してください。" })
      .max(100, { error: "氏名は100文字以内で入力してください。" }),
    jobTitle: z
      .string()
      .trim()
      .max(100, { error: "役職は100文字以内で入力してください。" }),
    phone: z
      .string()
      .trim()
      .refine(
        (s) => s === "" || /^\+?[0-9][\d\s\-().]{7,24}$/.test(s),
        { error: "電話番号の形式を確認してください。" },
      ),
    contactEmail: z.string().trim(),
    address: z
      .string()
      .trim()
      .max(500, { error: "住所は500文字以内で入力してください。" }),
  })
  .refine(
    (data) =>
      data.contactEmail === "" ||
      z.email({ error: "連絡先メールアドレスの形式が正しくありません。" }).safeParse(data.contactEmail).success,
    { path: ["contactEmail"], error: "連絡先メールアドレスの形式が正しくありません。" },
  );

export type ProfileEditFormData = z.infer<typeof profileEditSchema>;
