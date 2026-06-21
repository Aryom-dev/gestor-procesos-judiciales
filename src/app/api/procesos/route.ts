import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const procesoSchema = z.object({
  radicado: z.string().min(1, "Radicado requerido"),
  tipoProceso: z.string().min(1, "Tipo de proceso requerido"),
  juzgado: z.string().min(1, "Juzgado requerido"),
  actor: z.string().min(1, "Actor requerido"),
  demandado: z.string().min(1, "Demandado requerido"),
  estadoActual: z.string().min(1, "Estado actual requerido"),
  urlConsulta: z.string().url().optional().or(z.literal("")),
  userId: z.string().min(1, "Usuario requerido"),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const activo = searchParams.get("activo");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";

    const where: Record<string, unknown> = {};

    if (userId) where.userId = userId;
    if (activo !== null) where.activo = activo === "true";

    if (search) {
      where.OR = [
        { radicado: { contains: search, mode: "insensitive" } },
        { juzgado: { contains: search, mode: "insensitive" } },
        { actor: { contains: search, mode: "insensitive" } },
        { demandado: { contains: search, mode: "insensitive" } },
      ];
    }

    const [procesos, total] = await Promise.all([
      prisma.process.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { historial: true, alerts: true } },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.process.count({ where }),
    ]);

    return NextResponse.json({
      procesos,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error GET /api/procesos:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = procesoSchema.parse(body);

    const existe = await prisma.process.findUnique({ where: { radicado: data.radicado } });
    if (existe) {
      return NextResponse.json({ error: "Ya existe un proceso con este radicado" }, { status: 400 });
    }

    const proceso = await prisma.process.create({
      data: {
        radicado: data.radicado,
        tipoProceso: data.tipoProceso,
        juzgado: data.juzgado,
        actor: data.actor,
        demandado: data.demandado,
        estadoActual: data.estadoActual,
        urlConsulta: data.urlConsulta || null,
        userId: data.userId,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    await prisma.history.create({
      data: {
        processId: proceso.id,
        estadoAnterior: null,
        estadoNuevo: data.estadoActual,
        detalle: "Proceso creado manualmente",
        fuente: "manual",
      },
    });

    return NextResponse.json(proceso, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Datos inválidos", details: error.flatten() }, { status: 400 });
    }
    console.error("Error POST /api/procesos:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}