import { scrapeConsultaUnificada, type ProcesoConsultaUnificada } from "./consulta-unificada";
import { scrapePublicacionesProcesales, type PublicacionProcesal } from "./publicaciones-procesales";
import { prisma } from "@/lib/prisma";

export interface ProcesoActualizado {
  radicado: string;
  estadoAnterior: string;
  estadoNuevo: string;
  detalle: string;
  fuente: "consulta-unificada" | "publicaciones-procesales";
  fechaCambio: Date;
}

export async function ejecutarScrapingCompleto(): Promise<{
  actualizaciones: ProcesoActualizado[];
  logs: { tipo: string; revisados: number; cambios: number; errores: string[]; duracionMs: number }[];
}> {
  const inicio = await prisma.$connect();

  const procesosActivos = await prisma.process.findMany({
    where: { activo: true },
    select: { id: true, radicado: true, estadoActual: true },
  });

  if (procesosActivos.length === 0) {
    return { actualizaciones: [], logs: [] };
  }

  const radicados = procesosActivos.map((p: { radicado: string }) => p.radicado);
  const actualizaciones: ProcesoActualizado[] = [];
  const logs: { tipo: string; revisados: number; cambios: number; errores: string[]; duracionMs: number }[] = [];

  // 1. Consulta Unificada
  const inicio1 = Date.now();
  const resultadoCU = await scrapeConsultaUnificada(radicados);
  const duracion1 = Date.now() - inicio1;

  let cambiosCU = 0;
  for (const proc of resultadoCU.procesos) {
    const procesoDB = procesosActivos.find((p: { radicado: string; estadoActual: string }) => p.radicado === proc.radicado);
    if (procesoDB && procesoDB.estadoActual !== proc.estado) {
      actualizaciones.push({
        radicado: proc.radicado,
        estadoAnterior: procesoDB.estadoActual,
        estadoNuevo: proc.estado,
        detalle: `Cambio en Consulta Unificada: ${proc.ultimaActividad}`,
        fuente: "consulta-unificada",
        fechaCambio: new Date(),
      });
      cambiosCU++;
    }
  }

  logs.push({
    tipo: "consulta-unificada",
    revisados: resultadoCU.procesos.length,
    cambios: cambiosCU,
    errores: resultadoCU.errores,
    duracionMs: duracion1,
  });

  // 2. Publicaciones Procesales
  const inicio2 = Date.now();
  const resultadoPP = await scrapePublicacionesProcesales(radicados);
  const duracion2 = Date.now() - inicio2;

  let cambiosPP = 0;
  for (const pub of resultadoPP.publicaciones) {
    const procesoDB = procesosActivos.find((p: { radicado: string; estadoActual: string }) => p.radicado === pub.radicado);
    if (procesoDB && procesoDB.estadoActual !== pub.estado) {
      actualizaciones.push({
        radicado: pub.radicado,
        estadoAnterior: procesoDB.estadoActual,
        estadoNuevo: pub.estado,
        detalle: `Publicación Procesal: ${pub.detalle}`,
        fuente: "publicaciones-procesales",
        fechaCambio: new Date(),
      });
      cambiosPP++;
    }
  }

  logs.push({
    tipo: "publicaciones-procesales",
    revisados: resultadoPP.publicaciones.length,
    cambios: cambiosPP,
    errores: resultadoPP.errores,
    duracionMs: duracion2,
  });

  // Guardar logs de scraping
  for (const log of logs) {
    await prisma.scrapingLog.create({
      data: {
        tipo: log.tipo,
        estado: log.errores.length > 0 && log.revisados === 0 ? "error" : log.errores.length > 0 ? "partial" : "success",
        procesosRevisados: log.revisados,
        procesosConCambios: log.cambios,
        errorMsg: log.errores.join("; ") || null,
        duracionMs: log.duracionMs,
      },
    });
  }

  return { actualizaciones, logs };
}

export async function procesarActualizaciones(
  actualizaciones: ProcesoActualizado[]
): Promise<{ procesados: number; alertasCreadas: number }> {
  let procesados = 0;
  let alertasCreadas = 0;

  for (const act of actualizaciones) {
    try {
      const proceso = await prisma.process.findUnique({
        where: { radicado: act.radicado },
        include: { user: true },
      });

      if (!proceso) continue;

      await prisma.$transaction(async (tx: any) => {
        await tx.process.update({
          where: { id: proceso.id },
          data: {
            estadoActual: act.estadoNuevo,
            ultimaActividad: act.fechaCambio,
          },
        });

        await tx.history.create({
          data: {
            processId: proceso.id,
            estadoAnterior: act.estadoAnterior,
            estadoNuevo: act.estadoNuevo,
            detalle: act.detalle,
            fuente: act.fuente,
          },
        });

        const mensaje = `⚖️ *Novedad Proceso Judicial*\n\n` +
          `📋 *Radicado:* ${act.radicado}\n` +
          `🏛️ *Juzgado:* ${proceso.juzgado}\n` +
          `📝 *Tipo:* ${proceso.tipoProceso}\n` +
          `👥 *${proceso.actor} vs ${proceso.demandado}*\n\n` +
          `🔄 *Cambio de estado:*\n` +
          `   • Antes: ${act.estadoAnterior}\n` +
          `   • Ahora: ${act.estadoNuevo}\n\n` +
          `📄 *Detalle:* ${act.detalle}\n` +
          `🔍 *Fuente:* ${act.fuente}\n` +
          `🕐 ${act.fechaCambio.toLocaleString("es-CO")}`;

        if (proceso.user.emailEnabled) {
          await tx.alert.create({
            data: {
              processId: proceso.id,
              userId: proceso.userId,
              tipo: "email",
              mensaje,
            },
          });
          alertasCreadas++;
        }

        if (proceso.user.telegramEnabled && proceso.user.telegramChatId) {
          await tx.alert.create({
            data: {
              processId: proceso.id,
              userId: proceso.userId,
              tipo: "telegram",
              mensaje,
            },
          });
          alertasCreadas++;
        }
      });

      procesados++;
    } catch (error) {
      console.error(`Error procesando actualización ${act.radicado}:`, error);
    }
  }

  return { procesados, alertasCreadas };
}

export async function scrapeManual(radicado: string) {
  const [cu, pp] = await Promise.all([
    scrapeConsultaUnificada([radicado]),
    scrapePublicacionesProcesales([radicado]),
  ]);

  return {
    consultaUnificada: cu.procesos[0] || null,
    publicacionesProcesales: pp.publicaciones,
    errores: [...cu.errores, ...pp.errores],
  };
}