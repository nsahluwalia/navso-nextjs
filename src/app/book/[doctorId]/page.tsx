/**
 * NAVSO Health - Booking Page
 * Dynamic route for booking appointments with Razorpay payment
 */

import { getDoctorById } from '@/services/doctor.service';
import { Clock, MapPin, Star, Calendar, CheckCircle, Shield } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SlotPicker } from '@/components/slot-picker';

interface PageProps {
    params: Promise<{ doctorId: string }>;
}

export default async function BookingPage({ params }: PageProps) {
    const { doctorId } = await params;

    // Fetch doctor with clinics and available slots
    const doctor = await getDoctorById(doctorId);

    if (!doctor) {
        notFound();
    }

    const primaryClinic = doctor.clinics[0];
    const availableSlots = primaryClinic?.slots || [];

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <header className="bg-white border-b sticky top-0 z-20">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
                    <Link href="/doctors" className="text-gray-500 hover:text-blue-600">
                        ← Back
                    </Link>
                    <h1 className="text-lg font-bold text-gray-900">Book Appointment</h1>
                </div>
            </header>

            <div className="max-w-4xl mx-auto px-4 py-8">
                {/* Doctor Info Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Doctor Image */}
                        <div className="flex-shrink-0">
                            <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 relative">
                                {doctor.profileImage ? (
                                    <Image
                                        src={doctor.profileImage}
                                        alt={doctor.name}
                                        fill
                                        className="object-cover"
                                        sizes="96px"
                                    />
                                ) : (
                                    <div className="flex items-center justify-center w-full h-full text-4xl">
                                        👨‍⚕️
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Doctor Details */}
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                                <h2 className="text-2xl font-bold text-gray-900">{doctor.name}</h2>
                                {doctor.isVerified && (
                                    <CheckCircle className="w-5 h-5 text-blue-600 fill-blue-100" />
                                )}
                            </div>
                            <p className="text-blue-600 font-medium mb-2">{doctor.specialization}</p>
                            <p className="text-gray-500 text-sm mb-3">
                                {doctor.qualifications} • {doctor.experience} Years Experience
                            </p>

                            <div className="flex flex-wrap gap-4 text-sm">
                                <span className="flex items-center gap-1 text-green-600">
                                    <Star className="w-4 h-4 fill-green-600" />
                                    {doctor.averageRating.toFixed(1)} ({doctor.totalReviews} reviews)
                                </span>
                                <span className="flex items-center gap-1 text-gray-600">
                                    <MapPin className="w-4 h-4" />
                                    {primaryClinic?.clinic.name}, {primaryClinic?.clinic.city}
                                </span>
                            </div>
                        </div>

                        {/* Fee */}
                        <div className="text-center md:text-right">
                            <p className="text-sm text-gray-500">Consultation Fee</p>
                            <p className="text-2xl font-bold text-gray-900">
                                ₹{primaryClinic?.consultationFee || 500}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Slot Selection with Payment */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-blue-600" />
                        Select Appointment Slot
                    </h3>

                    <SlotPicker
                        slots={availableSlots}
                        doctorId={doctor.id}
                        doctorName={doctor.name}
                        consultationFee={primaryClinic?.consultationFee || 500}
                    />
                </div>

                {/* Trust Badges */}
                <div className="mt-6 flex items-center justify-center gap-6 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                        <Shield className="w-4 h-4 text-green-500" />
                        100% Secure Payments
                    </span>
                    <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-blue-500" />
                        Instant Confirmation
                    </span>
                </div>

                {/* About Doctor */}
                {doctor.about && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">About Doctor</h3>
                        <p className="text-gray-600 leading-relaxed">{doctor.about}</p>
                    </div>
                )}

                {/* Reviews */}
                {doctor.reviews && doctor.reviews.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">Patient Reviews</h3>
                        <div className="space-y-4">
                            {doctor.reviews.map((review, index) => (
                                <div
                                    key={index}
                                    className="border-b border-gray-100 last:border-0 pb-4 last:pb-0"
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <div className="flex">
                                            {[...Array(5)].map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className={`w-4 h-4 ${i < review.rating
                                                            ? 'text-yellow-400 fill-yellow-400'
                                                            : 'text-gray-300'
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                        <span className="text-sm text-gray-500">
                                            {review.user?.name || 'Anonymous Patient'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
