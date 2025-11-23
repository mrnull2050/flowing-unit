const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const pass = await bcrypt.hash('password123', 10);

  const users = [
    { username: 'admin', password: pass, role: 'ADMIN' },
    { username: 'management', password: pass, role: 'MANAGEMENT' },
    { username: 'marketing', password: pass, role: 'MARKETING' },
    { username: 'legal', password: pass, role: 'LEGAL' },
    { username: 'finance', password: pass, role: 'FINANCE' },
    { username: 'execution', password: pass, role: 'EXECUTION' },
    { username: 'applicant1', password: pass, role: 'APPLICANT' }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: u
    });
  }

  console.log('seed completed');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
