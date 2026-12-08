import express from "express";
import rateLimit from "express-rate-limit";

import {
  getAlerts,
  getAlert,
  createSOSAlert,
  cancelSOSAlert,
  resolveSOSAlert,
  getAlertNotifications,
} from "../controllers/alerts.controller.js";
import {
  addLocationUpdate,
  getLocationHistory,
} from "../controllers/location.controller.js";
import protect from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { locationSchema } from "../validators/alert.validator.js";

const router = express.Router();

// Rate limiting for alerts
// Keyed per user (not IP) and generous: a person in danger must never be locked out.
const alertLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => String(req.user?.userId || "anonymous"),
  validate: { keyGeneratorIpFallback: false },
  message: {
    success: false,
    message: "Too many alert attempts. Please try again shortly.",
  },
});

router.use(protect);

router.route("/")
  .get(getAlerts)
  .post(alertLimiter, validate(locationSchema), createSOSAlert);

router.route("/:id")
  .get(getAlert);

router.route("/:id/cancel").patch(cancelSOSAlert);
router.route("/:id/resolve").patch(resolveSOSAlert);

// Notifications for an alert
router.route("/:id/notifications").get(getAlertNotifications);

// Location history for an alert
router.route("/:id/location")
  .post(validate(locationSchema), addLocationUpdate)
  .get(getLocationHistory);

export default router;