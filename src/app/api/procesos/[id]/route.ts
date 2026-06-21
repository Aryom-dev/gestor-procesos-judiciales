import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const actualizarSchema = z.object({
  tipoProceso: z.string().optional(),
  juzgado: z.string().optional(),
  actor: z.string().optional(),
  demandado: z.string().optional(),
  estadoActual: z.string().optional(),
  urlConsulta: z.string().url().optional().nullable(),
  activo: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const proceso = await prisma.process.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, telegramChatId: true } },
        historial: { orderBy: { fechaCambio: "desc" }, take: 50 },
        alerts: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });

    if (!proceso) {
      return NextResponse.json({ error: "Proceso no encontrado" }, { status: 404 });
    }

    return NextResponse.json(proceso);
  } catch (error) {
    console.error("Error GET /api/procesos/[id]:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = actualizarSchema.parse(body);

    const procesoActual = await prisma.process.findUnique({ where: { id } });
    if (!procesoActual) {
      return NextResponse.json({ error: "Proceso no encontrado" }, { status: 404 });
    }

    const proceso = await prisma.process.update({
      where: { id },
      data,
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (data.estadoActual && data.estadoActual !== procesoActual.estadoActual) {
      await prisma.history.create({
        data: {
          processId: proceso.id,
          estadoAnterior: procesoActual.estadoActual,
          estadoNuevo: data.estadoActual,
          detalle: "Actualización manual de estado",
          fuente: "manual",
        },
      });
    }

    return NextResponse.json(proceso);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Datos inválidos", details: error.flatten() }, { status: 400 });
    }
    console.error("Error PUT /api/procesos/[id]:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.process.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error DELETE /api/procesos/[id]:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}