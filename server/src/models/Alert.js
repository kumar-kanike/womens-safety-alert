import mongoose from "mongoose";

const alertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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
      required: true,
    },
    status: {
      type: String,
      enum: ["Created", "Processing", "Sent", "Failed", "Cancelled", "Resolved"],
      default: "Created",
    },
    triggeredAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    notificationStatus: {
      type: String,
      enum: ["Pending", "Sending", "Sent", "Partial", "Failed"],
      default: "Pending",
    },
    notificationCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Index for faster queries
alertSchema.index({ userId: 1, triggeredAt: -1 });
alertSchema.index({ status: 1 });

const Alert = mongoose.model("Alert", alertSchema);

export default Alert;