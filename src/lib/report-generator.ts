// src/lib/report-generator.ts
// Orquestador de informes — prepara datos consolidados para PDF, Excel y vista previa

import { analizarConIA, type AnalisisIA } from './ai-analyzer';

/* ══════════════════════════════════════════════════════════════════
   TIPOS
   ══════════════════════════════════════════════════════════════════ */

export interface FiltrosInforme {
  plantaId: string;
  fechaDesde: string;
  fechaHasta: string;
  tipo: 'fusibles' | 'campana';
  tecnico?: string;
}

export interface EstadisticasInforme {
  totalMeds: number;
  normales: number;
  alertas: number;
  criticos: number;
  salud: number;
  iMedia: number;
  iMin: number;
  iMax: number;
  totalFallas: number;
  fallasActivas: number;
  fallasResueltas: number;
  stringsAfectados: number;
  conRecurrencia: number;
}

export interface ResumenCBInforme {
  equipo: string;
  nStrings: number;
  iMedia: number;
  iMin: number;
  iMax: number;
  desvGlobalPct: number;
  nAlertas: number;
  nCriticos: number;
}

export interface StringProblemaInforme {
  equipo: string;
  stringId: string;
  amperios: number;
  promedioCaja: number;
  desvPct: number;
  diagnostico: string;
}

export interface RecurrenciaInforme {
  ubicacion: string;
  nFallas: number;
  categoria: string;
  primeraFalla: string;
  ultimaFalla: string;
  mtbfDias: number | null;
}

export interface TopCBInforme {
  inversor: string;
  caja: string;
  nFallas: number;
  stringsAfectados: number;
  pctTotal: number;
}

export interface DatosInforme {
  planta: any;
  mediciones: any[];
  fallas: any[];
  resumenCB: ResumenCBInforme[];
  stringsProblema: StringProblemaInforme[];
  recurrencia: RecurrenciaInforme[];
  topCB: TopCBInforme[];
  estadisticas: EstadisticasInforme;
  analisisIA: AnalisisIA | null;
  periodoStr: string;
  filtros: FiltrosInforme;
  fechaGeneracion: string;
  periodo?: { desde: string; hasta: string };
}

/* ══════════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════════ */

function cs(obj: any, key: string): string {
  const v = obj?.[key];
  return typeof v === 'string' ? v : '';
}

function cn(obj: any, key: string): number | null {
  const v = obj?.[key];
  return typeof v === 'number' ? v : null;
}

function redondear(val: number, dec: number = 2): number {
  const f = 10 ** dec;
  return Math.round(val * f) / f;
}

function promedio(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((s, v) => s + v, 0) / nums.length;
}

function formatearPeriodo(desde: string, hasta: string): string {
  const fmt = (d: string) => {
    if (!d || d === '-') return '-';
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    return `${String(dt.getDate()).padStart(2, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${dt.getFullYear()}`;
  };
  if (desde === hasta) return fmt(desde);
  return `${fmt(desde)} a ${fmt(hasta)}`;
}

function esCritico(diagnostico: string): boolean {
  const n = diagnostico.toUpperCase().replace(/Í/g, 'I').replace(/É/g, 'E');
  return n.includes('CRITICO') || n.includes('OC (0A)') || n.includes('SOBRE-CORRIENTE');
}

/* ══════════════════════════════════════════════════════════════════
   NORMALIZACION DE DATOS
   ══════════════════════════════════════════════════════════════════ */

/** Normaliza mediciones del API al formato que esperan las funciones de calculo */
function normalizarMediciones(meds: any[]): any[] {
  // Calcular promedio por CB para diagnosticos
  const porCB: Record<string, number[]> = {};
  meds.forEach((m) => {
    const cb = m.cb || m.caja || '';
    const amp = typeof m.amperios === 'number' ? m.amperios : typeof m.isc === 'number' ? m.isc : null;
    if (cb && amp !== null) {
      if (!porCB[cb]) porCB[cb] = [];
      porCB[cb].push(amp);
    }
  });
  const promCB: Record<string, number> = {};
  Object.entries(porCB).forEach(([cb, amps]) => {
    promCB[cb] = promedio(amps);
  });

  return meds.map((m) => {
    const cb = m.cb || m.caja || '';
    const inv = m.inversor || '';
    const amp = typeof m.amperios === 'number' ? m.amperios : typeof m.isc === 'number' ? m.isc : null;
    const prom = promCB[cb] || 0;

    // Calcular diagnostico basado en desviacion del promedio del CB
    let diagnostico = 'Normal';
    if (amp !== null && prom > 0) {
      const desvPct = ((amp - prom) / prom) * 100;
      if (desvPct <= -20 || amp === 0) {
        diagnostico = 'CRITICO - OC (0A)';
      } else if (desvPct <= -10) {
        diagnostico = 'ALERTA - Bajo rendimiento';
      } else if (desvPct >= 15) {
        diagnostico = 'ALERTA - Posible sobrecorriente';
      }
    }

    return {
      ...m,
      equipo: inv && cb ? `${inv}>${cb}` : (cb || inv || m.equipo || 'Desconocido'),
      caja: cb || m.caja || '',
      diagnostico: m.diagnostico || diagnostico,
    };
  });
}

