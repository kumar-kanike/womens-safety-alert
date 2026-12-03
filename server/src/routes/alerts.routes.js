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

const router = express.Router();

// Rate limiting for alerts
const alertLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 3,
  message: {
    success: false,
    message: "Too many alert attempts. Try again later.",
  },
});

router.use(protect);

router.route("/")
  .get(getAlerts)
  .post(alertLimiter, createSOSAlert);

router.route("/:id")
  .get(getAlert);

router.route("/:id/cancel").patch(cancelSOSAlert);
router.route("/:id/resolve").patch(resolveSOSAlert);

// Notifications for an alert
router.route("/:id/notifications").get(getAlertNotifications);

// Location history for an alert
router.route("/:id/location")
  .post(addLocationUpdate)
  .get(getLocationHistory);

export default router;