/**
 * ═══════════════════════════════════════════════════════════════
 * NAVSO HEALTH - DOCTOR SERVICE (PRISMA)
 * Practo Parity: Full-text search with clinic relationships
 * ═══════════════════════════════════════════════════════════════
 */

import { PrismaClient } from '@prisma/client';

// Singleton Prisma Client
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/**
 * Search doctors with full-text search and clinic filtering
 */
export async function searchDoctors(query: string = '', location: string = '') {
    const doctors = await prisma.doctor.findMany({
        where: {
            AND: [
                query ? {
                    OR: [
                        { name: { contains: query, mode: 'insensitive' } },
                        { specialization: { contains: query, mode: 'insensitive' } },
                        { about: { contains: query, mode: 'insensitive' } },
                    ]
                } : {},
                // Only filter by location if provided
                location ? {
                    clinics: {
                        some: {
                            clinic: {
                                city: { contains: location, mode: 'insensitive' }
                            }
                        }
                    }
                } : {}
            ]
        },
        include: {
            // CRITICAL: Fetch nested Clinic details (Name, Address)
            clinics: {
                include: {
                    clinic: true
                }
            },
            reviews: {
                select: { rating: true }
            }
        },
        take: 20,
    });

    return doctors;
}

/**
 * Get single doctor by ID with full details
 */
export async function getDoctorById(id: string) {
    const doctor = await prisma.doctor.findUnique({
        where: { id },
        include: {
            clinics: {
                include: {
                    clinic: true,
                    slots: {
                        where: {
                            isBooked: false,
                            time: { gte: new Date() }
                        },
                        orderBy: { time: 'asc' },
                        take: 10
                    }
                }
            },
            reviews: {
                include: {
                    user: {
                        select: { name: true }
                    }
                },
                orderBy: { createdAt: 'desc' },
                take: 5
            }
        }
    });

    return doctor;
}

/**
 * Get all doctors (for landing page)
 */
export async function getAllDoctors() {
    return prisma.doctor.findMany({
        include: {
            clinics: {
                include: { clinic: true }
            }
        },
        orderBy: { averageRating: 'desc' },
        take: 10
    });
}

/**
 * Get doctors by specialization
 */
export async function getDoctorsBySpecialization(specialization: string) {
    return prisma.doctor.findMany({
        where: {
            specialization: { contains: specialization, mode: 'insensitive' }
        },
        include: {
            clinics: {
                include: { clinic: true }
            }
        },
        orderBy: { averageRating: 'desc' }
    });
}

export { prisma };
