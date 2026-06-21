import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { procesarAlertasPendientes } from "@/lib/notifier";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const leida = searchParams.get("leida");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (leida !== null) where.leida = leida === "true";

    const [alertas, total, noLeidas] = await Promise.all([
      prisma.alert.findMany({
        where,
        include: {
          process: { select: { id: true, radicado: true, juzgado: true, tipoProceso: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.alert.count({ where }),
      prisma.alert.count({ where: { ...where, leida: false } }),
    ]);

    return NextResponse.json({
      alertas,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      noLeidas,
    });
  } catch (error) {
    console.error("Error GET /api/alertas:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { alertaIds } = await request.json();

    if (!alertaIds || !Array.isArray(alertaIds) || alertaIds.length === 0) {
      return NextResponse.json({ error: "IDs de alertas requeridos" }, { status: 400 });
    }

    await prisma.alert.updateMany({
      where: { id: { in: alertaIds } },
      data: { leida: true },
    });

    return NextResponse.json({ success: true, marcadas: alertaIds.length });
  } catch (error) {
    console.error("Error POST /api/alertas:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function PATCH() {
  try {
    const resultado = await procesarAlertasPendientes();
    return NextResponse.json({
      success: true,
      message: `${resultado.enviadas} alertas enviadas, ${resultado.fallidas} fallidas`,
      ...resultado,
    });
  } catch (error) {
    console.error("Error PATCH /api/alertas:", error);
    return NextResponse.json({ error: "Error procesando alertas" }, { status: 500 });
  }
}