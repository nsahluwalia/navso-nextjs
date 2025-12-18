/**
 * ═══════════════════════════════════════════════════════════════
 * NAVSO HEALTH - TWILIO NOTIFICATION SERVICE (NEXT.JS 15)
 * Notification Engine: SMS + WhatsApp (Practo Parity)
 * ═══════════════════════════════════════════════════════════════
 */

import Twilio from 'twilio';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface SendSMSOptions {
    to: string;
    message: string;
}

export interface SendWhatsAppOptions {
    to: string;
    message: string;
}

export interface NotificationResult {
    success: boolean;
    sid?: string;
    error?: string;
}

export interface AppointmentDetails {
    patientName: string;
    doctorName: string;
    date: string;
    time: string;
    bookingId: string;
}

// ═══════════════════════════════════════════════════════════════
// MESSAGE TEMPLATES (INDIA HEALTHCARE STANDARD)
// ═══════════════════════════════════════════════════════════════

const TEMPLATES = {
    APPOINTMENT_CONFIRMED: (details: AppointmentDetails) =>
        `✅ Appointment Confirmed!\n\nHi ${details.patientName},\n\nYour appointment with ${details.doctorName} is confirmed.\n\n📅 Date: ${details.date}\n⏰ Time: ${details.time}\n🔖 Booking ID: ${details.bookingId}\n\n📍 Please arrive 10 mins early.\n\n- Navso Health`,

    APPOINTMENT_REMINDER: (details: Omit<AppointmentDetails, 'bookingId'>) =>
        `⏰ Reminder: Appointment Today!\n\nHi ${details.patientName},\n\nYour appointment with ${details.doctorName} is at ${details.time} today.\n\n- Navso Health`,

    APPOINTMENT_CANCELLED: (patientName: string, doctorName: string) =>
        `❌ Appointment Cancelled\n\nHi ${patientName},\n\nYour appointment with ${doctorName} has been cancelled.\n\nRefund (if applicable) will be processed within 3-5 days.\n\n- Navso Health`,

    PRESCRIPTION_READY: (patientName: string, doctorName: string) =>
        `💊 Prescription Ready!\n\nHi ${patientName},\n\nYour prescription from ${doctorName} is ready. View it in your Navso Health app.\n\n- Navso Health`,

    LAB_REPORT_READY: (patientName: string, testName: string) =>
        `🧪 Lab Report Ready!\n\nHi ${patientName},\n\nYour ${testName} report is ready. View it in your Navso Health app.\n\n- Navso Health`,

    OTP_VERIFICATION: (otp: string) =>
        `Your Navso Health OTP is: ${otp}\n\nDo not share this with anyone. Valid for 10 minutes.\n\n- Navso Health`,

    PAYMENT_SUCCESS: (amount: string, service: string) =>
        `✅ Payment Successful!\n\nYou have paid ₹${amount} for ${service}.\n\nThank you for using Navso Health!`,
} as const;

// ═══════════════════════════════════════════════════════════════
// TWILIO CLIENT
// ═══════════════════════════════════════════════════════════════

const getTwilioClient = (): Twilio.Twilio | null => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !authToken) {
        console.warn('[Twilio] Missing credentials - notifications disabled');
        return null;
    }

    return Twilio(accountSid, authToken);
};

// Singleton instance
let twilioInstance: Twilio.Twilio | null = null;

const getTwilio = (): Twilio.Twilio | null => {
    if (!twilioInstance) {
        twilioInstance = getTwilioClient();
    }
    return twilioInstance;
};

// ═══════════════════════════════════════════════════════════════
// CORE NOTIFICATION OPERATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Format Indian phone number
 */
function formatPhoneNumber(phone: string): string {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, '');

    // Add +91 if not present
    if (digits.startsWith('91') && digits.length === 12) {
        return `+${digits}`;
    }
    if (digits.length === 10) {
        return `+91${digits}`;
    }
    return phone.startsWith('+') ? phone : `+${phone}`;
}

/**
 * Send SMS
 */
