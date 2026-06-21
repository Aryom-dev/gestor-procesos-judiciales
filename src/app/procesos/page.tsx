"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Download,
  Scale,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import { formatearFechaCorta, obtenerColorEstado, cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface Proceso {
  id: string;
  radicado: string;
  tipoProceso: string;
  juzgado: string;
  actor: string;
  demandado: string;
  estadoActual: string;
  ultimaActividad: string | null;
  activo: boolean;
  user: { name: string | null; email: string };
  _count: { historial: number; alerts: number };
}

interface ProcesosResponse {
  procesos: Proceso[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export default function ProcesosList() {
  const [procesos, setProcesos] = useState<Proceso[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const cargarProcesos = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "20",
        search,
      });
      const res = await fetch(`/api/procesos?${params}`);
      if (res.ok) {
        const data: ProcesosResponse = await res.json();
        setProcesos(data.procesos);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      }
    } catch (error) {
      console.error("Error cargando procesos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProcesos();
  }, [page, search]);

  const handleDelete = async (id: string, radicado: string) => {
    if (!confirm(`¿Eliminar proceso ${radicado}?`)) return;
    try {
      const res = await fetch(`/api/procesos/${id}`, { method: "DELETE" });
      if (res.ok) {
        cargarProcesos();
      } else {
        alert("Error eliminando proceso");
      }
    } catch {
      alert("Error de conexión");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Procesos Judiciales</h1>
          <p className="text-muted-foreground mt-1">Gestione y haga seguimiento a sus procesos registrados</p>
        </div>
        <Button asChild>
          <Link href="/procesos/nuevo">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Proceso
          </Link>
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="border-muted">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por radicado, juzgado, actor, demandado..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filtros
              </Button>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{total} procesos</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border-muted">
        <CardContent className="pt-0">
          {loading ? (
            <div className="py-12 text-center">
              <div className="flex flex-col items-center gap-3">
                <div className="relative">
                  <div className="w-12 h-12 border-4 border-primary/20 rounded-full" />
                  <div className="absolute top-3 left-3 w-6 h-6 border-4 border-primary rounded-full animate-spin border-t-transparent" />
                </div>
                <p className="text-muted-foreground">Cargando procesos...</p>
              </div>
            </div>
          ) : procesos.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mb-4">
                <Scale className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-medium">No hay procesos registrados</h3>
              <p className="text-muted-foreground mt-1">Comience registrando su primer proceso judicial</p>
              <Button asChild className="mt-4">
                <Link href="/procesos/nuevo">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear primer proceso
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-muted bg-muted/30">
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Radicado</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Tipo</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Juzgado</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Actor vs Demandado</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Estado</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Última Actividad</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Historial</TableHead>
                      <TableHead className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3 text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {procesos.map((proceso) => (
                      <TableRow key={proceso.id} className="hover:bg-muted/50 transition-colors border-b border-muted/50 last:border-0">
                        <TableCell className="font-mono font-medium text-sm px-4 py-3">{proceso.radicado}</TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge variant="outline" className="text-xs capitalize">{proceso.tipoProceso.toLowerCase()}</Badge>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm px-4 py-3">{proceso.juzgado}</TableCell>
                        <TableCell className="max-w-xs truncate text-sm px-4 py-3">
                          <div className="font-medium">{proceso.actor}</div>
                          <div className="text-xs text-muted-foreground">vs {proceso.demandado}</div>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge className={cn("text-xs", obtenerColorEstado(proceso.estadoActual))}>
                            {proceso.estadoActual}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm text-muted-foreground">
                          {proceso.ultimaActividad ? formatearFechaCorta(proceso.ultimaActividad) : "—"}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm">
                          <Badge variant="outline" className="text-xs">
                            {proceso._count.historial} cambios
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Abrir menú</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem asChild>
                                <Link href={`/procesos/${proceso.id}`} className="flex items-center gap-2">
                                  <Eye className="h-4 w-4" />
                                  Ver detalle
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/procesos/${proceso.id}/editar`} className="flex items-center gap-2">
                                  <Edit className="h-4 w-4" />
                                  Editar
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => handleDelete(proceso.id, proceso.radicado)}
                                className="text-destructive focus:text-destructive flex items-center gap-2"
                              >
                                <Trash2 className="h-4 w-4" />
                                Eliminar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-muted">
                  <p className="text-sm text-muted-foreground">
                    Mostrando página {page} de {totalPages} — {total} procesos totales
                  </p>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setPage(p => Math.max(1, p - 1))} 
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Anterior
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                      disabled={page === totalPages}
                    >
                      Siguiente
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}