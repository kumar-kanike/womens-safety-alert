import { z } from "zod";

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().min(1).optional(),
    email: z.string().email().toLowerCase().trim().optional(),
  }).refine(data => Object.keys(data).length > 0, {
    message: "At least one field (name, phone, or email) is required",
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(12, "New password must be at least 12 characters").max(72, "New password must be at most 72 characters"),
  }),
});