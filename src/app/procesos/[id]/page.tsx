"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft, Edit, RefreshCw, Scale, Gavel, Building2, Users, Clock, AlertTriangle, Bell, Mail, MessageSquare,
  ChevronRight, ExternalLink, Trash2, MoreHorizontal, AlertCircle, CheckCircle2, FileText,
} from "lucide-react";
import { formatearFecha, formatearFechaCorta, formatearFechaRelativa, obtenerColorEstado, cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface HistoryEntry {
  id: string;
  fechaCambio: string;
  estadoAnterior: string | null;
  estadoNuevo: string;
  detalle: string | null;
  fuente: string;
}

interface AlertEntry {
  id: string;
  tipo: string;
  mensaje: string;
  leida: boolean;
  createdAt: string;
}

interface ProcesoDetalle {
  id: string;
  radicado: string;
  tipoProceso: string;
  juzgado: string;
  actor: string;
  demandado: string;
  estadoActual: string;
  ultimaActividad: string | null;
  urlConsulta: string | null;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
  historial: HistoryEntry[];
  alerts: AlertEntry[];
  user: { id: string; name: string | null; email: string; telegramChatId: string | null };
}

export default function ProcesoDetalle() {
  const params = useParams();
  const id = params.id as string;
  const [proceso, setProceso] = useState<ProcesoDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);

  const cargarProceso = async () => {
    try {
      const res = await fetch(`/api/procesos/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProceso(data);
      }
    } catch (error) {
      console.error("Error cargando proceso:", error);
    } finally {
      setLoading(false);
    }
  };

  const ejecutarScraping = async () => {
    setScraping(true);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ radicados: [proceso?.radicado] }),
      });
      const json = await res.json();
      alert(json.message);
      cargarProceso();
    } catch {
      alert("Error ejecutando scraping");
    } finally {
      setScraping(false);
    }
  };

  const toggleActivo = async () => {
    if (!proceso) return;
    try {
      await fetch(`/api/procesos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: !proceso.activo }),
      });
      cargarProceso();
    } catch {
      alert("Error actualizando estado");
    }
  };

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar proceso ${proceso?.radicado}? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await fetch(`/api/procesos/${id}`, { method: "DELETE" });
      if (res.ok) {
        window.location.href = "/procesos";
      } else {
        alert("Error eliminando proceso");
      }
    } catch {
      alert("Error de conexión");
    }
  };

  useEffect(() => {
    cargarProceso();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary/20 rounded-full" />
            <div className="absolute top-4 left-4 w-8 h-8 border-4 border-primary rounded-full animate-spin border-t-transparent" />
          </div>
          <p className="text-muted-foreground">Cargando proceso...</p>
        </div>
      </div>
    );
  }

  if (!proceso) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-2xl flex items-center justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold">Proceso no encontrado</h2>
          <p className="text-muted-foreground mt-2">El proceso que buscas no existe o ha sido eliminado</p>
          <Button asChild className="mt-6">
            <Link href="/procesos">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver a la lista
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/procesos"><ArrowLeft className="h-5 w-5" /></Link>
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold tracking-tight font-mono">{proceso.radicado}</h1>
                <Badge variant={proceso.activo ? "default" : "secondary"} className="gap-1">
                  {proceso.activo && <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span></span>}
                  {proceso.activo ? "Activo" : "Inactivo"}
                </Badge>
              </div>
              <p className="text-muted-foreground">{proceso.tipoProceso} · {proceso.juzgado}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={ejecutarScraping} disabled={scraping} variant="outline" size="icon">
              <RefreshCw className={`h-4 w-4 ${scraping ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="outline" onClick={toggleActivo} className="gap-2">
              {proceso.activo ? "Desactivar" : "Activar"}
            </Button>
            <Button asChild variant="outline" className="gap-2">
              <Link href={`/procesos/${id}/editar`}>
                <Edit className="h-4 w-4" />
                Editar
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive">
                  <MoreHorizontal className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleDelete} className="text-destructive focus:text-destructive flex items-center gap-2">
                  <Trash2 className="h-4 w-4" />
                  Eliminar proceso
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card className="border-l-4 border-primary">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Estado Actual</CardTitle>
              <Scale className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={cn("inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium", obtenerColorEstado(proceso.estadoActual))}>
                <CheckCircle2 className="h-4 w-4" />
                {proceso.estadoActual}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Juzgado</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">{proceso.juzgado}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Partes</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">{proceso.actor}</p>
              <p className="text-sm text-muted-foreground">vs {proceso.demandado}</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-orange-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Última Actividad</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">
                {proceso.ultimaActividad ? formatearFechaCorta(proceso.ultimaActividad) : "Sin registro"}
              </p>
              {proceso.ultimaActividad && (
                <p className="text-xs text-muted-foreground mt-1">{formatearFechaRelativa(proceso.ultimaActividad)}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* URL Consulta Unificada */}
        {proceso.urlConsulta && (
          <Card className="mb-6 border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Gavel className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Consulta Unificada Disponible</p>
                    <p className="text-sm text-muted-foreground">Acceda directamente al proceso en la Rama Judicial</p>
                  </div>
                </div>
                <a 
                  href={proceso.urlConsulta} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex items-center gap-2 text-primary hover:underline font-medium"
                >
                  Ver en Rama Judicial
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="historial" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="historial" className="gap-2">
              <FileText className="h-4 w-4" />
              Historial ({proceso.historial.length})
            </TabsTrigger>
            <TabsTrigger value="alertas" className="gap-2">
              <Bell className="h-4 w-4" />
              Alertas ({proceso.alerts.filter(a => !a.leida).length} nuevas)
            </TabsTrigger>
          </TabsList>

          {/* Historial */}
          <TabsContent value="historial">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Historial de Cambios</CardTitle>
                  <CardDescription>Línea de tiempo completa de cambios de estado</CardDescription>
                </div>
                <Badge variant="outline" className="text-xs">{proceso.historial.length} cambios</Badge>
              </CardHeader>
              <CardContent className="pt-0">
                {proceso.historial.length === 0 ? (
                  <div className="py-12 text-center">
                    <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                    <p className="text-muted-foreground">Sin historial de cambios</p>
                    <p className="text-sm text-muted-foreground/70 mt-1">Los cambios de estado aparecerán aquí automáticamente</p>
                  </div>
                ) : (
                  <div className="space-y-0">
                    {proceso.historial.map((h, index) => (
                      <div key={h.id} className={cn("flex items-start gap-4 p-4 border-b last:border-0 hover:bg-muted/30 transition-colors", index === 0 && "bg-primary/5")}>
                        {/* Timeline indicator */}
                        <div className="flex flex-col items-center relative">
                          <div className={cn("w-3 h-3 rounded-full border-2 flex-shrink-0", index === 0 ? "bg-primary border-primary" : "bg-muted border-muted")} />
                          {index < proceso.historial.length - 1 && (
                            <div className="w-0.5 h-full bg-muted mt-1 ml-1.5" />
                          )}
                        </div>
                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-mono text-muted-foreground">{formatearFecha(h.fechaCambio)}</span>
                            <Badge variant="outline" className="text-xs capitalize">{h.fuente.replace("-", " ")}</Badge>
                          </div>
                          <div className="flex items-center gap-2 mb-1">
                            {h.estadoAnterior && (
                              <span className={cn("px-2 py-0.5 rounded text-xs font-medium", obtenerColorEstado(h.estadoAnterior))}>
                                {h.estadoAnterior}
                              </span>
                            )}
                            {h.estadoAnterior && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                            <span className={cn("px-2 py-0.5 rounded text-xs font-medium", obtenerColorEstado(h.estadoNuevo))}>
                              {h.estadoNuevo}
                            </span>
                          </div>
                          {h.detalle && (
                            <p className="text-sm text-muted-foreground">{h.detalle}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alertas */}
          <TabsContent value="alertas">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Alertas Generadas</CardTitle>
                  <CardDescription>Notificaciones por cambios en el proceso</CardDescription>
                </div>
                <Badge variant="outline" className="text-xs">
                  {proceso.alerts.filter(a => !a.leida).length} sin leer
                </Badge>
              </CardHeader>
              <CardContent className="pt-0">
                {proceso.alerts.length === 0 ? (
                  <div className="py-12 text-center">
                    <Bell className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                    <p className="text-muted-foreground">Sin alertas generadas</p>
                    <p className="text-sm text-muted-foreground/70 mt-1">Las alertas aparecerán cuando se detecten novedades</p>
                  </div>
                ) : (
                  <div className="space-y-0">
                    {proceso.alerts.map((alerta) => (
                      <div key={alerta.id} className={cn("flex items-start gap-4 p-4 border-b last:border-0 hover:bg-muted/30 transition-colors", !alerta.leida && "bg-primary/5 border-l-2 border-primary")}>
                        <div className="flex-shrink-0 mt-1">
                          <div className={cn("w-2 h-2 rounded-full", alerta.leida ? "bg-muted" : "bg-primary animate-pulse")} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={alerta.tipo === "email" ? "default" : "secondary"} className="text-xs gap-1">
                              {alerta.tipo === "email" ? <Mail className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                              {alerta.tipo.toUpperCase()}
                            </Badge>
                            <Badge variant={alerta.leida ? "outline" : "default"} className="text-xs">
                              {alerta.leida ? "Leída" : "Nueva"}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{formatearFecha(alerta.createdAt)}</span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap text-muted-foreground/90">{alerta.mensaje}</p>
                        </div>
                        {!alerta.leida && (
                          <Button variant="ghost" size="sm" onClick={async () => {
                            try {
                              await fetch("/api/alertas", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ alertaIds: [alerta.id] }),
                              });
                              cargarProceso();
                            } catch {}
                          }}>
                            Marcar leída
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}