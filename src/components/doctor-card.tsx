/**
 * NAVSO Health - Doctor Card Component
 * Practo Parity: Professional doctor listing card
 */

import { MapPin, Star, ThumbsUp, Calendar } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

// Type definition based on our Prisma query result
interface DoctorProps {
    doctor: {
        id: string;
        name: string;
        specialization: string;
        experience: number;
        profileImage: string | null;
        averageRating: number;
        totalReviews: number;
        isVerified?: boolean;
        clinics: Array<{
            consultationFee: number;
            clinic: {
                name: string;
                city: string;
            };
        }>;
    };
}

export function DoctorCard({ doctor }: DoctorProps) {
    // Logic to get the primary clinic (usually the first one or lowest price)
    const primaryClinic = doctor.clinics[0];

    return (
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row gap-6 mb-4">
            {/* 1. Image Section */}
            <div className="relative w-full md:w-32 h-32 flex-shrink-0 flex justify-center md:justify-start">
                <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-gray-100 bg-gray-50 flex items-center justify-center relative">
                    {/* Fallback if no image */}
                    {doctor.profileImage ? (
                        <Image
                            src={doctor.profileImage}
                            alt={doctor.name}
                            fill
                            className="object-cover"
                            sizes="128px"
                        />
                    ) : (
                        <span className="text-5xl text-gray-300">👨‍⚕️</span>
                    )}
                </div>
                {/* Verified Badge */}
                {doctor.isVerified && (
                    <div className="absolute bottom-0 right-1/4 md:right-0 bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full flex items-center shadow-sm">
                        <Star className="w-3 h-3 mr-1 fill-white" /> Verified
                    </div>
                )}
            </div>

            {/* 2. Info Section */}
            <div className="flex-1 text-center md:text-left">
                <h3 className="text-xl font-bold text-blue-600 mb-1">{doctor.name}</h3>
                <p className="text-gray-600 text-sm mb-2">
                    {doctor.specialization} • {doctor.experience} Years Exp.
                </p>

                <div className="flex items-center justify-center md:justify-start gap-4 text-xs font-semibold text-gray-700 mb-3">
                    <span className="flex items-center bg-green-50 text-green-700 px-2 py-1 rounded">
                        <ThumbsUp className="w-3 h-3 mr-1" /> {Math.round(doctor.averageRating * 20)}%
                    </span>
                    <span className="underline decoration-dotted">{doctor.totalReviews} Patient Stories</span>
                </div>

                <div className="flex items-center justify-center md:justify-start gap-2 text-sm text-gray-500">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <div>
                        <span className="font-medium text-gray-900">
                            {primaryClinic?.clinic.name || 'Private Clinic'}
                        </span>
                        <span className="mx-1">•</span>
                        <span>{primaryClinic?.clinic.city || 'India'}</span>
                    </div>
                </div>
            </div>

            {/* 3. Action Section (Price & Booking) */}
            <div className="flex flex-col items-center md:items-end justify-between border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6 w-full md:w-48">
                <div className="text-center md:text-right mb-4">
                    <p className="text-green-600 font-bold text-lg">Available Today</p>
                    <p className="text-gray-500 text-xs">
                        ₹{primaryClinic?.consultationFee || 500} Consultation Fee
                    </p>
                </div>

                <Link
                    href={`/book/${doctor.id}`}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg text-center transition-colors flex items-center justify-center gap-2"
                >
                    <Calendar className="w-4 h-4" />
                    Book Visit
                </Link>
            </div>
        </div>
    );
}
