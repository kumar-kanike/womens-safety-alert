import express from "express";
import rateLimit from "express-rate-limit";

import {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
} from "../controllers/user.controller.js";
import {
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/user.validator.js";
import protect from "../middleware/auth.middleware.js";

const router = express.Router();

// Rate limiting for user operations
const userLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 20,
  message: {
    success: false,
    message: "Too many requests. Try again later.",
  },
});

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      errors: result.error.issues,
    });
  }

  req.body = result.data;
  next();
};

router.use(protect);

router.route("/profile")
  .get(getProfile)
  .patch(userLimiter, validate(updateProfileSchema), updateProfile);

router.route("/change-password")
  .patch(userLimiter, validate(changePasswordSchema), changePassword);

router.route("/account")
  .delete(userLimiter, deleteAccount);

export default router;