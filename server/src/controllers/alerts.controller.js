import Alert from "../models/Alert.js";
import Contact from "../models/Contact.js";
import { sendEmergencyNotifications, getNotificationsForAlert } from "../services/notification.service.js";

export const getAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({ userId: req.user.userId })
      .sort({ triggeredAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: alerts.length,
      data: alerts,
    });
  } catch (error) {
    next(error);
  }
};

export const getAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    res.status(200).json({
      success: true,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

export const createSOSAlert = async (req, res, next) => {
  try {
    const contactsTotal = await Contact.countDocuments({ userId: req.user.userId });

    const alert = await Alert.create({
      userId: req.user.userId,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      accuracy: req.body.accuracy ?? 0,
      status: "Processing",
      notificationStatus: "Sending",
      notificationCount: contactsTotal,
    });

    try {
      const result = await sendEmergencyNotifications(alert._id, req.user.userId);
      const fresh = await Alert.findById(alert._id);

      res.status(201).json({
        success: true,
        message: contactsTotal === 0
          ? "SOS alert saved, but you have no emergency contacts to notify. Please add contacts."
          : "SOS alert created and notifications sent",
        data: {
          alertId: alert._id,
          notificationStatus: fresh?.notificationStatus || "Sent",
          contactsNotified: result.notifiedCount,
          contactsTotal,
        },
      });
    } catch (notificationError) {
      console.error("Notification error:", notificationError);

      // The alert is saved and location tracking can still continue.
      res.status(201).json({
        success: true,
        message: "SOS alert saved, but sending notifications failed",
        data: {
          alertId: alert._id,
          notificationStatus: "Failed",
          contactsNotified: 0,
          contactsTotal,
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

export const cancelSOSAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId, status: { $nin: ["Resolved", "Cancelled"] } },
      { status: "Cancelled", cancelledAt: new Date() },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found or already resolved",
      });
    }

    res.status(200).json({
      success: true,
      message: "Alert cancelled",
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

export const resolveSOSAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { status: "Resolved", resolvedAt: new Date() },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Alert resolved",
      data: alert,
    });
  } catch (error) {
    next(error);
  }
};

// Get notifications for an alert
export const getAlertNotifications = async (req, res, next) => {
  try {
    const notifications = await getNotificationsForAlert(req.params.alertId, req.user.userId);

    res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};