export async function sendSMS(options: SendSMSOptions): Promise<NotificationResult> {
    const client = getTwilio();
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!client || !fromNumber) {
        console.warn('[Twilio] SMS not sent - client not configured');
        // Log for development
        console.log('[Twilio Mock] SMS to:', options.to, 'Message:', options.message.substring(0, 50));
        return { success: false, error: 'Twilio not configured' };
    }

    try {
        const result = await client.messages.create({
            body: options.message,
            from: fromNumber,
            to: formatPhoneNumber(options.to),
        });

        console.log(`[Twilio] SMS sent: ${result.sid}`);
        return { success: true, sid: result.sid };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Twilio] SMS error:', message);
        return { success: false, error: message };
    }
}

/**
 * Send WhatsApp Message
 */
export async function sendWhatsApp(options: SendWhatsAppOptions): Promise<NotificationResult> {
    const client = getTwilio();
    const whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886'; // Sandbox default

    if (!client) {
        console.warn('[Twilio] WhatsApp not sent - client not configured');
        console.log('[Twilio Mock] WhatsApp to:', options.to, 'Message:', options.message.substring(0, 50));
        return { success: false, error: 'Twilio not configured' };
    }

    try {
        const result = await client.messages.create({
            body: options.message,
            from: whatsappNumber,
            to: `whatsapp:${formatPhoneNumber(options.to)}`,
        });

        console.log(`[Twilio] WhatsApp sent: ${result.sid}`);
        return { success: true, sid: result.sid };
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('[Twilio] WhatsApp error:', message);
        return { success: false, error: message };
    }
}

// ═══════════════════════════════════════════════════════════════
// APPOINTMENT NOTIFICATIONS (PRACTO PARITY)
// ═══════════════════════════════════════════════════════════════

/**
 * Send appointment confirmation (SMS + WhatsApp)
 */
export async function sendAppointmentConfirmation(
    phone: string,
    details: AppointmentDetails
): Promise<{ sms: NotificationResult; whatsapp: NotificationResult }> {
    const message = TEMPLATES.APPOINTMENT_CONFIRMED(details);

    const [sms, whatsapp] = await Promise.all([
        sendSMS({ to: phone, message }),
        sendWhatsApp({ to: phone, message }),
    ]);

    return { sms, whatsapp };
}

/**
 * Send appointment reminder
 */
export async function sendAppointmentReminder(
    phone: string,
    details: Omit<AppointmentDetails, 'bookingId'>
): Promise<NotificationResult> {
    const message = TEMPLATES.APPOINTMENT_REMINDER(details);
    return sendSMS({ to: phone, message });
}

/**
 * Send appointment cancellation
 */
export async function sendAppointmentCancellation(
    phone: string,
    patientName: string,
    doctorName: string
): Promise<NotificationResult> {
    const message = TEMPLATES.APPOINTMENT_CANCELLED(patientName, doctorName);
    return sendSMS({ to: phone, message });
}

/**
 * Send OTP
 */
export async function sendOTP(phone: string, otp: string): Promise<NotificationResult> {
    const message = TEMPLATES.OTP_VERIFICATION(otp);
    return sendSMS({ to: phone, message });
}

/**
 * Send prescription notification
 */
export async function sendPrescriptionReady(
    phone: string,
    patientName: string,
    doctorName: string
): Promise<NotificationResult> {
    const message = TEMPLATES.PRESCRIPTION_READY(patientName, doctorName);
    return sendSMS({ to: phone, message });
}

/**
 * Send lab report notification
 */
export async function sendLabReportReady(
    phone: string,
    patientName: string,
    testName: string
): Promise<NotificationResult> {
    const message = TEMPLATES.LAB_REPORT_READY(patientName, testName);
    return sendSMS({ to: phone, message });
}

/**
 * Send payment confirmation
 */
export async function sendPaymentConfirmation(
    phone: string,
    amount: string,
    service: string
): Promise<NotificationResult> {
    const message = TEMPLATES.PAYMENT_SUCCESS(amount, service);
    return sendSMS({ to: phone, message });
}

// ═══════════════════════════════════════════════════════════════
// HEALTH CHECK
// ═══════════════════════════════════════════════════════════════

export async function twilioHealthCheck(): Promise<boolean> {
    const client = getTwilio();
    if (!client) return false;

    try {
        const accountSid = process.env.TWILIO_ACCOUNT_SID!;
        const account = await client.api.accounts(accountSid).fetch();
        return account.status === 'active';
    } catch {
        return false;
    }
}

// Export templates for custom use
export { TEMPLATES };
