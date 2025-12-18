import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // 1. Create a Doctor User with Profile
  const doctorUser = await prisma.user.upsert({
    where: { email: 'dr.anjali@navso.com' },
    update: {},
    create: {
      email: 'dr.anjali@navso.com',
      phone: '+919876543210',
      name: 'Dr. Anjali Sharma',
      role: 'DOCTOR',
      doctorProfile: {
        create: {
          name: 'Dr. Anjali Sharma',
          slug: 'dr-anjali-sharma-cardiology-delhi',
          specialization: 'Cardiologist',
          qualifications: 'MBBS, MD (Cardiology)',
          experience: 12,
          registrationNo: 'MCI-2015-9988',
          isVerified: true,
          about: 'Senior Interventional Cardiologist with 12+ years of experience at Apollo Hospital Delhi. Specializes in complex angioplasty and heart failure management.',
          averageRating: 4.9,
          totalReviews: 124,
          profileImage: 'https://img.freepik.com/free-photo/doctor-with-stethoscope-hands-hospital-background_1153-4506.jpg'
        }
      }
    },
    include: { doctorProfile: true }
  })

  console.log('✅ Seeded Doctor:', doctorUser.email)

  // 2. Create a Clinic
  const clinic = await prisma.clinic.upsert({
    where: { id: 'clinic-apollo-delhi' },
    update: {},
    create: {
      id: 'clinic-apollo-delhi',
      name: 'Apollo Hospital Delhi',
      address: 'Sarita Vihar, Mathura Road',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110076',
      latitude: 28.5355,
      longitude: 77.2090,
      images: [
        'https://img.freepik.com/free-photo/hospital-building_1127-3549.jpg'
      ]
    }
  })

  console.log('✅ Seeded Clinic:', clinic.name)

  // 3. Create DoctorClinic relationship (Doctor at Clinic)
  if (doctorUser.doctorProfile) {
    const doctorClinic = await prisma.doctorClinic.upsert({
      where: {
        doctorId_clinicId: {
          doctorId: doctorUser.doctorProfile.id,
          clinicId: clinic.id
        }
      },
      update: {},
      create: {
        doctorId: doctorUser.doctorProfile.id,
        clinicId: clinic.id,
        consultationFee: 1500,
        timings: {
          "Mon": ["10:00-14:00", "17:00-20:00"],
          "Tue": ["10:00-14:00"],
          "Wed": ["10:00-14:00", "17:00-20:00"],
          "Thu": ["10:00-14:00"],
          "Fri": ["10:00-14:00", "17:00-20:00"],
          "Sat": ["10:00-14:00"]
        }
      }
    })

    console.log('✅ Linked Doctor to Clinic with fee:', doctorClinic.consultationFee)

    // 4. Create sample slots for tomorrow
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(10, 0, 0, 0)

    const slots = []
    for (let i = 0; i < 6; i++) {
      const slotTime = new Date(tomorrow)
      slotTime.setMinutes(slotTime.getMinutes() + (i * 30))
      slots.push({
        doctorClinicId: doctorClinic.id,
        time: slotTime,
        isBooked: false
      })
    }

    await prisma.slot.createMany({
      data: slots,
      skipDuplicates: true
    })

    console.log('✅ Created', slots.length, 'slots for tomorrow')
  }

  // 5. Create a Patient User
  const patientUser = await prisma.user.upsert({
    where: { email: 'patient@navso.com' },
    update: {},
    create: {
      email: 'patient@navso.com',
      phone: '+919876543211',
      name: 'Test Patient',
      role: 'PATIENT',
      patientProfile: {
        create: {
          gender: 'Male',
          bloodGroup: 'O+',
          city: 'Delhi'
        }
      }
    }
  })

  console.log('✅ Seeded Patient:', patientUser.email)

  console.log('\n🎉 Database seeding completed successfully!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error('❌ Seed error:', e)
    await prisma.$disconnect()
    process.exit(1)
  })
