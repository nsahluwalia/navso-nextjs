/**
 * NAVSO Health - Doctor Dashboard
 * Shows upcoming appointments and patient queue for doctors
 */

import { prisma } from '@/lib/prisma';
import { Calendar, Clock, Video, User, CheckCircle, MapPin } from 'lucide-react';

// ⚠️ GOD MODE: Hardcoded to our Seeded Doctor
// In production, this uses session.user.email
const TEST_DOCTOR_EMAIL = 'dr.anjali@navso.com';

export const dynamic = 'force-dynamic';

export default async function DoctorDashboard() {
    // 1. Fetch Doctor Profile
    const user = await prisma.user.findUnique({
        where: { email: TEST_DOCTOR_EMAIL },
        include: { doctorProfile: { include: { clinics: { include: { clinic: true } } } } },
    });

    if (!user || !user.doctorProfile) {
        return (
            <div className="p-10 text-red-600">
                Doctor profile not found. Run seed script.
            </div>
        );
    }

    const doctor = user.doctorProfile;

    // 2. Fetch Appointments for this Doctor
    const appointments = await prisma.appointment.findMany({
        where: {
            doctorId: doctor.id,
            status: { in: ['CONFIRMED', 'PENDING'] },
        },
        include: {
            user: { include: { patientProfile: true } },
            slot: true,
        },
        orderBy: { slot: { time: 'asc' } },
    });

    // Calculate Stats
    const todayAppts = appointments.filter(
        (a) => new Date(a.slot.time).toDateString() === new Date().toDateString()
    ).length;

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
            {/* Professional Header */}
            <nav className="bg-slate-900 text-white px-6 py-4 sticky top-0 z-50 shadow-md">
                <div className="max-w-7xl mx-auto flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="bg-blue-500 p-1.5 rounded-lg">
                            <CheckCircle size={20} className="text-white" />
                        </div>
                        <span className="text-xl font-bold tracking-tight">
                            Navso <span className="text-blue-400">MD</span>
                        </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-medium">
                        <div className="text-right hidden sm:block">
                            <p>{doctor.name}</p>
                            <p className="text-slate-400 text-xs">{doctor.specialization}</p>
                        </div>
                        <div className="h-10 w-10 bg-slate-700 rounded-full flex items-center justify-center border border-slate-600">
                            <User size={18} />
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 py-8">
                {/* Welcome & Stats */}
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
                    <p className="text-slate-500">Overview of your schedule.</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <p className="text-slate-500 text-sm font-medium uppercase">
                                Appointments Today
                            </p>
                            <p className="text-3xl font-bold text-blue-600 mt-1">{todayAppts}</p>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <p className="text-slate-500 text-sm font-medium uppercase">
                                Total Patients
                            </p>
                            <p className="text-3xl font-bold text-purple-600 mt-1">
                                {appointments.length}
                            </p>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                            <p className="text-slate-500 text-sm font-medium uppercase">
                                Pending Revenue
                            </p>
                            <p className="text-3xl font-bold text-green-600 mt-1">
                                ₹{appointments.reduce((acc, curr) => acc + curr.amount, 0)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Appointment Feed */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                        <h2 className="font-bold text-slate-800">Patient Queue</h2>
                        <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            {appointments.length} Upcoming
                        </span>
                    </div>

                    {appointments.length === 0 ? (
                        <div className="p-12 text-center text-slate-500">
                            No appointments scheduled.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {appointments.map((appt) => (
                                <div
                                    key={appt.id}
                                    className="p-6 hover:bg-slate-50 transition flex flex-col md:flex-row gap-4 items-start md:items-center"
                                >
                                    {/* Time */}
                                    <div className="min-w-[120px]">
                                        <div className="flex items-center gap-2 text-slate-800 font-bold text-lg">
                                            <Clock size={18} className="text-blue-500" />
                                            {new Date(appt.slot.time).toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </div>
                                        <p className="text-slate-500 text-sm ml-6">
                                            {new Date(appt.slot.time).toDateString()}
                                        </p>
                                    </div>

                                    {/* Patient Info */}
                                    <div className="flex-1">
                                        <h3 className="font-bold text-slate-900">
                                            {appt.user.name || 'Guest Patient'}
                                        </h3>
                                        <div className="flex items-center gap-4 text-sm text-slate-500 mt-1">
                                            <span className="flex items-center gap-1">
                                                <User size={14} /> {appt.user.phone || 'No phone'}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <MapPin size={14} /> {doctor.clinics[0]?.clinic.name}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Status & Actions */}
                                    <div className="flex items-center gap-3">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${appt.status === 'CONFIRMED'
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-yellow-100 text-yellow-700'
                                                }`}
                                        >
                                            {appt.status}
                                        </span>

                                        {appt.status === 'CONFIRMED' && (
                                            <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition">
                                                <Video size={16} /> Start Call
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
