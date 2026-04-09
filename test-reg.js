const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  try {
    const passwordHash = await bcrypt.hash('Test1234', 12);
    const membershipId = 'LIB-24-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const user = await prisma.user.create({
      data: {
        name: 'Test',
        email: 'test@example.com',
        passwordHash,
        role: 'STUDENT',
        membershipId,
      },
    });
    console.log('SUCCESS:', user);
  } catch (err) {
    console.error('ERROR:', err);
  } finally {
    await prisma.$disconnect();
  }
}
main();
