"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Scale,
  AlertTriangle,
  Clock,
  RefreshCw,
  Plus,
  Search,
  Download,
  Settings,
  Bell,
  Mail,
  MessageSquare,
  TrendingUp,
  FileText,
  Gavel,
  Users,
  Activity,
  BarChart3,
} from "lucide-react";
import { formatearFecha, formatearFechaCorta, formatearFechaRelativa, obtenerColorEstado, cn } from "@/lib/utils";

interface DashboardData {
  estadisticas: {
    totalProcesos: number;
    procesosActivos: number;
    alertasNoLeidas: number;
  };
  ultimosCambios: Array<{
    id: string;
    fechaCambio: string;
    estadoAnterior: string | null;
    estadoNuevo: string;
    detalle: string | null;
    fuente: string;
    process: { radicado: string; juzgado: string; tipoProceso: string };
  }>;
  scrapingLogs: Array<{
    tipo: string;
    estado: string;
    procesosRevisados: number;
    procesosConCambios: number;
    duracionMs: number;
    createdAt: string;
  }>;
  procesosPorEstado: Array<{ estado: string; cantidad: number }>;
  procesosPorTipo: Array<{ tipo: string; cantidad: number }>;
  scheduler: Array<{ name: string; pattern: string; running: boolean }>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [ejecutando, setEjecutando] = useState(false);

