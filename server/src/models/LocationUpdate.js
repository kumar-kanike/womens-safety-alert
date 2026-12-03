import mongoose from "mongoose";

const locationUpdateSchema = new mongoose.Schema(
  {
    alertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Alert",
      required: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    accuracy: {
      type: Number,
      default: 0,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Index for fast retrieval of history for a specific alert
locationUpdateSchema.index({ alertId: 1, recordedAt: 1 });

const LocationUpdate = mongoose.model("LocationUpdate", locationUpdateSchema);

export default LocationUpdate;