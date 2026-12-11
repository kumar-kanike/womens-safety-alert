import { z } from "zod";

const phone = z.string().trim().transform((v) => v.replace(/[\s\-()]/g, "")).pipe(z.string().regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number"));

// The validate middleware parses req.body directly, so these schemas describe the body itself.
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: phone.optional(),
  email: z.string().trim().email().toLowerCase().max(254).optional(),
}).refine((data) => Object.values(data).some((v) => v !== undefined), {
  message: "At least one field (name, phone, or email) is required",
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(12, "New password must be at least 12 characters").max(72, "New password must be at most 72 characters"),
});
