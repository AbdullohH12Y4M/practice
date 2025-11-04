import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seeding...');
  
  const hashedPassword = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@example.com',
      password: hashedPassword,
      name: 'Administrator',
      role: 'admin',
    },
  });

  console.log('✅ Admin user created:', admin);

  // Create sample siswa
  const hashedPasswordSiswa = await bcrypt.hash('siswa123', 10);
  
  const siswa = await prisma.user.upsert({
    where: { username: 'siswa1' },
    update: {},
    create: {
      username: 'siswa1',
      email: 'siswa1@example.com',
      password: hashedPasswordSiswa,
      name: 'Budi Santoso',
      role: 'siswa',
      class: 'XI RPL 1',
    },
  });

  console.log('✅ Siswa user created:', siswa);
  
  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });