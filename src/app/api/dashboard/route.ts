import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obtenerEstadoJobs } from "@/lib/scheduler";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    const where = userId ? { userId } : {};

    const [
      totalProcesos,
      procesosActivos,
      alertasNoLeidas,
      ultimosCambios,
      scrapingLogs,
      procesosPorEstado,
      procesosPorTipo,
    ] = await Promise.all([
      prisma.process.count({ where }),
      prisma.process.count({ where: { ...where, activo: true } }),
      prisma.alert.count({ where: { ...where, leida: false } }),
      prisma.history.findMany({
        where: { process: { userId: userId || undefined } },
        include: { process: { select: { radicado: true, juzgado: true, tipoProceso: true } } },
        orderBy: { fechaCambio: "desc" },
        take: 10,
      }),
      prisma.scrapingLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.process.groupBy({
        by: ["estadoActual"],
        where,
        _count: { estadoActual: true },
      }),
      prisma.process.groupBy({
        by: ["tipoProceso"],
        where,
        _count: { tipoProceso: true },
      }),
    ]);

    const jobs = obtenerEstadoJobs();

    return NextResponse.json({
      estadisticas: {
        totalProcesos,
        procesosActivos,
        alertasNoLeidas,
      },
      ultimosCambios,
      scrapingLogs,
      procesosPorEstado: procesosPorEstado.map((p: { estadoActual: string; _count: { estadoActual: number } }) => ({
        estado: p.estadoActual,
        cantidad: p._count.estadoActual,
      })),
      procesosPorTipo: procesosPorTipo.map((p: { tipoProceso: string; _count: { tipoProceso: number } }) => ({
        tipo: p.tipoProceso,
        cantidad: p._count.tipoProceso,
      })),
      scheduler: jobs,
    });
  } catch (error) {
    console.error("Error GET /api/dashboard:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}