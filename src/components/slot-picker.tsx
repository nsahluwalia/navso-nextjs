/**
 * NAVSO Health - Slot Picker Component
 * Client component with Razorpay payment integration
 */

'use client';

import { useState } from 'react';
import { createBookingOrder, verifyPayment, cancelPendingBooking } from '@/actions/booking';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { Clock, Loader2, CheckCircle } from 'lucide-react';
import { toast, Toaster } from 'sonner';

interface Slot {
    id: string;
    time: Date | string;
    isBooked: boolean;
}

interface SlotPickerProps {
    slots: Slot[];
    doctorId: string;
    doctorName: string;
    consultationFee: number;
    userId?: string;
}

declare global {
    interface Window {
        Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
    }
}

interface RazorpayOptions {
    key: string | undefined;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    handler: (response: RazorpayResponse) => void;
    prefill: {
        name: string;
        email: string;
        contact: string;
    };
    theme: {
        color: string;
    };
    modal?: {
        ondismiss?: () => void;
    };
}

interface RazorpayInstance {
    open: () => void;
}

interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

export function SlotPicker({
    slots,
    doctorId,
    doctorName,
    consultationFee,
    userId = 'guest-user', // Default for demo
}: SlotPickerProps) {
    const [loading, setLoading] = useState<string | null>(null);
    const [booked, setBooked] = useState(false);
    const router = useRouter();

    const handleBook = async (slotId: string) => {
        setLoading(slotId);
        let apptId: string | null = null;

        try {
            // 1. Create Order on Server
            const data = await createBookingOrder(slotId, userId, doctorId);
            apptId = data.apptId;

            // 2. Open Razorpay Modal
            const options: RazorpayOptions = {
                key: data.keyId,
                amount: data.amount,
                currency: data.currency,
                name: 'Navso Health',
                description: `Consultation with ${doctorName}`,
                order_id: data.orderId,
                handler: async function (response: RazorpayResponse) {
                    try {
                        // 3. Verify Payment on Server
                        await verifyPayment(response, data.apptId);
                        setBooked(true);
                        toast.success('🎉 Booking Confirmed!', {
                            description: 'Check your dashboard for appointment details.',
                        });
                        setTimeout(() => {
                            router.push('/dashboard');
                        }, 1500);
                    } catch (err) {
                        toast.error('Payment verification failed');
                        console.error(err);
                    }
                },
                prefill: {
                    name: 'Patient',
                    email: 'patient@navso.com',
                    contact: '9876543210',
                },
                theme: {
                    color: '#2563EB',
                },
                modal: {
                    ondismiss: async () => {
                        // Cancel pending booking if user closes modal
                        if (apptId) {
                            try {
                                await cancelPendingBooking(apptId);
                                toast.info('Booking cancelled');
                            } catch {
                                // Ignore errors on cancel
                            }
                        }
                        setLoading(null);
                    },
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch (error) {
            toast.error('Booking failed', {
                description: error instanceof Error ? error.message : 'Please try again',
            });
            setLoading(null);
        }
    };

    // Group slots by date
    const slotsByDate: Record<string, Slot[]> = {};
    slots.forEach((slot) => {
        const dateKey = new Date(slot.time).toLocaleDateString('en-IN', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
        });
        if (!slotsByDate[dateKey]) {
            slotsByDate[dateKey] = [];
        }
        slotsByDate[dateKey].push(slot);
    });

    if (booked) {
        return (
            <div className="text-center py-12">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-green-600 mb-2">Booking Confirmed!</h3>
                <p className="text-gray-500">Redirecting to dashboard...</p>
            </div>
        );
    }

    return (
        <>
            <Toaster position="top-center" richColors />
            <Script src="https://checkout.razorpay.com/v1/checkout.js" />

            {Object.keys(slotsByDate).length > 0 ? (
                <div className="space-y-6">
                    {Object.entries(slotsByDate).map(([date, dateSlots]) => (
                        <div key={date}>
                            <h4 className="text-sm font-semibold text-gray-600 mb-3">{date}</h4>
                            <div className="flex flex-wrap gap-2">
                                {dateSlots.map((slot) => {
                                    const isLoading = loading === slot.id;
                                    const isDisabled = slot.isBooked || loading !== null;

                                    return (
                                        <button
                                            key={slot.id}
                                            disabled={isDisabled}
                                            onClick={() => handleBook(slot.id)}
                                            className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all flex items-center gap-2 ${slot.isBooked
                                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                    : isLoading
                                                        ? 'bg-blue-100 text-blue-600 border-blue-300'
                                                        : 'bg-white text-green-600 border-green-300 hover:bg-green-50'
                                                }`}
                                        >
                                            {isLoading ? (
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                                <Clock className="w-4 h-4" />
                                            )}
                                            {new Date(slot.time).toLocaleTimeString('en-IN', {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                hour12: true,
                                            })}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    <p className="text-xs text-gray-500 mt-4">
                        💳 Payment: ₹{consultationFee} via UPI / Card / Netbanking
                    </p>
                </div>
            ) : (
                <div className="text-center py-12">
                    <div className="text-4xl mb-4">📅</div>
                    <h4 className="text-lg font-semibold text-gray-600 mb-2">No slots available</h4>
                    <p className="text-gray-500 text-sm">
                        Please check back later or contact the clinic directly.
                    </p>
                </div>
            )}
        </>
    );
}
