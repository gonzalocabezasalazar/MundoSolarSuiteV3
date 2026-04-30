'use client';

import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

// ---------------------------------------------------------------------------
// Helpers de acceso seguro
// ---------------------------------------------------------------------------
function cs(obj: any, key: string): string {
  const v = (obj as any)?.[key];
  return typeof v === 'string' ? v : '';
}

function cn(obj: any, key: string, fallback = 0): number {
  const v = (obj as any)?.[key];
  return typeof v === 'number' ? v : fallback;
}

// ---------------------------------------------------------------------------
// Helpers visuales
// ---------------------------------------------------------------------------
function severidadBadge(sev: string): string {
  const s = String(sev || '').toLowerCase();
  if (s === 'critica' || s === 'alta' || s.includes('critico'))
    return 'bg-red-500/20 text-red-400 border border-red-500/30';
  if (s === 'media' || s === 'moderada' || s.includes('alerta'))
    return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
  return 'bg-green-500/20 text-green-400 border border-green-500/30';
}

function saludColor(pct: number): string {
  if (pct >= 80) return 'text-green-400';
  if (pct >= 60) return 'text-yellow-400';
  return 'text-red-400';
}

function saludRing(pct: number): string {
  if (pct >= 80) return 'ring-green-500/30';
  if (pct >= 60) return 'ring-yellow-500/30';
  return 'ring-red-500/30';
}

function saludLabel(pct: number): string {
  if (pct >= 80) return 'Optimo';
  if (pct >= 60) return 'Precaucion';
  return 'Critico';
}

function saludBg(pct: number): string {
  if (pct >= 80) return 'bg-green-500/10';
  if (pct >= 60) return 'bg-yellow-500/10';
  return 'bg-red-500/10';
}

function estadoColor(estado: string): string {
  const e = String(estado || '').toLowerCase();
  if (e === 'resuelta' || e === 'cerrada')
    return 'bg-green-500/20 text-green-400';
  if (e === 'en proceso' || e === 'abierta')
    return 'bg-yellow-500/20 text-yellow-400';
  return 'bg-red-500/20 text-red-400';
}

function prioridadBadge(prio: string): string {
  const p = String(prio || '').toLowerCase();
  if (p === 'alta' || p === 'critica')
    return 'bg-red-500/20 text-red-400 border border-red-500/30';
  if (p === 'media')
    return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
  return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
}

function fmtNum(n: any, dec = 1): string {
  const v = typeof n === 'number' ? n : parseFloat(String(n ?? '0'));
  if (isNaN(v)) return '0';
  return v.toFixed(dec);
}

function fmtPct(n: any): string {
  const v = typeof n === 'number' ? n : parseFloat(String(n ?? '0'));
  if (isNaN(v)) return '0%';
  return `${v.toFixed(1)}%`;
}

// ---------------------------------------------------------------------------
// Extraer CB de string tipo "Inv-1>CB-3"
// ---------------------------------------------------------------------------
function extraerCB(equipo: string): string {
  const partes = String(equipo || '').split('>');
  return partes.length > 1 ? partes[partes.length - 1] : equipo;
}

function extraerInversor(equipo: string): string {
  const partes = String(equipo || '').split('>');
  return partes.length > 1 ? partes[0] : '';
}

