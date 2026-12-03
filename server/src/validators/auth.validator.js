import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(12).max(72), // 12+ chars as per frontend
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(12), // Match frontend requirement
});