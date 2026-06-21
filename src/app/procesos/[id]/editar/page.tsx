"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, Loader2, Gavel, Building2, Users, AlertCircle } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  radicado: z.string().min(1, "El número de radicado es obligatorio"),
  tipoProceso: z.string().min(1, "Seleccione el tipo de proceso"),
  juzgado: z.string().min(1, "El juzgado es obligatorio"),
  actor: z.string().min(1, "El actor es obligatorio"),
  demandado: z.string().min(1, "El demandado es obligatorio"),
  estadoActual: z.string().min(1, "El estado actual es obligatorio"),
  urlConsulta: z.string().url("URL inválida").optional().or(z.literal("")),
  activo: z.boolean(),
});

type FormData = z.infer<typeof formSchema>;

const TIPOS_PROCESO = ["Civil", "Penal", "Laboral", "Administrativo", "Familia", "Constitucional", "Otros"];
const ESTADOS_COMUNES = [
  "EN TRAMITE", "EN CURSO", "SUSPENDIDO", "TERMINADO", "FINALIZADO",
  "ARCHIVADO", "EN EJECUCION", "EN SENTENCIA", "EN APELACION", "OTRO"
];

interface ProcesoData {
  id: string;
  radicado: string;
  tipoProceso: string;
  juzgado: string;
  actor: string;
  demandado: string;
  estadoActual: string;
  urlConsulta: string | null;
  activo: boolean;
}

export default function EditarProceso() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      radicado: "",
      tipoProceso: "",
      juzgado: "",
      actor: "",
      demandado: "",
      estadoActual: "",
      urlConsulta: "",
      activo: true,
    },
  });

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`/api/procesos/${id}`);
        if (res.ok) {
          const data: ProcesoData = await res.json();
          form.reset({
            radicado: data.radicado,
            tipoProceso: data.tipoProceso,
            juzgado: data.juzgado,
            actor: data.actor,
            demandado: data.demandado,
            estadoActual: data.estadoActual,
            urlConsulta: data.urlConsulta || "",
            activo: data.activo,
          });
        }
      } catch (error) {
        console.error("Error cargando proceso:", error);
      } finally {
        setLoading(false);
      }
    };
    cargar();
  }, [id, form]);

  const onSubmit = async (data: FormData) => {
    setGuardando(true);
    try {
      const res = await fetch(`/api/procesos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        router.push(`/procesos/${id}`);
        router.refresh();
      } else {
        const error = await res.json();
        alert(error.error || "Error actualizando proceso");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setGuardando(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-primary/20 rounded-full" />
            <div className="absolute top-3 left-3 w-6 h-6 border-4 border-primary rounded-full animate-spin border-t-transparent" />
          </div>
          <p className="text-muted-foreground">Cargando proceso...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/procesos/${id}`}><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Editar Proceso</h1>
            <p className="text-muted-foreground mt-1">Modifique la información del proceso judicial</p>
          </div>
        </div>

        {/* Info Card */}
        <Card className="mb-6 border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Gavel className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="font-medium">Edición de Proceso</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Los cambios se guardarán y se registrarán en el historial del proceso.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Building2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle>Información del Proceso</CardTitle>
                  <CardDescription>Datos principales del proceso judicial</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="radicado" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Número de Radicado
                  </Label>
                  <Input id="radicado" {...form.register("radicado")} />
                  {form.formState.errors.radicado && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.radicado.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tipoProceso" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Tipo de Proceso
                  </Label>
                  <Select onValueChange={(value) => form.setValue("tipoProceso", value)} defaultValue={form.watch("tipoProceso")}>
                    <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                    <SelectContent>
                      {TIPOS_PROCESO.map((tipo) => (
                        <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="juzgado" className="flex items-center gap-2">
                  <span className="text-red-500">*</span>
                  Juzgado
                </Label>
                <Input id="juzgado" {...form.register("juzgado")} />
                {form.formState.errors.juzgado && (
                  <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    {form.formState.errors.juzgado.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="actor">Actor *</Label>
                  <Input id="actor" {...form.register("actor")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="demandado">Demandado *</Label>
                  <Input id="demandado" {...form.register("demandado")} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estadoActual" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Estado Actual
                  </Label>
                  <Select onValueChange={(value) => form.setValue("estadoActual", value)} defaultValue={form.watch("estadoActual")}>
                    <SelectTrigger><SelectValue placeholder="Seleccione..." /></SelectTrigger>
                    <SelectContent>
                      {ESTADOS_COMUNES.map((estado) => (
                        <SelectItem key={estado} value={estado}>{estado}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="urlConsulta">URL Consulta Unificada</Label>
                  <Input id="urlConsulta" type="url" {...form.register("urlConsulta")} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="activo"
                  {...form.register("activo")}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="activo" className="cursor-pointer">Proceso activo (en seguimiento automático)</Label>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 pt-4 border-t">
            <Button type="button" variant="outline" asChild>
              <Link href={`/procesos/${id}`}><ArrowLeft className="h-4 w-4 mr-2" /> Cancelar</Link>
            </Button>
            <Button type="submit" disabled={guardando} className="gap-2">
              {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              {guardando ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}