import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    alertId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Alert",
      required: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      required: true,
    },
    channel: {
      type: String,
      enum: ["sms", "email"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Sending", "Sent", "Failed"],
      default: "Pending",
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    recipientInfo: {
      phone: { type: String },
      email: { type: String },
    },
  },
  { timestamps: true }
);

// Index for faster queries
notificationSchema.index({ alertId: 1 });
notificationSchema.index({ contactId: 1 });
notificationSchema.index({ status: 1 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;