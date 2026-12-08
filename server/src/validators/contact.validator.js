import { z } from "zod";

const phone = z.string().trim().transform((v) => v.replace(/[\s\-()]/g, "")).pipe(z.string().regex(/^\+?[1-9]\d{7,14}$/, "Invalid phone number"));
const email = z.string().trim().email().toLowerCase().max(254);

export const createContactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone,
  email: email.nullish().or(z.literal("").transform(() => null)),
  relationship: z.string().trim().max(50).nullish(),
});

export const updateContactSchema = createContactSchema.partial();
