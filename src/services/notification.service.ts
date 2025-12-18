/**
 * NAVSO Health - Notification Service
 * SMS notifications via Twilio
 */

import { sendSMS as twilioSendSMS } from '@/lib/twilio';

type NotificationType = 'APPOINTMENT_CONFIRMED' | 'APPOINTMENT_REMINDER' | 'PAYMENT_SUCCESS';

interface NotificationData {
    doctorName?: string;
    time?: string;
    id?: string;
    amount?: string;
}

const TEMPLATES: Record<NotificationType, (data: NotificationData) => string> = {
    APPOINTMENT_CONFIRMED: (data) =>
        `✅ NAVSO: Your appointment with ${data.doctorName} on ${data.time} is confirmed! Booking ID: ${data.id?.slice(-8)}. Reply HELP for support.`,

    APPOINTMENT_REMINDER: (data) =>
        `⏰ NAVSO Reminder: Your appointment with ${data.doctorName} is in 1 hour at ${data.time}. Be ready for your video call!`,

    PAYMENT_SUCCESS: (data) =>
        `💳 NAVSO: Payment of ₹${data.amount} received. Your appointment is confirmed. Thank you for choosing Navso Health!`,
};

/**
 * Send SMS notification
 */
export async function sendSMS(
    phone: string,
    type: NotificationType,
    data: NotificationData
): Promise<{ success: boolean; error?: string }> {
    try {
        const message = TEMPLATES[type](data);
        const result = await twilioSendSMS({ to: phone, message });

        if (result.success) {
            console.log(`✅ SMS [${type}] sent to ${phone}`);
        } else {
            console.warn(`⚠️ SMS [${type}] failed:`, result.error);
        }

        return result;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ SMS [${type}] error:`, errorMessage);
        return { success: false, error: errorMessage };
    }
}
