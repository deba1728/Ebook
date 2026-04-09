const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const prisma = new PrismaClient();

async function main() {
  try {
    const c = await prisma.user.count();
    fs.writeFileSync('db-error.txt', 'SUCCESS: ' + c);
  } catch (err) {
    fs.writeFileSync('db-error.txt', 'DB_ERROR: ' + err.toString());
  } finally {
    await prisma.$disconnect();
  }
}
main();
