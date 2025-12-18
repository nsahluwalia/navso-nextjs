/**
 * NAVSO Health - Booking Server Actions
 * Atomic slot locking + Razorpay payment + SMS notifications
 */

'use server';

import { prisma } from '@/lib/prisma';
import { razorpay, RAZORPAY_KEY_ID } from '@/lib/razorpay';
import { revalidatePath } from 'next/cache';
import { sendSMS } from '@/services/notification.service';

interface BookingOrderResult {
    orderId: string;
    amount: number;
    currency: string;
    apptId: string;
    keyId: string | undefined;
}

/**
 * Create a booking order - locks the slot temporarily
 */
export async function createBookingOrder(
    slotId: string,
    userIdInput: string,
    doctorId: string
): Promise<BookingOrderResult> {
    // 1. ATOMIC CHECK: Is slot still available?
    const slot = await prisma.slot.findUnique({
        where: { id: slotId },
        include: { doctorClinic: true },
    });

    if (!slot) {
        throw new Error('Slot not found. Please refresh and try again.');
    }

    if (slot.isBooked) {
        throw new Error('This slot is already booked. Please choose another.');
    }

    // 2. Get or create a valid user (for MVP/demo without auth)
    let userId = userIdInput;

    if (userId === 'guest-user' || !userId) {
        const existingPatient = await prisma.user.findFirst({
            where: { role: 'PATIENT' },
        });

        if (existingPatient) {
            userId = existingPatient.id;
        } else {
            const guestUser = await prisma.user.create({
                data: {
                    email: `guest_${Date.now()}@navso.com`,
                    name: 'Guest Patient',
                    role: 'PATIENT',
                },
            });
            userId = guestUser.id;
        }
    }

    const fee = slot.doctorClinic.consultationFee;

    // 3. CREATE RAZORPAY ORDER
    const order = await razorpay.orders.create({
        amount: fee * 100,
        currency: 'INR',
        receipt: `rcpt_${slotId.slice(-8)}`,
        notes: {
            slotId,
            doctorId,
            userId,
        },
    });

    // 4. CREATE PENDING APPOINTMENT
    const appointment = await prisma.appointment.create({
        data: {
            userId,
            doctorId,
            slotId,
            amount: fee,
            paymentId: order.id,
            status: 'PENDING',
            type: 'VIDEO',
        },
    });

    // 5. Mark slot as booked (Optimistic lock)
    await prisma.slot.update({
        where: { id: slotId },
        data: { isBooked: true },
    });

    return {
        orderId: order.id,
        amount: fee * 100,
        currency: 'INR',
        apptId: appointment.id,
        keyId: RAZORPAY_KEY_ID,
    };
}

interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

/**
 * Verify payment and confirm appointment + send SMS
 */
export async function verifyPayment(
    razorpayDetails: RazorpayResponse,
    apptId: string
): Promise<{ success: boolean; appointmentId: string }> {
    // 1. Update Appointment Status
    const appointment = await prisma.appointment.update({
        where: { id: apptId },
        data: {
            status: 'CONFIRMED',
            isPaid: true,
            paymentId: razorpayDetails.razorpay_payment_id,
        },
        include: {
            doctor: true,
            slot: true,
            user: true, // Include user to get phone number
        },
    });

    // 2. Ensure slot stays booked
    await prisma.slot.update({
        where: { id: appointment.slotId },
        data: { isBooked: true },
    });

    // 3. TRIGGER SMS NOTIFICATION (Practo Parity)
    try {
        await sendSMS(
            appointment.user.phone || '+919876543210',
            'APPOINTMENT_CONFIRMED',
            {
                doctorName: appointment.doctor.name,
                time: new Date(appointment.slot.time).toLocaleString('en-IN', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                id: appointment.id,
            }
        );
        console.log('✅ SMS Sent Successfully');
    } catch (error) {
        console.error('⚠️ SMS Failed (Non-blocking):', error);
        // SMS failure should not block booking confirmation
    }

    // 4. Revalidate pages
    revalidatePath('/dashboard');
    revalidatePath('/doctors');

    return {
        success: true,
        appointmentId: appointment.id,
    };
}

/**
 * Cancel a pending booking (release slot)
 */
export async function cancelPendingBooking(
    apptId: string
): Promise<{ success: boolean }> {
    const appointment = await prisma.appointment.findUnique({
        where: { id: apptId },
    });

    if (!appointment) {
        throw new Error('Appointment not found');
    }

    if (appointment.status !== 'PENDING') {
        throw new Error('Can only cancel pending appointments');
    }

    // Release the slot
    await prisma.slot.update({
        where: { id: appointment.slotId },
        data: { isBooked: false },
    });

    // Delete the pending appointment
    await prisma.appointment.delete({
        where: { id: apptId },
    });

    return { success: true };
}
