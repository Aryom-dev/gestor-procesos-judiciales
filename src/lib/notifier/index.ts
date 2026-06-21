import { enviarAlertaProceso } from "./email";
import { enviarAlertaProcesoTelegram } from "./telegram";
import { prisma } from "@/lib/prisma";

export async function procesarAlertasPendientes(): Promise<{ enviadas: number; fallidas: number }> {
  const alertas = await prisma.alert.findMany({
    where: { leida: false },
    include: {
      process: true,
      user: true,
    },
    take: 50,
  });

  let enviadas = 0;
  let fallidas = 0;

  for (const alerta of alertas) {
    let exito = false;

    try {
      if (alerta.tipo === "email" && alerta.user.email) {
        exito = await enviarAlertaProceso(
          alerta.user.email,
          alerta.process.radicado,
          alerta.mensaje.includes("Antes:") ? alerta.mensaje.split("Antes:")[1]?.split("\n")[0]?.trim() || "Desconocido" : "Desconocido",
          alerta.mensaje.includes("Ahora:") ? alerta.mensaje.split("Ahora:")[1]?.split("\n")[0]?.trim() || "Desconocido" : "Desconocido",
          alerta.mensaje,
          alerta.process.juzgado,
          alerta.process.tipoProceso,
          alerta.process.actor,
          alerta.process.demandado
        );
      } else if (alerta.tipo === "telegram" && alerta.user.telegramChatId) {
        exito = await enviarAlertaProcesoTelegram(
          alerta.user.telegramChatId,
          alerta.process.radicado,
          "Estado anterior",
          "Estado nuevo",
          alerta.mensaje,
          alerta.process.juzgado,
          alerta.process.tipoProceso,
          alerta.process.actor,
          alerta.process.demandado
        );
      }

      if (exito) {
        await prisma.alert.update({
          where: { id: alerta.id },
          data: { leida: true },
        });
        enviadas++;
      } else {
        fallidas++;
      }
    } catch (error) {
      console.error(`Error enviando alerta ${alerta.id}:`, error);
      fallidas++;
    }
  }

  return { enviadas, fallidas };
}

export async function enviarTodasLasAlertas(): Promise<void> {
  const resultado = await procesarAlertasPendientes();
  console.log(`Alertas procesadas: ${resultado.enviadas} enviadas, ${resultado.fallidas} fallidas`);
}