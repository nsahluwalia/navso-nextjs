/**
 * NAVSO Health - User Dashboard
 * Shows confirmed appointments with video call join button
 */

import { prisma } from '@/lib/prisma';
import { Video, Calendar, Clock, MapPin, User, CheckCircle } from 'lucide-react';
import Link from 'next/link';

// ⚠️ GOD MODE: Hardcoded to the user we know exists
// In production, use auth() from Clerk/NextAuth
const TEST_USER_EMAIL = 'patient@navso.com';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
    // 1. Find the User
    const user = await prisma.user.findUnique({
        where: { email: TEST_USER_EMAIL },
    });

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 text-red-600 font-bold">
                User not found. Please run seed script.
            </div>
        );
    }

    // 2. Fetch Confirmed/Pending Appointments
    const appointments = await prisma.appointment.findMany({
        where: {
            userId: user.id,
            status: { in: ['CONFIRMED', 'PENDING'] },
        },
        include: {
            doctor: { include: { clinics: { include: { clinic: true } } } },
            slot: true,
        },
        orderBy: { slot: { time: 'asc' } },
    });

    return (
        <div className="min-h-screen bg-gray-50 pb-20 font-sans">
            {/* Navbar */}
            <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
                <Link href="/" className="text-2xl font-extrabold text-blue-600 tracking-tight">
                    Navso
                </Link>
                <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-full border border-blue-100">
                    <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white">
                        <User size={14} />
                    </div>
                    <span className="text-sm font-bold text-blue-900">{user.name}</span>
                </div>
            </nav>

            <div className="max-w-4xl mx-auto px-4 py-10">
                {/* Success Banner (shown after payment) */}
                {appointments.some((a) => a.status === 'CONFIRMED') && (
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 flex items-center gap-3">
                        <CheckCircle className="text-green-600 w-6 h-6" />
                        <div>
                            <p className="font-bold text-green-800">Booking Confirmed!</p>
                            <p className="text-sm text-green-600">
                                Your appointment has been successfully booked. You will receive an SMS confirmation.
                            </p>
                        </div>
                    </div>
                )}

                <div className="flex justify-between items-end mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Your Appointments</h1>
                        <p className="text-gray-500 mt-1">
                            Manage your bookings and join video consultations.
                        </p>
                    </div>
                    <Link
                        href="/doctors"
                        className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-50 transition"
                    >
                        Book New
                    </Link>
                </div>

                {appointments.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-gray-300">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Calendar className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">No appointments yet</h3>
                        <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                            Your upcoming visits and video consultations will appear here.
                        </p>
                        <Link
                            href="/doctors"
                            className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition"
                        >
                            Find a Doctor
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {appointments.map((appt) => (
                            <div
                                key={appt.id}
                                className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col md:flex-row shadow-sm hover:shadow-md transition-shadow"
                            >
                                {/* Date Column */}
                                <div className="bg-blue-50/50 p-6 flex flex-col items-center justify-center min-w-[140px] border-b md:border-b-0 md:border-r border-blue-100">
                                    <span className="text-3xl font-black text-blue-600">
                                        {new Date(appt.slot.time).getDate()}
                                    </span>
                                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                                        {new Date(appt.slot.time).toLocaleString('default', { month: 'short' })}
                                    </span>
                                    <div className="flex items-center gap-1 text-gray-600 text-xs font-semibold mt-2 bg-white px-2 py-1 rounded border border-blue-100">
                                        <Clock size={12} />
                                        {new Date(appt.slot.time).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </div>
                                </div>

                                {/* Details Column */}
                                <div className="p-6 flex-1">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h3 className="font-bold text-xl text-gray-900">{appt.doctor.name}</h3>
                                            <p className="text-blue-600 font-medium">{appt.doctor.specialization}</p>
                                        </div>
                                        <span
                                            className={`px-3 py-1 rounded-full text-[10px] uppercase tracking-wide font-bold ${appt.status === 'CONFIRMED'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
                                                }`}
                                        >
                                            {appt.status}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                                        <MapPin size={14} className="text-gray-400" />
                                        {appt.doctor.clinics[0]?.clinic.name}, {appt.doctor.clinics[0]?.clinic.city}
                                    </div>

                                    {/* Action Buttons */}
                                    {appt.status === 'CONFIRMED' && (
                                        <div className="flex gap-3 pt-4 border-t border-gray-100">
                                            <button className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg shadow-purple-100">
                                                <Video size={16} /> Join Video Call
                                            </button>
                                            <button className="flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-5 py-2.5 rounded-lg text-sm font-bold transition-all">
                                                View Prescription
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
