import express from "express";
import rateLimit from "express-rate-limit";

import {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
} from "../controllers/contacts.controller.js";
import protect from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createContactSchema, updateContactSchema } from "../validators/contact.validator.js";

const router = express.Router();

// Rate limiting for contacts
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 20,
  message: {
    success: false,
    message: "Too many contact operations. Try again later.",
  },
});

router.use(protect);

router.route("/")
  .get(getContacts)
  .post(contactLimiter, validate(createContactSchema), createContact);

router.route("/:id")
  .get(getContact)
  .patch(contactLimiter, validate(updateContactSchema), updateContact)
  .delete(contactLimiter, deleteContact);

export default router;