import LocationUpdate from "../models/LocationUpdate.js";
import Alert from "../models/Alert.js";

/**
 * Add a new location update for an active alert
 */
export const addLocationUpdate = async (req, res, next) => {
  try {
    const { id: alertId } = req.params;
    const { latitude, longitude, accuracy } = req.body;

    // Verify alert exists and is owned by the user and is still active
    // Allow "Created" (initial), "Processing" (notifications sending), "Sent" (completed), "Failed" (notifications failed but alert active)
    const alert = await Alert.findOne({
      _id: alertId,
      userId: req.user.userId,
      status: { $in: ["Created", "Processing", "Sent", "Failed"] },
    });

    if (!alert) {
      // Debug: check what the alert status actually is
      const debugAlert = await Alert.findOne({ _id: alertId, userId: req.user.userId });
      console.log(`Location update failed for alert ${alertId}. Alert exists: ${!!debugAlert}, Status: ${debugAlert?.status}`);

      return res.status(404).json({
        success: false,
        message: "Active alert not found",
      });
    }

    const update = await LocationUpdate.create({
      alertId,
      latitude,
      longitude,
      accuracy,
    });

    res.status(201).json({
      success: true,
      data: update,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get location history for an alert
 */
export const getLocationHistory = async (req, res, next) => {
  try {
    const { id: alertId } = req.params;

    // Verify alert exists and is owned by the user
    const alert = await Alert.findOne({
      _id: alertId,
      userId: req.user.userId,
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    const history = await LocationUpdate.find({ alertId })
      .sort({ recordedAt: 1 });

    res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};