/** Normaliza fallas del API al formato que esperan las funciones de calculo */
function normalizarFallas(fls: any[]): any[] {
  return fls.map((f) => ({
    ...f,
    caja: f.cb || f.caja || '',
    string: f.string || f.string_id || f.stringId || '',
    resuelta: (f.estado || '').toLowerCase() === 'resuelta',
  }));
}

/* ══════════════════════════════════════════════════════════════════
   CALCULOS ESTADISTICOS
   ══════════════════════════════════════════════════════════════════ */

function calcularEstadisticas(mediciones: any[], fallas: any[]): EstadisticasInforme {
  // Mediciones
  const amps = mediciones.map((m) => cn(m, 'amperios')).filter((a): a is number => a !== null);
  const diagnosticos = mediciones.map((m) => cs(m, 'diagnostico'));
  const normales = diagnosticos.filter((d) => d.toUpperCase().replace(/Í/g, 'I') === 'NORMAL').length;
  const alertas = diagnosticos.filter((d) => d.toUpperCase().includes('ALERTA')).length;
  const criticos = diagnosticos.filter((d) => esCritico(d)).length;
  const total = diagnosticos.length;

  // Fallas
  const stringsSet = new Set(fallas.map((f) => cs(f, 'string')).filter(Boolean));
  const activas = fallas.filter((f) => f?.resuelta === false).length;
  const resueltas = fallas.filter((f) => f?.resuelta === true).length;

  // Recurrencia
  const fallasPorString: Record<string, number> = {};
  fallas.forEach((f) => {
    const key = cs(f, 'string') || 'Sin string';
    fallasPorString[key] = (fallasPorString[key] || 0) + 1;
  });
  const conRecurrencia = Object.values(fallasPorString).filter((n) => n > 1).length;

  return {
    totalMeds: total,
    normales,
    alertas,
    criticos,
    salud: total > 0 ? redondear((normales / total) * 100, 1) : 0,
    iMedia: redondear(promedio(amps)),
    iMin: amps.length > 0 ? Math.min(...amps) : 0,
    iMax: amps.length > 0 ? Math.max(...amps) : 0,
    totalFallas: fallas.length,
    fallasActivas: activas,
    fallasResueltas: resueltas,
    stringsAfectados: stringsSet.size,
    conRecurrencia,
  };
}

function calcularResumenCB(mediciones: any[]): ResumenCBInforme[] {
  const porEquipo: Record<string, any[]> = {};
  mediciones.forEach((m) => {
    const eq = cs(m, 'equipo') || 'Desconocido';
    if (!porEquipo[eq]) porEquipo[eq] = [];
    porEquipo[eq].push(m);
  });

  // Media global para desviacion
  const todasAmps = mediciones.map((m) => cn(m, 'amperios')).filter((a): a is number => a !== null);
  const mediaGlobal = promedio(todasAmps);

  return Object.entries(porEquipo).map(([equipo, meds]) => {
    const amps = meds.map((m) => cn(m, 'amperios')).filter((a): a is number => a !== null);
    const diag = meds.map((m) => cs(m, 'diagnostico'));
    return {
      equipo,
      nStrings: meds.length,
      iMedia: redondear(promedio(amps)),
      iMin: amps.length > 0 ? redondear(Math.min(...amps)) : 0,
      iMax: amps.length > 0 ? redondear(Math.max(...amps)) : 0,
      desvGlobalPct: mediaGlobal > 0 ? redondear(((promedio(amps) - mediaGlobal) / mediaGlobal) * 100) : 0,
      nAlertas: diag.filter((d) => d.toUpperCase().includes('ALERTA')).length,
      nCriticos: diag.filter((d) => esCritico(d)).length,
    };
  }).sort((a, b) => a.equipo.localeCompare(b.equipo, undefined, { numeric: true }));
}

function calcularStringsProblema(mediciones: any[]): StringProblemaInforme[] {
  const porEquipo: Record<string, any[]> = {};
  mediciones.forEach((m) => {
    const eq = cs(m, 'equipo') || 'Desconocido';
    if (!porEquipo[eq]) porEquipo[eq] = [];
    porEquipo[eq].push(m);
  });

  // Promedio por equipo
  const promPorEquipo: Record<string, number> = {};
  Object.entries(porEquipo).forEach(([eq, meds]) => {
    const amps = meds.map((m) => cn(m, 'amperios')).filter((a): a is number => a !== null);
    promPorEquipo[eq] = promedio(amps);
  });

  const problemas: StringProblemaInforme[] = [];

  Object.entries(porEquipo).forEach(([equipo, meds]) => {
    const promCaja = promPorEquipo[equipo] || 0;
    meds.forEach((m) => {
      const amp = cn(m, 'amperios');
      const diag = cs(m, 'diagnostico');
      if (diag && diag.toUpperCase().replace(/Í/g, 'I') !== 'NORMAL' && amp !== null) {
        const desvPct = promCaja > 0 ? redondear(((amp - promCaja) / promCaja) * 100) : 0;
        problemas.push({
          equipo,
          stringId: cs(m, 'stringId') || cs(m, 'string_id') || cs(m, 'string') || '?',
          amperios: redondear(amp),
          promedioCaja: redondear(promCaja),
          desvPct,
          diagnostico: diag,
        });
      }
    });
  });

  return problemas.sort((a, b) => a.desvPct - b.desvPct);
}

function calcularRecurrencia(fallas: any[]): RecurrenciaInforme[] {
  if (fallas.length === 0) return [];

  const porUbic: Record<string, any[]> = {};
  fallas.forEach((f) => {
    const inv = cs(f, 'inversor') || cs(f, 'inversorId') || '?';
    const caja = cs(f, 'caja') || cs(f, 'cb') || '?';
    const str = cs(f, 'string') || cs(f, 'stringId') || '?';
    const key = `${inv}>${caja}>${str}`;
    if (!porUbic[key]) porUbic[key] = [];
    porUbic[key].push(f);
  });

  return Object.entries(porUbic).map(([ubicacion, items]) => {
    const fechas = items.map((f) => cs(f, 'fecha')).filter(Boolean).sort();
    const nFallas = items.length;
    const diasEntre = fechas.length >= 2
      ? Math.abs(new Date(fechas[fechas.length - 1]).getTime() - new Date(fechas[0]).getTime()) / (1000 * 60 * 60 * 24)
      : 0;

    let categoria: string;
    if (nFallas === 1) categoria = 'Sin recurrencia';
    else if (nFallas === 2) categoria = 'Recurrente (2x)';
    else if (nFallas <= 4) categoria = 'Critico (3-4x)';
    else categoria = 'Cronico (5+)';

    return {
      ubicacion,
      nFallas,
      categoria,
      primeraFalla: fechas[0] || '-',
      ultimaFalla: fechas[fechas.length - 1] || '-',
      mtbfDias: nFallas > 1 ? redondear(diasEntre / (nFallas - 1), 1) : null,
    };
  }).sort((a, b) => b.nFallas - a.nFallas);
}

function calcularTopCB(fallas: any[]): TopCBInforme[] {
  if (fallas.length === 0) return [];
  const total = fallas.length;

  const porCB: Record<string, { inversor: string; caja: string; strings: Set<string>; count: number }> = {};
  fallas.forEach((f) => {
    const inv = cs(f, 'inversor') || cs(f, 'inversorId') || '?';
    const caja = cs(f, 'caja') || cs(f, 'cb') || '?';
    const str = cs(f, 'string') || cs(f, 'stringId') || '?';
    const key = `${inv}|${caja}`;
    if (porCB[key]) {
      porCB[key].count++;
      porCB[key].strings.add(str);
    } else {
      porCB[key] = { inversor: inv, caja, strings: new Set([str]), count: 1 };
    }
  });

  return Object.values(porCB).map((d) => ({
    inversor: d.inversor,
    caja: d.caja,
    nFallas: d.count,
    stringsAfectados: d.strings.size,
    pctTotal: total > 0 ? redondear((d.count / total) * 100) : 0,
  })).sort((a, b) => b.nFallas - a.nFallas);
}

/* ══════════════════════════════════════════════════════════════════
   FUNCION PRINCIPAL — generarInforme
   ══════════════════════════════════════════════════════════════════ */

export async function generarInforme(filtros: FiltrosInforme, planta: any): Promise<DatosInforme> {
  const { plantaId, fechaDesde, fechaHasta, tipo, tecnico } = filtros;

  // 1. Obtener datos de la API
  let mediciones: any[] = [];
  let fallas: any[] = [];

  try {
    const params = new URLSearchParams({
      plantaId,
      fechaDesde,
      fechaHasta,
    });
    if (tipo) params.set('tipo', tipo);
    if (tecnico) params.set('tecnico', tecnico);

    const res = await fetch(`/api/informes/data?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      mediciones = Array.isArray(data.mediciones) ? data.mediciones : [];
      fallas = Array.isArray(data.fallas) ? data.fallas : [];
    }
  } catch (err) {
    console.warn('[report-generator] Error fetching data:', err);
  }

  // 1.5 Normalizar datos para compatibilidad con calculos
  mediciones = normalizarMediciones(mediciones);
  fallas = normalizarFallas(fallas);

  // 2. Calcular analisis estadistico
  const estadisticas = calcularEstadisticas(mediciones, fallas);
  const resumenCB = calcularResumenCB(mediciones);
  const stringsProblema = calcularStringsProblema(mediciones);
  const recurrencia = calcularRecurrencia(fallas);
  const topCB = calcularTopCB(fallas);

  // 3. Analisis con IA (en paralelo con los calculos, ya terminaron)
  let analisisIA: AnalisisIA | null = null;
  try {
    analisisIA = await analizarConIA({
      planta,
      mediciones,
      fallas,
      fechaDesde,
      fechaHasta,
      tipo,
    });
  } catch (err) {
    console.warn('[report-generator] Error en analisis IA:', err);
  }

  // 4. Consolidar resultado
  // Alias de estadisticas para compatibilidad con preview/PDF/Excel
  const statsAlias: any = {
    ...estadisticas,
    totalMediciones: estadisticas.totalMeds,
    promedioIsc: estadisticas.iMedia,
    promedioVoc: 0,
    totalCadenas: estadisticas.totalMeds > 0
      ? new Set(mediciones.map((m) => m.equipo || m.cb).filter(Boolean)).size
      : 0,
    stringsConProblema: estadisticas.alertas + estadisticas.criticos,
    saludGeneral: estadisticas.salud,
  };

  return {
    planta,
    mediciones,
    fallas,
    resumenCB,
    stringsProblema,
    recurrencia,
    topCB,
    estadisticas: statsAlias,
    analisisIA,
    periodoStr: formatearPeriodo(fechaDesde, fechaHasta),
    periodo: {
      desde: fechaDesde || '-',
      hasta: fechaHasta || '-',
    },
    filtros,
    fechaGeneracion: new Date().toLocaleString('es-CL', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

/* ══════════════════════════════════════════════════════════════════
   UTILIDADES EXPORTADAS
   ══════════════════════════════════════════════════════════════════ */

/** Descarga un Blob como archivo */
export function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Genera nombre de archivo para el informe */
export function nombreArchivo(filtros: FiltrosInforme, extension: string): string {
  const planta = cs(filtros as any, 'plantaNombre') || cs(filtros as any, 'nombre') || filtros.plantaId;
  const tipoStr = filtros.tipo === 'fusibles' ? 'Fusibles' : 'Campana';
  const fecha = new Date().toISOString().split('T')[0];
  const nombreLimpio = planta.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s]/g, '').replace(/\s+/g, '_').substring(0, 30);
  return `${tipoStr}_${nombreLimpio}_${fecha}.${extension}`;
}

/** Filtrar mediciones por tecnico */
export function filtrarPorTecnico(mediciones: any[], tecnico?: string): any[] {
  if (!tecnico) return mediciones;
  return mediciones.filter((m) => {
    const t = cs(m, 'tecnico');
    return t.toLowerCase().includes(tecnico.toLowerCase());
  });
}

/** Filtrar fallas por tecnico */
export function filtrarFallasPorTecnico(fallas: any[], tecnico?: string): any[] {
  if (!tecnico) return fallas;
  return fallas.filter((f) => {
    const t = cs(f, 'tecnico');
    return t.toLowerCase().includes(tecnico.toLowerCase());
  });
}