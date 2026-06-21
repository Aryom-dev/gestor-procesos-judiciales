import { NextRequest, NextResponse } from "next/server";
import { ejecutarScrapingCompleto, procesarActualizaciones } from "@/lib/scraper";
import { scrapeConsultaUnificada } from "@/lib/scraper/consulta-unificada";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { radicados } = body;

    console.log("[API Scrape] Iniciando scraping manual...");

    let actualizaciones: Awaited<ReturnType<typeof ejecutarScrapingCompleto>>["actualizaciones"] = [];
    let logs: Awaited<ReturnType<typeof ejecutarScrapingCompleto>>["logs"] = [];

    if (radicados && radicados.length > 0) {
      const resultado = await scrapeConsultaUnificada(radicados);
      // Convertir resultado de scrapeConsultaUnificada al formato esperado
      for (const proc of resultado.procesos) {
        actualizaciones.push({
          radicado: proc.radicado,
          estadoAnterior: "",
          estadoNuevo: proc.estado,
          detalle: proc.ultimaActividad,
          fuente: "consulta-unificada",
          fechaCambio: new Date(),
        });
      }
      logs.push({
        tipo: "consulta-unificada",
        revisados: resultado.procesos.length,
        cambios: 0,
        errores: resultado.errores,
        duracionMs: 0,
      });
    } else {
      const resultado = await ejecutarScrapingCompleto();
      actualizaciones = resultado.actualizaciones;
      logs = resultado.logs;
    }

    if (actualizaciones.length > 0) {
      const { procesados, alertasCreadas } = await procesarActualizaciones(actualizaciones);
      return NextResponse.json({
        success: true,
        message: `Scraping completado: ${procesados} procesos actualizados, ${alertasCreadas} alertas generadas`,
        actualizaciones,
        alertas: alertasCreadas,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Scraping completado sin cambios detectados",
      actualizaciones: [],
      alertas: 0,
    });
  } catch (error) {
    console.error("Error POST /api/scrape:", error);
    return NextResponse.json(
      { error: "Error en scraping", details: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { ejecutarScrapingManual } = await import("@/lib/scheduler");
    const { actualizaciones, alertas } = await ejecutarScrapingManual();

    return NextResponse.json({
      success: true,
      message: `Scraping manual completado: ${actualizaciones} actualizaciones, ${alertas} alertas`,
      actualizaciones,
      alertas,
    });
  } catch (error) {
    console.error("Error GET /api/scrape:", error);
    return NextResponse.json(
      { error: "Error en scraping manual", details: error instanceof Error ? error.message : "Error desconocido" },
      { status: 500 }
    );
  }
}