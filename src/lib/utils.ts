import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import { es } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatearFecha(fecha: Date | string): string {
  const date = typeof fecha === "string" ? parseISO(fecha) : fecha;
  return format(date, "dd/MM/yyyy HH:mm", { locale: es });
}

export function formatearFechaCorta(fecha: Date | string): string {
  const date = typeof fecha === "string" ? parseISO(fecha) : fecha;
  return format(date, "dd/MM/yyyy", { locale: es });
}

export function formatearFechaRelativa(fecha: Date | string): string {
  const date = typeof fecha === "string" ? parseISO(fecha) : fecha;
  return formatDistanceToNow(date, { addSuffix: true, locale: es });
}

export function obtenerColorEstado(estado: string): string {
  const colores: Record<string, string> = {
    "EN TRAMITE": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    "EN CURSO": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    "SUSPENDIDO": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    "TERMINADO": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    "FINALIZADO": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    "ARCHIVADO": "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
    "EN EJECUCION": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    "EN SENTENCIA": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
    "EN APELACION": "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  };
  return colores[estado.toUpperCase()] || "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
}

export function obtenerIconoEstado(estado: string) {
  const iconos: Record<string, string> = {
    "EN TRAMITE": "Clock",
    "EN CURSO": "Play",
    "SUSPENDIDO": "PauseCircle",
    "TERMINADO": "CheckCircle2",
    "FINALIZADO": "CheckCircle2",
    "ARCHIVADO": "Archive",
    "EN EJECUCION": "Gavel",
    "EN SENTENCIA": "Scale",
    "EN APELACION": "ArrowUpRight",
  };
  return iconos[estado.toUpperCase()] || "FileText";
}