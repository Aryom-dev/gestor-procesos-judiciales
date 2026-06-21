import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({ url: 'file:./dev.db' });
const prisma = new PrismaClient({ adapter });

async function main() {
  const users = await prisma.user.findMany();
  console.log('Users:', users);
  const processes = await prisma.process.findMany();
  console.log('Processes:', processes);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });