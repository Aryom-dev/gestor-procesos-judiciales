import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({ url: 'file:./dev.db' });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Create default user
  const user = await prisma.user.upsert({
    where: { email: 'usuario@ejemplo.com' },
    update: {},
    create: {
      email: 'usuario@ejemplo.com',
      name: 'Usuario Demo',
      emailEnabled: true,
      telegramEnabled: true,
      telegramChatId: '1004490872',
    },
  });
  console.log('User created:', user);

  // Create sample processes
  const procesos = [
    {
      radicado: '11001400300120240012300',
      tipoProceso: 'Civil',
      juzgado: 'Juzgado 12 Civil del Circuito de Bogotá',
      actor: 'Juan Pérez',
      demandado: 'Empresa XYZ S.A.S.',
      estadoActual: 'EN TRAMITE',
      userId: user.id,
    },
    {
      radicado: '11001400300220240045600',
      tipoProceso: 'Laboral',
      juzgado: 'Juzgado 5 Laboral del Circuito de Medellín',
      actor: 'María González',
      demandado: 'Comercial ABC Ltda.',
      estadoActual: 'EN SENTENCIA',
      userId: user.id,
    },
  ];

  for (const p of procesos) {
    await prisma.process.upsert({
      where: { radicado: p.radicado },
      update: {},
      create: p,
    });
  }
  console.log('Sample processes created');
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });