import cron from "node-cron";
import { ejecutarScrapingCompleto, procesarActualizaciones } from "@/lib/scraper";
import { procesarAlertasPendientes } from "@/lib/notifier";
import { prisma } from "@/lib/prisma";

type JobCallback = () => Promise<void>;

interface ScheduledJob {
  name: string;
  pattern: string;
  callback: JobCallback;
  running: boolean;
}

const jobs: ScheduledJob[] = [];

function esDiaHabible(fecha: Date = new Date()): boolean {
  const dia = fecha.getDay();
  return dia >= 1 && dia <= 5;
}

function crearJob(name: string, pattern: string, callback: JobCallback) {
  const job = cron.schedule(
    pattern,
    async () => {
      const existingJob = jobs.find((j) => j.name === name);
      if (existingJob?.running) {
        console.log(`[Scheduler] ${name}: Job anterior aún ejecutándose, saltando...`);
        return;
      }

      if (!esDiaHabible()) {
        console.log(`[Scheduler] ${name}: No es día hábil, saltando...`);
        return;
      }

      const jobEntry = jobs.find((j) => j.name === name);
      if (jobEntry) jobEntry.running = true;

      console.log(`[Scheduler] ${name}: Iniciando a las ${new Date().toLocaleTimeString("es-CO")}`);

      try {
        await callback();
        console.log(`[Scheduler] ${name}: Completado exitosamente`);
      } catch (error) {
        console.error(`[Scheduler] ${name}: Error:`, error);
      } finally {
        if (jobEntry) jobEntry.running = false;
      }
    },
    {
      timezone: "America/Bogota",
    }
  );

  jobs.push({ name, pattern, callback, running: false });
  return job;
}

export function iniciarScheduler() {
  console.log("[Scheduler] Iniciando programador de tareas...");

  const scrapingJob = crearJob("scraping-diario", process.env.SCRAPING_INTERVAL_CRON || "0 7,12,17 * * 1-5", async () => {
    const { actualizaciones } = await ejecutarScrapingCompleto();
    if (actualizaciones.length > 0) {
      await procesarActualizaciones(actualizaciones);
      console.log(`[Scheduler] ${actualizaciones.length} actualizaciones procesadas`);
    }
  });

  const alertasJob = crearJob("procesar-alertas", "*/5 * * * *", async () => {
    await procesarAlertasPendientes();
  });

  const limpiezaJob = crearJob("limpieza-semanal", "0 3 * * 0", async () => {
    const treintaDiasAtras = new Date();
    treintaDiasAtras.setDate(treintaDiasAtras.getDate() - 30);

    await prisma.alert.deleteMany({
      where: {
        createdAt: { lt: treintaDiasAtras },
        leida: true,
      },
    });

    await prisma.scrapingLog.deleteMany({
      where: {
        createdAt: { lt: treintaDiasAtras },
      },
    });

    console.log("[Scheduler] Limpieza semanal completada");
  });

  scrapingJob.start();
  alertasJob.start();
  limpiezaJob.start();

  console.log("[Scheduler] Jobs programados:");
  jobs.forEach((j) => console.log(`  - ${j.name}: ${j.pattern} (America/Bogota)`));

  return () => {
    jobs.forEach((j) => j.running = false);
    scrapingJob.stop();
    alertasJob.stop();
    limpiezaJob.stop();
    console.log("[Scheduler] Detenido");
  };
}

export function obtenerEstadoJobs() {
  return jobs.map((j) => ({
    name: j.name,
    pattern: j.pattern,
    running: j.running,
  }));
}

export async function ejecutarScrapingManual(): Promise<{ actualizaciones: number; alertas: number }> {
  console.log("[Scheduler] Ejecutando scraping manual...");
  const { actualizaciones } = await ejecutarScrapingCompleto();
  const { procesados, alertasCreadas } = await procesarActualizaciones(actualizaciones);
  await procesarAlertasPendientes();
  return { actualizaciones: procesados, alertas: alertasCreadas };
}