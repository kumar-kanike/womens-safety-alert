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
const TIME_ZONE = process.env.NOTIFICATION_TIMEZONE || "Asia/Kolkata";

const formatTime = () =>
  new Date().toLocaleString("en-IN", { timeZone: TIME_ZONE, timeZoneName: "short" });

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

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
         `Time: ${formatTime()}\n` +
         `Location: ${locationLink}\n` +
         `Alert ID: ${alertId}\n` +
         `Please check on them immediately.`;
};

/**
 * Build email content
 */
const buildEmailContent = (userName, latitude, longitude, alertId, locationLink) => {
  return {
    subject: `EMERGENCY ALERT - ${String(userName).replace(/[\r\n]+/g, " ")} needs your help`,
    html: `
      <h2>EMERGENCY ALERT</h2>
      <p><strong>${escapeHtml(userName)}</strong> has triggered an emergency alert.</p>
      <p><strong>Time:</strong> ${formatTime()}</p>
      <p><strong>Location:</strong></p>
      <p><a href="${escapeHtml(locationLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(locationLink)}</a></p>
      <p><strong>Alert ID:</strong> ${escapeHtml(alertId)}</p>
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

  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);

  const result = await resend.emails.send({
    from,
    to,
    subject,
    html,
  });

  if (result.error) {
    throw new Error(result.error.message || "Email provider rejected the message");
  }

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
    providerMessageId: `mock-${channel}-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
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
      alert.status = "Failed";
      alert.notificationStatus = "Failed";
      alert.notificationCount = 0;
      await alert.save();
      return {
        success: true,
        notifiedCount: 0,
        notifications: []
      };
    }

    const locationLink = buildLocationLink(alert.latitude, alert.longitude);
    const alertIdStr = alert._id.toString();
    const smsMessage = buildSMSMessage(userName, alert.latitude, alert.longitude, alertIdStr);
    const emailContent = buildEmailContent(userName, alert.latitude, alert.longitude, alertIdStr, locationLink);

    // Send every channel to every contact at the same time; one failure never blocks the rest.
    const jobs = [];
    for (const contact of contacts) {
      if (contact.phone) {
        jobs.push({ contact, channel: "sms", recipientInfo: { phone: contact.phone }, messageData: { sms: smsMessage } });
      }
      if (contact.email) {
        jobs.push({ contact, channel: "email", recipientInfo: { email: contact.email }, messageData: { email: emailContent } });
      }
    }

    const settled = await Promise.allSettled(
      jobs.map((job) => sendChannelNotification(job.channel, job.contact, job.messageData))
    );

    const notifications = jobs.map((job, i) => {
      const outcome = settled[i];
      const result = outcome.status === "fulfilled"
        ? outcome.value
        : { success: false, error: outcome.reason?.message || "Unknown error" };

      return {
        alertId,
        contactId: job.contact._id,
        channel: job.channel,
        status: result.success ? "Sent" : "Failed",
        providerMessageId: result.success ? result.providerMessageId : null,
        sentAt: result.success ? new Date() : null,
        errorMessage: result.error || null,
        recipientInfo: job.recipientInfo,
      };
    });

    // Save all notifications to database
    await Notification.insertMany(notifications);

    // Update alert status
    const sentCount = notifications.filter(n => n.status === "Sent").length;
    const failedCount = notifications.filter(n => n.status === "Failed").length;

    alert.status = sentCount > 0 ? "Sent" : "Failed";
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
    throw Object.assign(new Error("Alert not found"), { statusCode: 404 });
  }

  const notifications = await Notification.find({ alertId })
    .populate('contactId', 'name phone email')
    .sort({ createdAt: -1 });

  return notifications;
};