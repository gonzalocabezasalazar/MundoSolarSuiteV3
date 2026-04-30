'use client';

import { useState, useEffect } from 'react';
import ReportPreview from '@/components/report-preview';
import { generarInforme } from '@/lib/report-generator';
import { generarPDF } from '@/lib/pdf-generator';
import { generarExcel } from '@/lib/excel-generator';
import { descargarBlob, nombreArchivo } from '@/lib/report-generator';

// ---------------------------------------------------------------------------
// Tipos locales
// ---------------------------------------------------------------------------
interface FiltrosLocal {
  plantaId: string;
  desde: string;
  hasta: string;
  tecnico: string;
}

interface PlantaItem {
  id: string;
  nombre?: string;
  [key: string]: any;
}

interface TecnicoItem {
  id: string;
  nombre: string;
}

// ---------------------------------------------------------------------------
// Componente principal
// ---------------------------------------------------------------------------
export default function InformesPage() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [plantas, setPlantas] = useState<PlantaItem[]>([]);
  const [tecnicos, setTecnicos] = useState<TecnicoItem[]>([]);

  const [filtros, setFiltros] = useState<FiltrosLocal>({
    plantaId: '',
    desde: '',
    hasta: '',
    tecnico: '',
  });

  const [datosInforme, setDatosInforme] = useState<any>(null);
  const [cargando, setCargando] = useState<boolean>(false);
  const [exportando, setExportando] = useState<'pdf' | 'excel' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // Hydration fix
  // -------------------------------------------------------------------------
  useEffect(() => {
    setMounted(true);
  }, []);

  // -------------------------------------------------------------------------
  // Cargar plantas y tecnicos via API
  // -------------------------------------------------------------------------
  useEffect(() => {
    async function cargarDatos() {
      try {
        const res = await fetch('/api/plantas');
        if (res.ok) {
          const data = await res.json();
          const plantasData: PlantaItem[] = (data as any).plantas || [];
          setPlantas(plantasData);

          const tecs: TecnicoItem[] = ((data as any).tecnicos || []).map((t: any) => ({
            id: t.id,
            nombre: t.nombre,
          }));
          setTecnicos(tecs);
        }
      } catch (e) {
        console.warn('No se pudieron cargar plantas:', e);
      }
    }
    cargarDatos();
  }, []);

  // -------------------------------------------------------------------------
  // Generar informe
  // -------------------------------------------------------------------------
  async function handleGenerar() {
    if (!filtros.plantaId) {
      setError('Selecciona una planta para generar el informe.');
      return;
    }

    setCargando(true);
    setError(null);
    setDatosInforme(null);

    try {
      const planta = plantas.find((p) => p.id === filtros.plantaId) || { id: filtros.plantaId };

      const filtrosParaInforme: Record<string, unknown> = {
        plantaId: filtros.plantaId,
        fechaDesde: filtros.desde,
        fechaHasta: filtros.hasta,
        tecnico: filtros.tecnico,
        tipo: 'completo',
      };

      const datos = await generarInforme(filtrosParaInforme as any, planta as any);
      setDatosInforme(datos);
    } catch (e: unknown) {
      const mensaje = e instanceof Error ? e.message : 'Error al generar el informe';
      console.error('Error generando informe:', e);
      setError(mensaje + '. Intenta nuevamente.');
    } finally {
      setCargando(false);
    }
  }

  // -------------------------------------------------------------------------
  // Exportar PDF
  // -------------------------------------------------------------------------
  async function handleExportarPDF() {
    if (!datosInforme) return;
    setExportando('pdf');
    try {
      const blob = await generarPDF(datosInforme);
      const nombre = (nombreArchivo as any)('pdf', datosInforme);
      descargarBlob(blob, nombre);
    } catch (e: unknown) {
      const mensaje = e instanceof Error ? e.message : 'Error desconocido';
      setError('Error al generar el PDF: ' + mensaje);
    } finally {
      setExportando(null);
    }
  }

  // -------------------------------------------------------------------------
  // Exportar Excel
  // -------------------------------------------------------------------------
  async function handleExportarExcel() {
    if (!datosInforme) return;
    setExportando('excel');
    try {
      const blob = await generarExcel(datosInforme);
      const nombre = (nombreArchivo as any)('xlsx', datosInforme);
      descargarBlob(blob, nombre);
    } catch (e: unknown) {
      const mensaje = e instanceof Error ? e.message : 'Error desconocido';
      setError('Error al generar el Excel: ' + mensaje);
    } finally {
      setExportando(null);
    }
  }

  // -------------------------------------------------------------------------
  // Establecer fechas rapidas
  // -------------------------------------------------------------------------
  function setRapido(rango: string) {
    const hoy = new Date();
    let desde: Date;
    const hasta: Date = new Date(hoy);

    switch (rango) {
      case '7d':
        desde = new Date(hoy);
        desde.setDate(desde.getDate() - 7);
        break;
      case '30d':
        desde = new Date(hoy);
        desde.setDate(desde.getDate() - 30);
        break;
      case '90d':
        desde = new Date(hoy);
        desde.setDate(desde.getDate() - 90);
        break;
      case '1y':
        desde = new Date(hoy);
        desde.setFullYear(desde.getFullYear() - 1);
        break;
      default:
        desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    }

    setFiltros((prev: FiltrosLocal) => ({
      ...prev,
      desde: formatFecha(desde),
      hasta: formatFecha(hasta),
    }));
  }

  function formatFecha(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-gray-500">
        Cargando...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Informes</h1>
          <p className="text-sm text-gray-400 mt-1">
            Genera reportes profesionales de campanas de mediciones y fusibles operados
          </p>
        </div>
      </div>

      {/* FILTROS */}
      <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5 space-y-4">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-5 h-5 text-[#F4C430]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <h2 className="text-base font-semibold text-white">Filtros del Informe</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Planta */}
          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wide">Planta *</label>
            <select
              value={filtros.plantaId}
              onChange={(e) => setFiltros((prev: FiltrosLocal) => ({ ...prev, plantaId: e.target.value }))}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] text-white text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#F4C430]/50 focus:border-[#F4C430]"
            >
              <option value="">Seleccionar planta...</option>
              {plantas.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre || p.id}
                </option>
              ))}
            </select>
          </div>

          {/* Desde */}
          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wide">Desde</label>
            <input
              type="date"
              value={filtros.desde}
              onChange={(e) => setFiltros((prev: FiltrosLocal) => ({ ...prev, desde: e.target.value }))}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] text-white text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#F4C430]/50 focus:border-[#F4C430]"
            />
          </div>

          {/* Hasta */}
          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wide">Hasta</label>
            <input
              type="date"
              value={filtros.hasta}
              onChange={(e) => setFiltros((prev: FiltrosLocal) => ({ ...prev, hasta: e.target.value }))}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] text-white text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#F4C430]/50 focus:border-[#F4C430]"
            />
          </div>

          {/* Tecnico */}
          <div className="space-y-1.5">
            <label className="text-xs text-gray-400 uppercase tracking-wide">Tecnico</label>
            <select
              value={filtros.tecnico}
              onChange={(e) => setFiltros((prev: FiltrosLocal) => ({ ...prev, tecnico: e.target.value }))}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F19] text-white text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#F4C430]/50 focus:border-[#F4C430]"
            >
              <option value="">Todos</option>
              {tecnicos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Rangos rapidos */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-500">Rapido:</span>
          {[
            { label: '7 dias', valor: '7d' },
            { label: '30 dias', valor: '30d' },
            { label: '90 dias', valor: '90d' },
            { label: '1 ano', valor: '1y' },
            { label: 'Mes actual', valor: 'mes' },
          ].map((r) => (
            <button
              key={r.valor}
              onClick={() => setRapido(r.valor)}
              className="text-xs px-3 py-1.5 rounded-lg border border-[#1E293B] bg-[#0B0F19] text-gray-400 hover:text-white hover:border-[#F4C430]/50 transition-colors"
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Botones */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            onClick={handleGenerar}
            disabled={cargando || !filtros.plantaId}
            className="px-5 py-2.5 rounded-lg bg-[#F4C430] text-[#0B0F19] font-semibold text-sm hover:bg-[#F4C430]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {cargando ? (
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generando...
              </span>
            ) : (
              'Generar Informe'
            )}
          </button>

          {datosInforme && (
            <>
              <button
                onClick={handleExportarPDF}
                disabled={exportando === 'pdf'}
                className="px-4 py-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-sm font-medium hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {exportando === 'pdf' ? 'Exportando...' : 'Exportar PDF'}
              </button>

              <button
                onClick={handleExportarExcel}
                disabled={exportando === 'excel'}
                className="px-4 py-2.5 rounded-lg border border-green-500/30 bg-green-500/10 text-green-400 text-sm font-medium hover:bg-green-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {exportando === 'excel' ? 'Exportando...' : 'Exportar Excel'}
              </button>
            </>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* VISTA PREVIA */}
      <ReportPreview datos={datosInforme} cargando={cargando} />
    </div>
  );
}