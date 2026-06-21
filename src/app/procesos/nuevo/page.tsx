"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Save, Loader2, Scale, Building2, Users, Gavel, Link2, AlertCircle } from "lucide-react";
import Link from "next/link";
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
});

type FormData = z.infer<typeof formSchema>;

const TIPOS_PROCESO = [
  "Civil", "Penal", "Laboral", "Administrativo", "Familia", "Constitucional", "Otros"
];

const ESTADOS_COMUNES = [
  "EN TRAMITE", "EN CURSO", "SUSPENDIDO", "TERMINADO", "FINALIZADO",
  "ARCHIVADO", "EN EJECUCION", "EN SENTENCIA", "EN APELACION", "OTRO"
];

export default function NuevoProceso() {
  const router = useRouter();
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
    },
  });

  const onSubmit = async (data: FormData) => {
    setGuardando(true);
    try {
      const res = await fetch("/api/procesos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, userId: "cmqmzk6e20000gc4oss26nh3w" }),
      });

      if (res.ok) {
        router.push("/procesos");
        router.refresh();
      } else {
        const error = await res.json();
        alert(error.error || "Error creando proceso");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/procesos"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Nuevo Proceso Judicial</h1>
            <p className="text-muted-foreground mt-1">Registre un nuevo proceso para seguimiento automático en la Rama Judicial</p>
          </div>
        </div>

        {/* Info Card */}
        <Card className="mb-6 border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Scale className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="font-medium">Seguimiento Automático</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  El sistema consultará automáticamente la Consulta Unificada y Publicaciones Procesales 
                  de la Rama Judicial 3 veces al día en días hábiles (7am, 12pm, 5pm).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Información del Proceso */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <Gavel className="h-5 w-5 text-blue-600 dark:text-blue-400" />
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
                  <div className="relative">
                    <Input
                      id="radicado"
                      placeholder="Ej: 11001400300120240012300"
                      {...form.register("radicado")}
                    />
                    {form.formState.errors.radicado && (
                      <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {form.formState.errors.radicado.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tipoProceso" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Tipo de Proceso
                  </Label>
                  <Select onValueChange={(value) => form.setValue("tipoProceso", value)} defaultValue={form.watch("tipoProceso")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione el tipo..." />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_PROCESO.map((tipo) => (
                        <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.tipoProceso && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.tipoProceso.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="juzgado" className="flex items-center gap-2">
                  <span className="text-red-500">*</span>
                  Juzgado
                </Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="juzgado"
                    placeholder="Ej: Juzgado 12 Civil del Circuito de Bogotá"
                    {...form.register("juzgado")}
                    className="pl-10"
                  />
                  {form.formState.errors.juzgado && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.juzgado.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="actor" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Actor
                  </Label>
                  <Input id="actor" placeholder="Nombre del actor" {...form.register("actor")} />
                  {form.formState.errors.actor && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.actor.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="demandado" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Demandado
                  </Label>
                  <Input id="demandado" placeholder="Nombre del demandado" {...form.register("demandado")} />
                  {form.formState.errors.demandado && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.demandado.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estadoActual" className="flex items-center gap-2">
                    <span className="text-red-500">*</span>
                    Estado Actual
                  </Label>
                  <Select onValueChange={(value) => form.setValue("estadoActual", value)} defaultValue={form.watch("estadoActual")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione el estado..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS_COMUNES.map((estado) => (
                        <SelectItem key={estado} value={estado}>{estado}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.estadoActual && (
                    <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {form.formState.errors.estadoActual.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="urlConsulta" className="flex items-center gap-2">
                    URL Consulta Unificada
                    <Link2 className="h-3 w-3 text-muted-foreground/50" />
                  </Label>
                  <div className="relative">
                    <Input
                      id="urlConsulta"
                      type="url"
                      placeholder="https://consulta.procesosjudiciales.ramajudicial.gov.co/..."
                      {...form.register("urlConsulta")}
                    />
                    {form.formState.errors.urlConsulta && (
                      <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {form.formState.errors.urlConsulta.message}
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">Opcional: enlace directo a la Consulta Unificada</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-4 pt-4 border-t">
            <Button type="button" variant="outline" asChild className="gap-2">
              <Link href="/procesos">
                <ArrowLeft className="h-4 w-4" />
                Cancelar
              </Link>
            </Button>
            <Button type="submit" disabled={guardando} className="gap-2 bg-primary hover:bg-primary/90">
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Guardar Proceso
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}