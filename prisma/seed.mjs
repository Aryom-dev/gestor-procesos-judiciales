import { PrismaClient } from "../node_modules/.prisma/client/index.js";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "usuario@ejemplo.com" },
    update: {},
    create: {
      email: "usuario@ejemplo.com",
      name: "Usuario Demo",
      emailEnabled: true,
      telegramEnabled: false,
    },
  });

  console.log({ user });

  const procesos = [
    {
      radicado: "11001400300120240012300",
      tipoProceso: "Civil",
      juzgado: "Juzgado 12 Civil del Circuito de Bogotá",
      actor: "Juan Pérez",
      demandado: "Empresa XYZ S.A.S.",
      estadoActual: "EN TRAMITE",
      userId: user.id,
    },
    {
      radicado: "11001400300220240045600",
      tipoProceso: "Laboral",
      juzgado: "Juzgado 5 Laboral del Circuito de Medellín",
      actor: "María González",
      demandado: "Comercial ABC Ltda.",
      estadoActual: "EN SENTENCIA",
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

  console.log("Seed completado");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });