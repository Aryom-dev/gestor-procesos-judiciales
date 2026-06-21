import { Telegraf, Markup } from "telegraf";

let bot: Telegraf | null = null;

function getBot(): Telegraf {
  if (!bot) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      throw new Error("TELEGRAM_BOT_TOKEN no configurado");
    }
    bot = new Telegraf(token);
  }
  return bot;
}

export async function enviarMensajeTelegram(
  chatId: string,
  mensaje: string,
  options?: { parse_mode?: "Markdown" | "HTML"; disable_web_page_preview?: boolean }
): Promise<boolean> {
  try {
    const bot = getBot();
    await bot.telegram.sendMessage(chatId, mensaje, {
      parse_mode: "Markdown",
      disable_web_page_preview: true,
      ...options,
    });
    return true;
  } catch (error) {
    console.error("Error enviando mensaje Telegram:", error);
    return false;
  }
}

export async function enviarAlertaProcesoTelegram(
  chatId: string,
  radicado: string,
  estadoAnterior: string,
  estadoNuevo: string,
  detalle: string,
  juzgado: string,
  tipoProceso: string,
  actor: string,
  demandado: string
): Promise<boolean> {
  const mensaje =
    `⚖️ *Novedad Proceso Judicial*\n\n` +
    `📋 *Radicado:* \`${radicado}\`\n` +
    `🏛️ *Juzgado:* ${juzgado}\n` +
    `📝 *Tipo:* ${tipoProceso}\n` +
    `👥 *${actor} vs ${demandado}*\n\n` +
    `🔄 *Cambio de estado:*\n` +
    `   • Antes: ${estadoAnterior}\n` +
    `   • Ahora: *${estadoNuevo}*\n\n` +
    `📄 *Detalle:* ${detalle}\n` +
    `🕐 ${new Date().toLocaleString("es-CO")}`;

  return enviarMensajeTelegram(chatId, mensaje);
}

export async function enviarResumenDiarioTelegram(
  chatId: string,
  resumen: {
    totalProcesos: number;
    procesosConCambios: number;
    detalles: Array<{ radicado: string; estadoAnterior: string; estadoNuevo: string }>;
  }
): Promise<boolean> {
  let mensaje = `📊 *Resumen Diario - Seguimiento Procesos*\n\n`;
  mensaje += `✅ Procesos monitoreados: ${resumen.totalProcesos}\n`;
  mensaje += `🔄 Con novedades: ${resumen.procesosConCambios}\n\n`;

  if (resumen.detalles.length > 0) {
    mensaje += `*Detalle de cambios:*\n`;
    for (const d of resumen.detalles) {
      mensaje += `• \`${d.radicado}\`: ${d.estadoAnterior} → *${d.estadoNuevo}*\n`;
    }
  } else {
    mensaje += `Sin novedades hoy.`;
  }

  mensaje += `\n🕐 ${new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}`;

  return enviarMensajeTelegram(chatId, mensaje);
}

export async function configurarWebhook(url: string): Promise<boolean> {
  try {
    const bot = getBot();
    await bot.telegram.setWebhook(url);
    return true;
  } catch (error) {
    console.error("Error configurando webhook:", error);
    return false;
  }
}

export async function verificarBotTelegram(): Promise<boolean> {
  try {
    const bot = getBot();
    const me = await bot.telegram.getMe();
    console.log(`Bot conectado: @${me.username}`);
    return true;
  } catch {
    return false;
  }
}

export function getBotInstance(): Telegraf | null {
  return bot;
}

export async function iniciarBotLongPolling(): Promise<void> {
  const bot = getBot();
  await bot.launch();
  console.log("Bot de Telegram iniciado (long polling)");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}