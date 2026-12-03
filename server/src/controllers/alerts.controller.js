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
    // Create the alert
    const alert = await Alert.create({
      userId: req.user.userId,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      accuracy: req.body.accuracy || 0,
      status: "Created",
      notificationStatus: "Pending",
      notificationCount: 0,
    });

    // Get user's contacts for notification
    const contacts = await Contact.find({ userId: req.user.userId });
    const notificationCount = contacts.length;

    // Update notification count
    alert.notificationCount = notificationCount;
    await alert.save();

    // Update status to Processing
    alert.status = "Processing";
    await alert.save();

    // Send emergency notifications
    try {
      const notificationResult = await sendEmergencyNotifications(alert._id, req.user.userId);

      res.status(201).json({
        success: true,
        message: "SOS alert created and notifications sent",
        data: {
          alertId: alert._id,
          notificationStatus: notificationResult.success ? "Sent" : "Processing",
          contactsNotified: notificationResult.notifiedCount,
          contactsTotal: notificationCount,
        },
      });
    } catch (notificationError) {
      console.error("Notification error:", notificationError);

      res.status(201).json({
        success: true,
        message: "SOS alert created (notifications in progress)",
        data: {
          alertId: alert._id,
          notificationStatus: "Processing",
          contactsNotified: 0,
          contactsTotal: notificationCount,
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
      { _id: req.params.id, userId: req.user.userId, status: { $ne: "Resolved" } },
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