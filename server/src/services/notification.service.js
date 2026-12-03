import Contact from "../models/Contact.js";
import Alert from "../models/Alert.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

/**
 * Notification Service
 *
 * Handles sending emergency notifications to trusted contacts via SMS and Email.
 * Supports both mock mode (development) and production mode with real providers.
 *
 * Providers:
 * - SMS: Twilio (https://www.twilio.com/)
 * - Email: Resend (https://resend.com/) - modern alternative to SendGrid/Mailgun
 */

const MODE = process.env.NOTIFICATION_MODE || "mock";

/**
 * Build location link for map sharing
 */
const buildLocationLink = (latitude, longitude) => {
  return `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
};

/**
 * Build SMS message content
 */
const buildSMSMessage = (userName, latitude, longitude, alertId) => {
  const locationLink = buildLocationLink(latitude, longitude);
  return `EMERGENCY ALERT from ${userName}\n` +
         `Time: ${new Date().toLocaleString()}\n` +
         `Location: ${locationLink}\n` +
         `Alert ID: ${alertId}\n` +
         `Please check on them immediately.`;
};

/**
 * Build email content
 */
const buildEmailContent = (userName, latitude, longitude, alertId, locationLink) => {
  return {
    subject: `EMERGENCY ALERT - ${userName} needs your help`,
    html: `
      <h2>EMERGENCY ALERT</h2>
      <p><strong>${userName}</strong> has triggered an emergency alert.</p>
      <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
      <p><strong>Location:</strong></p>
      <p><a href="${locationLink}" target="_blank">${locationLink}</a></p>
      <p><strong>Alert ID:</strong> ${alertId}</p>
      <p><strong>Action Required:</strong> Please check on this person immediately and contact emergency services if needed.</p>
    `
  };
};

/**
 * Send SMS via Twilio
 */
const sendSMSViaTwilio = async (to, body) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken || !fromNumber) {
    throw new Error("Twilio credentials not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER in .env");
  }

  const { default: twilio } = await import("twilio");
  const client = twilio(accountSid, authToken);

  const message = await client.messages.create({
    body,
    from: fromNumber,
    to,
  });

  return {
    success: true,
    providerMessageId: message.sid,
  };
};

/**
 * Send Email via Resend
 */
const sendEmailViaResend = async (to, subject, html) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "noreply@safeher.app";

  if (!apiKey) {
    throw new Error("Resend API key not configured. Set RESEND_API_KEY in .env");
  }

  const { default: Resend } = await import("resend");
  const resend = new Resend(apiKey);

  const result = await resend.emails.send({
    from,
    to,
    subject,
    html,
  });

  return {
    success: true,
    providerMessageId: result.data?.id,
  };
};

/**
 * Send notification via mock (simulated) provider
 */
const sendMockNotification = async (channel) => {
  // Simulated delay for realistic testing
  await new Promise(resolve => setTimeout(resolve, 300));

  return {
    success: true,
    providerMessageId: `mock-${channel}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  };
};

/**
 * Route notification to appropriate provider based on mode
 */
const sendChannelNotification = async (channel, recipient, messageData) => {
  if (MODE === "production") {
    try {
      if (channel === "sms" && recipient.phone) {
        return await sendSMSViaTwilio(recipient.phone, messageData.sms);
      }
      if (channel === "email" && recipient.email) {
        return await sendEmailViaResend(recipient.email, messageData.email.subject, messageData.email.html);
      }
      return { success: false, error: "No valid recipient for channel" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Mock mode (development)
  return await sendMockNotification(channel);
};

/**
 * Send notifications to all trusted contacts
 */
export const sendEmergencyNotifications = async (alertId, userId) => {
  try {
    // Get the alert
    const alert = await Alert.findById(alertId);
    if (!alert) {
      throw new Error("Alert not found");
    }

    // Verify ownership
    if (!alert.userId.equals(userId)) {
      throw new Error("Unauthorized");
    }

    // Get user name for personalized messages
    const user = await User.findById(userId).select("name");
    const userName = user?.name || "SafeHer User";

    // Get all trusted contacts
    const contacts = await Contact.find({ userId });

    if (contacts.length === 0) {
      console.log("No contacts to notify");
      return {
        success: true,
        notifiedCount: 0,
        notifications: []
      };
    }

    const notifications = [];
    const locationLink = buildLocationLink(alert.latitude, alert.longitude);

    // Send notifications to each contact
    for (const contact of contacts) {
      // Send SMS if phone is available
      if (contact.phone) {
        const smsMessage = buildSMSMessage(userName, alert.latitude, alert.longitude, alert._id.toString());

        const smsResult = await sendChannelNotification('sms', contact, { sms: smsMessage });

        notifications.push({
          alertId,
          contactId: contact._id,
          channel: "sms",
          status: smsResult.success ? "Sent" : "Failed",
          providerMessageId: smsResult.success ? smsResult.providerMessageId : null,
          sentAt: smsResult.success ? new Date() : null,
          errorMessage: smsResult.error || null,
          recipientInfo: { phone: contact.phone }
        });
      }

      // Send email if email is available
      if (contact.email) {
        const emailContent = buildEmailContent(userName, alert.latitude, alert.longitude, alert._id.toString(), locationLink);

        const emailResult = await sendChannelNotification('email', contact, { email: emailContent });

        notifications.push({
          alertId,
          contactId: contact._id,
          channel: "email",
          status: emailResult.success ? "Sent" : "Failed",
          providerMessageId: emailResult.success ? emailResult.providerMessageId : null,
          sentAt: emailResult.success ? new Date() : null,
          errorMessage: emailResult.error || null,
          recipientInfo: { email: contact.email }
        });
      }
    }

    // Save all notifications to database
    await Notification.insertMany(notifications);

    // Update alert status
    const sentCount = notifications.filter(n => n.status === "Sent").length;
    const failedCount = notifications.filter(n => n.status === "Failed").length;

    alert.status = failedCount === 0 ? "Sent" : "Processing";
    alert.notificationStatus = failedCount === 0 ? "Sent" : (sentCount > 0 ? "Partial" : "Failed");
    alert.notificationCount = notifications.length;
    await alert.save();

    return {
      success: true,
      notifiedCount: sentCount,
      failedCount,
      notifications
    };

  } catch (error) {
    console.error("Failed to send notifications:", error);

    // Update alert status to failed
    const alert = await Alert.findById(alertId);
    if (alert) {
      alert.status = "Failed";
      alert.notificationStatus = "Failed";
      await alert.save();
    }

    throw error;
  }
};

/**
 * Get notification history for an alert
 */
export const getNotificationsForAlert = async (alertId, userId) => {
  // Verify alert ownership
  const alert = await Alert.findOne({ _id: alertId, userId });
  if (!alert) {
    throw new Error("Alert not found or unauthorized");
  }

  const notifications = await Notification.find({ alertId })
    .populate('contactId', 'name phone email')
    .sort({ createdAt: -1 });

  return notifications;
};