// ---------------------------------------------------------------------------
// Sub-componente: Tarjeta KPI
// ---------------------------------------------------------------------------
function KPICard({
  titulo,
  valor,
  subtitulo,
  color = 'text-white',
  icono,
}: {
  titulo: string;
  valor: string;
  subtitulo?: string;
  color?: string;
  icono?: string;
}) {
  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-4 flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500 uppercase tracking-wide">
          {titulo}
        </span>
        {icono && <span className="text-lg">{icono}</span>}
      </div>
      <span className={`text-2xl font-bold ${color}`}>{valor}</span>
      {subtitulo && (
        <span className="text-xs text-gray-500">{subtitulo}</span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-componente: Barra de progreso
// ---------------------------------------------------------------------------
function BarraProgreso({ valor, max = 100, color }: { valor: number; max?: number; color: string }) {
  const pct = Math.min(100, Math.max(0, (valor / max) * 100));
  return (
    <div className="w-full bg-[#1E293B] rounded-full h-2 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
type DatosInforme = any;

interface ReportPreviewProps {
  datos: DatosInforme | null;
  cargando?: boolean;
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export default function ReportPreview({ datos, cargando }: ReportPreviewProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Cargando...
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="w-10 h-10 border-4 border-[#F4C430] border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400 text-sm">
          Generando informe con analisis inteligente...
        </p>
      </div>
    );
  }

  if (!datos) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3 text-gray-500">
        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p>Configura los filtros y genera un informe para ver la vista previa</p>
      </div>
    );
  }

  // Extraer datos con acceso seguro
  const planta = datos.planta || {};
  const periodo = datos.periodo || {};
  const stats = datos.estadisticas || {};
  const analisisIA = datos.analisisIA || {};
  const stringsProblema = datos.stringsProblema || [];
  const resumenCB = datos.resumenCB || [];
  const fallas = datos.fallas || [];
  const recurrencia = datos.recurrencia || [];
  const topCB = datos.topCB || [];

  // Recomendaciones: limitar para no saturar la vista
  const rawRecs = (analisisIA.recomendaciones || datos.recomendaciones || []);
  const recomendaciones = Array.isArray(rawRecs) ? rawRecs.slice(0, 15) : [];

  const saludGeneral = cn(analisisIA, 'saludGeneral', cn(stats, 'saludGeneral', cn(stats, 'salud', 0)));

  return (
    <div className="space-y-6">
      {/* ================================================================= */}
      {/* ENCABEZADO                                                         */}
      {/* ================================================================= */}
      <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              S-energy Spa
            </p>
            <h2 className="text-xl font-bold text-white">
              {cs(planta, 'nombre') || 'Planta Sin Nombre'}
            </h2>
            {cs(planta, 'direccion') && (
              <p className="text-sm text-gray-400">{String(cs(planta, 'direccion'))}</p>
            )}
          </div>
          <div className="text-right space-y-1">
            <p className="text-sm text-gray-400">
              Periodo: {cs(periodo, 'desde') || datos.periodoStr || '-'} a {cs(periodo, 'hasta') || '-'}
            </p>
            <p className="text-xs text-gray-500">
              Generado: {cs(datos, 'fechaGeneracion') || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* KPIs                                                               */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KPICard
          titulo="Total Mediciones"
          valor={String(cn(stats, 'totalMediciones', cn(stats, 'totalMeds', 0)))}
          subtitulo={`${cn(stats, 'totalCadenas', 0)} cadenas`}
        />
        <KPICard
          titulo="Prom. Isc"
          valor={`${fmtNum(cn(stats, 'promedioIsc', cn(stats, 'iMedia', 0)))} A`}
          subtitulo="Corriente cortocircuito"
        />
        <KPICard
          titulo="Prom. Voc"
          valor={`${fmtNum(cn(stats, 'promedioVoc', 0))} V`}
          subtitulo="Tension circuito abierto"
        />
        <KPICard
          titulo="Strings Problema"
          valor={String(cn(stats, 'stringsConProblema', cn(stats, 'alertas', 0) + cn(stats, 'criticos', 0)))}
          subtitulo={`de ${cn(stats, 'totalCadenas', 0)} totales`}
          color={(cn(stats, 'stringsConProblema', 0) + cn(stats, 'alertas', 0) + cn(stats, 'criticos', 0)) > 0 ? 'text-yellow-400' : 'text-green-400'}
        />
        <KPICard
          titulo="Total Fallas"
          valor={String(cn(stats, 'totalFallas', fallas.length))}
          subtitulo={`${cn(stats, 'fallasResueltas', 0)} resueltas`}
          color={cn(stats, 'totalFallas', fallas.length) > 0 ? 'text-red-400' : 'text-green-400'}
        />
        <KPICard
          titulo="Salud General"
          valor={fmtPct(saludGeneral)}
          subtitulo={saludLabel(saludGeneral)}
          color={saludColor(saludGeneral)}
        />
      </div>

      {/* ================================================================= */}
      {/* SEMAFORO DE SALUD                                                  */}
      {/* ================================================================= */}
      <div className={`rounded-xl border border-[#1E293B] ${saludBg(saludGeneral)} p-6`}>
        <div className="flex items-center gap-6">
          <div
            className={`w-20 h-20 rounded-full ring-4 ${saludRing(saludGeneral)} flex items-center justify-center`}
          >
            <span className={`text-2xl font-bold ${saludColor(saludGeneral)}`}>
              {Math.round(saludGeneral)}%
            </span>
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="text-lg font-semibold text-white">
              Estado General de la Planta
            </h3>
            <p className="text-sm text-gray-400">
              {saludGeneral >= 80
                ? 'La planta se encuentra en estado optimo. Las mediciones se encuentran dentro de los rangos normales segun NCh Elec 2020 y normativa SEC.'
                : saludGeneral >= 60
                ? 'La planta presenta algunas desviaciones que requieren atencion. Se recomienda monitorear los strings marcados y programar mantenimiento preventivo.'
                : 'La planta presenta desviaciones significativas que requieren intervencion inmediata. Existen strings fuera de rango y fallas recurrentes que afectan la generacion.'}
            </p>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* ANALISIS IA                                                        */}
      {/* ================================================================= */}
      {cs(analisisIA, 'diagnostico') && (
        <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#F4C430]" />
            <h3 className="text-lg font-semibold text-white">Analisis Inteligente</h3>
          </div>

          {cs(analisisIA, 'diagnostico') && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                Diagnostico
              </h4>
              <p className="text-sm text-gray-300 leading-relaxed">
                {String(cs(analisisIA, 'diagnostico'))}
              </p>
            </div>
          )}

          {Array.isArray(analisisIA.anomalias) && analisisIA.anomalias.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                Anomalias Detectadas
              </h4>
              <ul className="space-y-1">
                {(analisisIA.anomalias as string[]).map((a, i) => (
                  <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-yellow-500 shrink-0" />
                    {String(a)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {cs(analisisIA, 'tendencia') && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                Tendencia
              </h4>
              <p className="text-sm text-gray-300 leading-relaxed">
                {String(cs(analisisIA, 'tendencia'))}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* ACCORDION: SECCIONES DETALLADAS                                    */}
      {/* ================================================================= */}
      <Accordion type="multiple" className="space-y-3">
        {/* ------- Strings Fuera de Rango ------- */}
        {stringsProblema.length > 0 && (
          <AccordionItem
            value="strings"
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
          >
            <AccordionTrigger className="text-white hover:no-underline py-4">
              <div className="flex items-center gap-3">
                <span>Strings Fuera de Rango</span>
                <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">
                  {stringsProblema.length}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="rounded-lg border border-[#1E293B] overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#1E293B] hover:bg-transparent">
                      <TableHead className="text-gray-400 text-xs">CB</TableHead>
                      <TableHead className="text-gray-400 text-xs">String</TableHead>
                      <TableHead className="text-gray-400 text-xs">Amperios</TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Prom. CB (A)
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Desviacion
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs">Diagnostico</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stringsProblema.map((sp: any, i: number) => {
                      const desv = cn(sp, 'desvPct', 0);
                      const diag = String(cs(sp, 'diagnostico') || '');
                      const isCritico = diag.toUpperCase().includes('CRITICO');
                      const isAlerta = diag.toUpperCase().includes('ALERTA');
                      const sev = isCritico ? 'Critica' : isAlerta ? 'Media' : 'Baja';
                      return (
                        <TableRow key={i} className="border-[#1E293B]">
                          <TableCell className="text-gray-300 font-mono text-sm">
                            {extraerCB(sp.equipo || '')}
                          </TableCell>
                          <TableCell className="text-gray-300 font-mono text-sm">
                            {cs(sp, 'stringId')}
                          </TableCell>
                          <TableCell className={`text-sm font-mono ${isCritico ? 'text-red-400' : isAlerta ? 'text-yellow-400' : 'text-gray-300'}`}>
                            {fmtNum(cn(sp, 'amperios'))}
                          </TableCell>
                          <TableCell className="text-gray-500 text-sm text-right font-mono">
                            {fmtNum(cn(sp, 'promedioCaja'))}
                          </TableCell>
                          <TableCell className={`text-sm text-right font-mono ${Math.abs(desv) > 15 ? 'text-red-400' : Math.abs(desv) > 8 ? 'text-yellow-400' : 'text-gray-400'}`}>
                            {desv >= 0 ? '+' : ''}{fmtNum(desv)}%
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${severidadBadge(sev)}`}>
                              {sev}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ------- Resumen por CB ------- */}
        {resumenCB.length > 0 && (
          <AccordionItem
            value="resumen-cb"
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
          >
            <AccordionTrigger className="text-white hover:no-underline py-4">
              <div className="flex items-center gap-3">
                <span>Resumen por Cuadro de Borneas</span>
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                  {resumenCB.length} CB
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="rounded-lg border border-[#1E293B] overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#1E293B] hover:bg-transparent">
                      <TableHead className="text-gray-400 text-xs">CB</TableHead>
                      <TableHead className="text-gray-400 text-xs text-center">
                        Strings
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Prom. Isc (A)
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Min (A)
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Max (A)
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">
                        Desv. Global
                      </TableHead>
                      <TableHead className="text-gray-400 text-xs text-center">
                        Estado
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resumenCB.map((cb: any, i: number) => {
                      const problemas = cn(cb, 'nAlertas', 0) + cn(cb, 'nCriticos', 0);
                      const nStrings = cn(cb, 'nStrings', 0);
                      const estadoStr = problemas === 0 ? 'OK' : problemas <= 3 ? 'Atencion' : 'Critico';
                      return (
                        <TableRow key={i} className="border-[#1E293B]">
                          <TableCell className="text-gray-300 font-mono font-medium">
                            {extraerCB(cb.equipo || '')}
                          </TableCell>
                          <TableCell className="text-gray-300 text-sm text-center">
                            {nStrings}
                          </TableCell>
                          <TableCell className="text-gray-300 text-sm text-right font-mono">
                            {fmtNum(cn(cb, 'iMedia'))}
                          </TableCell>
                          <TableCell className="text-gray-400 text-sm text-right font-mono">
                            {fmtNum(cn(cb, 'iMin'))}
                          </TableCell>
                          <TableCell className="text-gray-400 text-sm text-right font-mono">
                            {fmtNum(cn(cb, 'iMax'))}
                          </TableCell>
                          <TableCell className={`text-sm text-right font-mono ${Math.abs(cn(cb, 'desvGlobalPct', 0)) > 5 ? 'text-yellow-400' : 'text-gray-400'}`}>
                            {cn(cb, 'desvGlobalPct', 0) >= 0 ? '+' : ''}{fmtNum(cn(cb, 'desvGlobalPct'))}%
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              estadoStr === 'OK'
                                ? 'bg-green-500/20 text-green-400'
                                : estadoStr === 'Atencion'
                                ? 'bg-yellow-500/20 text-yellow-400'
                                : 'bg-red-500/20 text-red-400'
                            }`}>
                              {estadoStr}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ------- Fallas ------- */}
        {fallas.length > 0 && (
          <AccordionItem
            value="fallas"
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
          >
            <AccordionTrigger className="text-white hover:no-underline py-4">
              <div className="flex items-center gap-3">
                <span>Registro de Fallas</span>
                <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">
                  {fallas.length}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="rounded-lg border border-[#1E293B] overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#1E293B] hover:bg-transparent">
                      <TableHead className="text-gray-400 text-xs">Fecha</TableHead>
                      <TableHead className="text-gray-400 text-xs">CB</TableHead>
                      <TableHead className="text-gray-400 text-xs">String</TableHead>
                      <TableHead className="text-gray-400 text-xs">Tipo</TableHead>
                      <TableHead className="text-gray-400 text-xs">Descripcion</TableHead>
                      <TableHead className="text-gray-400 text-xs text-center">
                        Estado
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fallas.map((f: any, i: number) => (
                      <TableRow key={i} className="border-[#1E293B]">
                        <TableCell className="text-gray-300 text-sm font-mono whitespace-nowrap">
                          {String(f.fecha || '-').split(' ')[0]}
                        </TableCell>
                        <TableCell className="text-gray-300 font-mono text-sm">
                          {f.cb || f.caja || '-'}
                        </TableCell>
                        <TableCell className="text-gray-300 font-mono text-sm">
                          {f.string || f.string_id || '-'}
                        </TableCell>
                        <TableCell className="text-gray-300 text-sm">
                          {f.tipo || f.nota || '-'}
                        </TableCell>
                        <TableCell className="text-gray-400 text-sm max-w-[300px] truncate">
                          {f.descripcion || `${f.cb || ''} ${f.string || ''}`}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${estadoColor(String(f.estado || ''))}`}>
                            {f.estado || '-'}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ------- Recurrencia + Top CB ------- */}
        {(recurrencia.length > 0 || topCB.length > 0) && (
          <AccordionItem
            value="recurrencia"
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
          >
            <AccordionTrigger className="text-white hover:no-underline py-4">
              <span>Recurrencia de Fallas y Top CB Problematicos</span>
            </AccordionTrigger>
            <AccordionContent className="pb-4 space-y-6">
              {/* Tabla recurrencia */}
              {recurrencia.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                    Analisis de Recurrencia
                  </h4>
                  <div className="rounded-lg border border-[#1E293B] overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-[#1E293B] hover:bg-transparent">
                          <TableHead className="text-gray-400 text-xs">Ubicacion</TableHead>
                          <TableHead className="text-gray-400 text-xs">Categoria</TableHead>
                          <TableHead className="text-gray-400 text-xs text-center">
                            Ocurrencias
                          </TableHead>
                          <TableHead className="text-gray-400 text-xs text-right">
                            MTBF
                          </TableHead>
                          <TableHead className="text-gray-400 text-xs text-right">
                            Frecuencia
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recurrencia.map((r: any, i: number) => {
                          const count = cn(r, 'nFallas', 0);
                          const maxCount = Math.max(...recurrencia.map((rr: any) => cn(rr, 'nFallas', 0)), 1);
                          return (
                            <TableRow key={i} className="border-[#1E293B]">
                              <TableCell className="text-gray-300 text-sm font-mono">
                                {cs(r, 'ubicacion')}
                              </TableCell>
                              <TableCell className="text-sm">
                                <span className={`text-xs px-2 py-0.5 rounded-full ${severidadBadge(
                                  String(cs(r, 'categoria')).includes('Cronico') || String(cs(r, 'categoria')).includes('Critico') ? 'alta' :
                                  String(cs(r, 'categoria')).includes('Recurrente') ? 'media' : 'baja'
                                )}`}>
                                  {cs(r, 'categoria')}
                                </span>
                              </TableCell>
                              <TableCell className="text-gray-300 text-sm text-center font-mono">
                                {count}
                              </TableCell>
                              <TableCell className="text-gray-400 text-sm text-right font-mono">
                                {r.mtbfDias !== null ? `${fmtNum(r.mtbfDias)} dias` : '-'}
                              </TableCell>
                              <TableCell className="text-gray-300 w-32 pr-3">
                                <BarraProgreso
                                  valor={count}
                                  max={maxCount}
                                  color={count > maxCount * 0.7 ? 'bg-red-500' : count > maxCount * 0.4 ? 'bg-yellow-500' : 'bg-green-500'}
                                />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Top CB problematicos */}
              {topCB.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                    Top Cuadros de Borneas Problematicos
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {topCB.slice(0, 6).map((cb: any, i: number) => {
                      const nFallas = cn(cb, 'nFallas', 0);
                      const sev = nFallas >= 4 ? 'Critica' : nFallas >= 2 ? 'Media' : 'Baja';
                      return (
                        <div
                          key={i}
                          className="rounded-lg border border-[#1E293B] bg-[#0B0F19] p-4 flex items-center gap-4"
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold ${
                            sev === 'Critica'
                              ? 'bg-red-500/20 text-red-400'
                              : sev === 'Media'
                              ? 'bg-yellow-500/20 text-yellow-400'
                              : 'bg-green-500/20 text-green-400'
                          }`}>
                            #{i + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {cs(cb, 'caja') || '-'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {nFallas} falla{nFallas !== 1 ? 's' : ''} - {fmtNum(cn(cb, 'pctTotal'))}% del total
                            </p>
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${severidadBadge(sev)}`}>
                            {sev}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ------- Recomendaciones ------- */}
        {recomendaciones.length > 0 && (
          <AccordionItem
            value="recomendaciones"
            className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
          >
            <AccordionTrigger className="text-white hover:no-underline py-4">
              <div className="flex items-center gap-3">
                <span>Recomendaciones</span>
                <span className="text-xs bg-[#F4C430]/20 text-[#F4C430] px-2 py-0.5 rounded-full">
                  {recomendaciones.length}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-3">
                {recomendaciones.map((rec: any, i: number) => {
                  const texto = typeof rec === 'string' ? rec : String(cs(rec, 'texto') || cs(rec, 'recommendation') || cs(rec, 'recomendacion') || '');
                  const prioridad = typeof rec === 'object' ? String(cs(rec, 'prioridad') || cs(rec, 'priority') || 'media') : 'media';
                  if (!texto) return null;
                  return (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-[#1E293B] bg-[#0B0F19] p-4"
                    >
                      <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full mt-0.5 ${prioridadBadge(prioridad)}`}>
                        {prioridad.charAt(0).toUpperCase() + prioridad.slice(1)}
                      </span>
                      <p className="text-sm text-gray-300 leading-relaxed">{texto}</p>
                    </div>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* ------- Datos Completos (Anexo) ------- */}
        <AccordionItem
          value="datos-completos"
          className="rounded-xl border border-[#1E293B] bg-[#111827] px-6"
        >
          <AccordionTrigger className="text-white hover:no-underline py-4">
            <div className="flex items-center gap-3">
              <span>Datos Completos de Mediciones</span>
              <span className="text-xs bg-gray-500/20 text-gray-400 px-2 py-0.5 rounded-full">
                {cn(stats, 'totalMediciones', cn(stats, 'totalMeds', 0))}
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            {Array.isArray(datos.mediciones) && datos.mediciones.length > 0 ? (
              <div className="rounded-lg border border-[#1E293B] overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#1E293B] hover:bg-transparent">
                      <TableHead className="text-gray-400 text-xs">Fecha</TableHead>
                      <TableHead className="text-gray-400 text-xs">CB</TableHead>
                      <TableHead className="text-gray-400 text-xs">String</TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">Isc (A)</TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">Voc (V)</TableHead>
                      <TableHead className="text-gray-400 text-xs text-right">Potencia (W)</TableHead>
                      <TableHead className="text-gray-400 text-xs">Tecnico</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datos.mediciones.slice(0, 50).map((m: any, i: number) => (
                      <TableRow key={i} className="border-[#1E293B]">
                        <TableCell className="text-gray-400 text-sm font-mono whitespace-nowrap">
                          {String(m.fecha || '-').split(' ')[0]}
                        </TableCell>
                        <TableCell className="text-gray-300 font-mono text-sm">
                          {m.cb || m.caja || '-'}
                        </TableCell>
                        <TableCell className="text-gray-300 font-mono text-sm">
                          {m.string || m.string_id || '-'}
                        </TableCell>
                        <TableCell className="text-gray-300 text-sm text-right font-mono">
                          {fmtNum(m.amperios || m.isc || 0)}
                        </TableCell>
                        <TableCell className="text-gray-300 text-sm text-right font-mono">
                          {fmtNum(m.voc || 0)}
                        </TableCell>
                        <TableCell className="text-gray-300 text-sm text-right font-mono">
                          {fmtNum(m.potencia || 0, 0)}
                        </TableCell>
                        <TableCell className="text-gray-400 text-sm">
                          {m.tecnico_nombre || m.tecnico || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {datos.mediciones.length > 50 && (
                  <p className="text-xs text-gray-500 text-center mt-3">
                    Mostrando 50 de {datos.mediciones.length} mediciones. Exporta a Excel para ver el listado completo.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">
                No hay datos de mediciones disponibles para este periodo.
              </p>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}