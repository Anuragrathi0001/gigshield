// services/notificationService.js — SMS/WhatsApp notification via Twilio

/**
 * Twilio client — initialized lazily to avoid crash if env vars missing in dev.
 */
let client;
const getClient = () => {
  if (!client) {
    const twilio = require('twilio'); // Lazy require — only crash if SMS is actually called
    client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  }
  return client;
};

/**
 * sendSMS — Sends an SMS notification to a worker's phone number.
 * @param {string} to   - Phone number in E.164 format (e.g., +917012345678)
 * @param {string} body - Message content
 * @returns {Object} Twilio message SID
 */
const sendSMS = async (to, body) => {
  try {
    const message = await getClient().messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });
    console.log(`📱 SMS sent to ${to}: ${message.sid}`);
    return message.sid;
  } catch (err) {
    console.error(`❌ SMS failed to ${to}: ${err.message}`);
  }
};

/**
 * notifyPayoutCreated — Notifies worker that a payout has been triggered.
 * @param {string} phone
 * @param {number} amount
 * @param {string} triggerType
 */
const notifyPayoutCreated = (phone, amount, triggerType) =>
  sendSMS(
    phone,
    `GigShield: ✅ Payout of ₹${amount} has been auto-triggered due to ${triggerType.replace(/_/g, ' ')}. It will be processed within 24 hours.`
  );

/**
 * notifyPayoutBlocked — Notifies worker that payout was blocked by fraud engine.
 * @param {string} phone
 */
const notifyPayoutBlocked = (phone) =>
  sendSMS(
    phone,
    `GigShield: ⚠️ Your payout was flagged for security review. Please contact support at support@gigshield.in`
  );

module.exports = { sendSMS, notifyPayoutCreated, notifyPayoutBlocked };