  const cargarDatos = async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (error) {
      console.error("Error cargando dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const ejecutarScraping = async () => {
    setEjecutando(true);
    try {
      const res = await fetch("/api/scrape", { method: "POST" });
      const json = await res.json();
      alert(json.message);
      cargarDatos();
    } catch (error) {
      alert("Error ejecutando scraping");
    } finally {
      setEjecutando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    const interval = setInterval(cargarDatos, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary/20 rounded-full" />
            <div className="absolute top-4 left-4 w-8 h-8 border-4 border-primary rounded-full animate-spin border-t-transparent" />
          </div>
          <p className="text-muted-foreground">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Total Procesos",
      value: data?.estadisticas.totalProcesos || 0,
      icon: FileText,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400",
      description: "Registrados en el sistema",
    },
    {
      title: "Procesos Activos",
      value: data?.estadisticas.procesosActivos || 0,
      icon: Activity,
      color: "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400",
      description: "En seguimiento automático",
    },
    {
      title: "Alertas Pendientes",
      value: data?.estadisticas.alertasNoLeidas || 0,
      icon: Bell,
      color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400",
      description: "Sin leer",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Seguimiento automático de estados procesales en la Rama Judicial Colombiana</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={ejecutando}>
            <RefreshCw className={`h-4 w-4 mr-2 ${ejecutando ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
          <Button asChild>
            <Link href="/procesos/nuevo">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Proceso
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title} className="overflow-hidden transition-shadow hover:shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                </div>
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="cambios" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="cambios">
            <FileText className="h-4 w-4 mr-2" />
            Últimos Cambios
          </TabsTrigger>
          <TabsTrigger value="logs">
            <BarChart3 className="h-4 w-4 mr-2" />
            Logs Scraping
          </TabsTrigger>
          <TabsTrigger value="scheduler">
            <Settings className="h-4 w-4 mr-2" />
            Scheduler
          </TabsTrigger>
          <TabsTrigger value="stats">
            <TrendingUp className="h-4 w-4 mr-2" />
            Estadísticas
          </TabsTrigger>
        </TabsList>

        {/* Últimos Cambios */}
        <TabsContent value="cambios" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Historial de Cambios Recientes</CardTitle>
              <Badge variant="outline" className="text-xs">
                {data?.ultimosCambios.length || 0} cambios
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              {data?.ultimosCambios.length === 0 ? (
                <div className="py-12 text-center">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">No hay cambios recientes</p>
                  <p className="text-sm text-muted-foreground/70 mt-1">Los cambios aparecerán aquí cuando se detecten novedades</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-muted">
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Radicado</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Juzgado</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tipo</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Cambio de Estado</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Detalle</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Fuente</TableHead>
                        <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Fecha</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data?.ultimosCambios.map((cambio) => (
                        <TableRow key={cambio.id} className="hover:bg-muted/50 transition-colors">
                          <TableCell className="font-mono font-medium text-sm">{cambio.process.radicado}</TableCell>
                          <TableCell className="max-w-xs truncate text-sm">{cambio.process.juzgado}</TableCell>
                          <TableCell className="text-sm">
                            <Badge variant="outline" className="text-xs">{cambio.process.tipoProceso}</Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            <div className="flex items-center gap-2">
                              {cambio.estadoAnterior && (
                                <span className={cn("px-2 py-0.5 rounded text-xs font-medium", obtenerColorEstado(cambio.estadoAnterior))}>
                                  {cambio.estadoAnterior}
                                </span>
                              )}
                              {cambio.estadoAnterior && <span className="text-muted-foreground">→</span>}
                              <span className={cn("px-2 py-0.5 rounded text-xs font-medium", obtenerColorEstado(cambio.estadoNuevo))}>
                                {cambio.estadoNuevo}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs truncate text-sm text-muted-foreground">{cambio.detalle || "—"}</TableCell>
                          <TableCell className="text-sm">
                            <Badge variant="outline" className="text-xs capitalize">{cambio.fuente.replace("-", " ")}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatearFecha(cambio.fechaCambio)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Logs Scraping */}
        <TabsContent value="logs">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Logs de Ejecución de Scraping</CardTitle>
              <Badge variant="outline" className="text-xs">
                {data?.scrapingLogs.length || 0} ejecuciones
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-muted">
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tipo</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Estado</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Revisados</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Con Cambios</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Duración</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.scrapingLogs.map((log) => (
                      <TableRow key={log.createdAt} className="hover:bg-muted/50">
                        <TableCell className="text-sm">
                          <Badge variant="outline" className="text-xs capitalize">{log.tipo.replace("-", " ")}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          <Badge
                            variant={
                              log.estado === "success" ? "default" : log.estado === "partial" ? "secondary" : "destructive"
                            }
                            className="text-xs"
                          >
                            {log.estado === "success" ? "✓ Exitoso" : log.estado === "partial" ? "⚠ Parcial" : "✗ Error"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm font-mono">{log.procesosRevisados}</TableCell>
                        <TableCell className="text-sm font-mono text-green-600">{log.procesosConCambios}</TableCell>
                        <TableCell className="text-sm font-mono">{(log.duracionMs / 1000).toFixed(1)}s</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatearFecha(log.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scheduler */}
        <TabsContent value="scheduler">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Programador de Tareas</CardTitle>
              <Badge variant="outline" className="text-xs">
                {data?.scheduler.length || 0} jobs
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {data?.scheduler.map((job) => (
                  <div key={job.name} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Activity className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{job.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{job.pattern}</p>
                      </div>
                    </div>
                    <Badge variant={job.running ? "default" : "outline"} className="gap-1">
                      {job.running && <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span></span>}
                      {job.running ? "Ejecutándose" : "Esperando"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Estadísticas */}
        <TabsContent value="stats">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Procesos por Estado</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data?.procesosPorEstado.map((item) => (
                    <div key={item.estado} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={cn("px-2 py-1 rounded text-xs font-medium", obtenerColorEstado(item.estado))}>
                          {item.estado}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary rounded-full transition-all duration-500" 
                            style={{ width: `${data?.procesosPorEstado && data.procesosPorEstado.length > 0 ? (item.cantidad / Math.max(...data.procesosPorEstado.map(p => p.cantidad))) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="text-sm font-mono text-muted-foreground w-10 text-right">{item.cantidad}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Procesos por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data?.procesosPorTipo.map((item) => (
                    <div key={item.tipo} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-muted rounded-lg">
                          <Gavel className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <span className="text-sm font-medium">{item.tipo}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">{item.cantidad}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}