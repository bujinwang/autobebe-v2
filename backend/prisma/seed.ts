import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const LOCAL_DATABASE_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function assertLocalSeedEnvironment(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed: NODE_ENV=production is not allowed');
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('Refusing to seed: DATABASE_URL is required');
  }

  let hostname: string;
  try {
    hostname = new URL(databaseUrl).hostname.toLowerCase();
  } catch {
    throw new Error('Refusing to seed: DATABASE_URL must be a valid URL');
  }

  const normalizedHostname = hostname.replace(/^\[|\]$/g, '');
  if (!LOCAL_DATABASE_HOSTS.has(normalizedHostname)) {
    throw new Error('Refusing to seed: DATABASE_URL must use localhost, 127.0.0.1, or ::1');
  }
}

function requireSeedPassword(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`Refusing to seed: ${name} must be set to a non-empty value`);
  }
  return value;
}

assertLocalSeedEnvironment();
const prisma = new PrismaClient();

async function main() {
  const seedPasswords = {
    admin: requireSeedPassword('SEED_ADMIN_PASSWORD'),
    doctor: requireSeedPassword('SEED_DOCTOR_PASSWORD'),
    nurse: requireSeedPassword('SEED_NURSE_PASSWORD'),
    downtownDoctor: requireSeedPassword('SEED_DOWNTOWN_DOCTOR_PASSWORD'),
    downtownAdmin: requireSeedPassword('SEED_DOWNTOWN_ADMIN_PASSWORD'),
    pediatrician: requireSeedPassword('SEED_PEDIATRICIAN_PASSWORD'),
    pediatricAdmin: requireSeedPassword('SEED_PEDIATRIC_ADMIN_PASSWORD')
  };

  // Create clinics
  const clinic1 = await prisma.clinicInfo.upsert({
    where: { id: 'clinic-001' },
    update: {},
    create: {
      id: 'clinic-001',
      name: 'Main Clinic',
      company: 'AutoBebe',
      address: '123 Healthcare St',
      phone: '555-0123',
      hours: '9:00 AM - 5:00 PM',
      welcomeMessage: 'Welcome to AutoBebe Main Clinic'
    }
  });

  const clinic2 = await prisma.clinicInfo.upsert({
    where: { id: 'clinic-002' },
    update: {},
    create: {
      id: 'clinic-002',
      name: 'Downtown Clinic',
      company: 'AutoBebe',
      address: '456 Medical Ave',
      phone: '555-0456',
      hours: '8:00 AM - 6:00 PM',
      welcomeMessage: 'Welcome to AutoBebe Downtown Clinic'
    }
  });

  const clinic3 = await prisma.clinicInfo.upsert({
    where: { id: 'clinic-003' },
    update: {},
    create: {
      id: 'clinic-003',
      name: 'Pediatric Clinic',
      company: 'AutoBebe',
      address: '789 Children Blvd',
      phone: '555-0789',
      hours: '8:30 AM - 4:30 PM',
      welcomeMessage: 'Welcome to AutoBebe Pediatric Specialty Clinic'
    }
  });

  // Create users with hashed passwords
  const users = [
    {
      email: 'admin@autobebe.com',
      password: seedPasswords.admin,
      name: 'Admin User',
      role: UserRole.SUPER_ADMIN,
      clinicId: clinic1.id
    },
    {
      email: 'doctor@autobebe.com',
      password: seedPasswords.doctor,
      name: 'Dr. Smith',
      role: UserRole.STAFF,
      clinicId: clinic1.id
    },
    {
      email: 'nurse@autobebe.com',
      password: seedPasswords.nurse,
      name: 'Nurse Johnson',
      role: UserRole.STAFF,
      clinicId: clinic1.id
    },
    {
      email: 'doctor.downtown@autobebe.com',
      password: seedPasswords.downtownDoctor,
      name: 'Dr. Rodriguez',
      role: UserRole.STAFF,
      clinicId: clinic2.id
    },
    {
      email: 'admin.downtown@autobebe.com',
      password: seedPasswords.downtownAdmin,
      name: 'Downtown Admin',
      role: UserRole.CLINIC_ADMIN,
      clinicId: clinic2.id
    },
    {
      email: 'pediatrician@autobebe.com',
      password: seedPasswords.pediatrician,
      name: 'Dr. Williams',
      role: UserRole.STAFF,
      clinicId: clinic3.id
    },
    {
      email: 'admin.pediatric@autobebe.com',
      password: seedPasswords.pediatricAdmin,
      name: 'Pediatric Admin',
      role: UserRole.CLINIC_ADMIN,
      clinicId: clinic3.id
    }
  ];

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        ...user,
        password: hashedPassword
      }
    });
  }

  console.log('Seed data created successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
