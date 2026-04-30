'use client';

import { useState, useMemo } from 'react';
import PlantaNav from '@/components/planta-nav';
import { plantas, mediciones } from '@/lib/mock-data';
import {
  analizarCampana,
  bgClasificacion,
  colorClasificacion,
  formatoPorcentaje,
} from '@/lib/analysis-engine';

export default function CampanaPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const planta = plantas.find(p => p.id === id);

  // Filtros
  const [filtroInversor, setFiltroInversor] = useState<string>('todos');
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState<string>('');

  if (!planta) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Planta no encontrada</h1>
          <a href="/plantas" className="text-[#F4C430] hover:underline">Volver a Plantas</a>
        </div>
      </div>
    );
  }

  // Análisis completo
  const resumen = useMemo(
    () => analizarCampana(planta.id, mediciones),
    [planta.id]
  );

  // Lista de inversores únicos
  const inversores = useMemo(() => {
    const set = new Set<string>();
    for (const d of resumen.diagnosticos) {
      if (d.inversor_id) set.add(d.inversor_id);
    }
    return Array.from(set).sort();
  }, [resumen]);

  // Diagnosticos filtrados
  const diagnosticosFiltrados = useMemo(() => {
    return resumen.diagnosticos.filter(d => {
      if (filtroInversor !== 'todos' && d.inversor_id !== filtroInversor) return false;
      if (filtroEstado !== 'todos' && d.clasificacion !== filtroEstado) return false;
      if (busqueda) {
        const texto = busqueda.toLowerCase();
        const matchString =
          (d.display_name || '').toLowerCase().includes(texto) ||
          (d.inversor_id || '').toLowerCase().includes(texto) ||
          (d.cbox_id || '').toLowerCase().includes(texto) ||
          (d.string_id || '').toLowerCase().includes(texto);
        if (!matchString) return false;
      }
      return true;
    });
  }, [resumen, filtroInversor, filtroEstado, busqueda]);

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <PlantaNav plantaId={planta.id} plantaNombre={planta.nombre} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* KPIs de Campaña */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <KPICard label="Total Mediciones" valor={resumen.total_mediciones} color="text-white" />
          <KPICard label="Operativos" valor={resumen.operativos} color="text-green-400" />
          <KPICard label="Alertas" valor={resumen.alertas} color="text-yellow-400" />
          <KPICard label="Críticos" valor={resumen.criticos} color="text-orange-400" />
          <KPICard label="OC (0A)" valor={resumen.fallas_fusible} color="text-red-400" />
          <KPICard label="Fallo Grave" valor={resumen.fallas_graves} color="text-red-500" />
        </div>

        {/* Barra de Salud */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-white">Salud de Campaña</h2>
            <span className={`text-2xl font-bold ${
              resumen.porcentaje_salud >= 80 ? 'text-green-400'
                : resumen.porcentaje_salud >= 60 ? 'text-yellow-400'
                : resumen.porcentaje_salud >= 40 ? 'text-orange-400'
                : 'text-red-400'
            }`}>
              {resumen.porcentaje_salud}%
            </span>
          </div>
          <div className="w-full bg-[#0B0F19] rounded-full h-3">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${
                resumen.porcentaje_salud >= 80 ? 'bg-green-500'
                  : resumen.porcentaje_salud >= 60 ? 'bg-yellow-500'
                  : resumen.porcentaje_salud >= 40 ? 'bg-orange-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${resumen.porcentaje_salud}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-green-500"></span>
              Operativos {resumen.operativos}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-yellow-500"></span>
              Alertas {resumen.alertas}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-orange-500"></span>
              Críticos {resumen.criticos}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-400"></span>
              OC {resumen.fallas_fusible}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-red-600"></span>
              Fallo grave {resumen.fallas_graves}
            </span>
          </div>
        </div>

        {/* Peores Strings */}
        {resumen.peores_strings.length > 0 && (
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Strings con Mayor Desviación
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {resumen.peores_strings.map((diag, i) => (
                <div
                  key={`${diag.string_id}-${diag.timestamp}`}
                  className={`flex items-center justify-between p-3 rounded-lg border ${bgClasificacion(diag.clasificacion)}`}
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      #{i + 1} · {diag.display_name}
                    </p>
                    <p className="text-xs mt-0.5 opacity-80">
                      Ref: {diag.isc_referencia}A → Medido: {diag.isc_medido}A
                    </p>
                  </div>
                  <span className={`text-lg font-bold ${colorClasificacion(diag.clasificacion)}`}>
                    {formatoPorcentaje(diag.desviacion_pct)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Buscar inversor, caja, string..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-[#0B0F19] border border-[#1E293B] rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#F4C430]/50"
              />
            </div>

            <select
              value={filtroInversor}
              onChange={(e) => setFiltroInversor(e.target.value)}
              className="px-3 py-2 bg-[#0B0F19] border border-[#1E293B] rounded-lg text-sm text-white focus:outline-none focus:border-[#F4C430]/50"
            >
              <option value="todos">Todos los inversores</option>
              {inversores.map(inv => (
                <option key={inv} value={inv}>{inv}</option>
              ))}
            </select>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="px-3 py-2 bg-[#0B0F19] border border-[#1E293B] rounded-lg text-sm text-white focus:outline-none focus:border-[#F4C430]/50"
            >
              <option value="todos">Todos los estados</option>
              <option value="Operativo (+/-5%)">Operativo</option>
              <option value="Alerta (-5% a -15%)">Alerta</option>
              <option value="Critico (-15% a -30%)">Crítico</option>
              <option value="Fallo grave (<-30%)">Fallo grave</option>
              <option value="OC (0A)">OC (0A)</option>
              <option value="Sobrecarga (>+15%)">Sobrecarga</option>
            </select>
          </div>
        </div>

        {/* Tabla de Mediciones */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#1E293B] flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Mediciones Diagnosticadas
            </h2>
            <span className="text-sm text-gray-400">
              {diagnosticosFiltrados.length} de {resumen.total_diagnosticos}
            </span>
          </div>

          {diagnosticosFiltrados.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-lg">Sin resultados</p>
              <p className="text-sm mt-1">Probá ajustar los filtros</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#0B0F19]/50">
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">Fecha</th>
                    <th className="text-left py-3 px-4 text-gray-400 font-medium">String</th>
                    <th className="text-right py-3 px-4 text-gray-400 font-medium">Medido (A)</th>
                    <th className="text-right py-3 px-4 text-gray-400 font-medium">Referencia (A)</th>
                    <th className="text-right py-3 px-4 text-gray-400 font-medium">Desviación</th>
                    <th className="text-center py-3 px-4 text-gray-400 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {diagnosticosFiltrados.map((diag) => (
                    <tr
                      key={`${diag.string_id}-${diag.timestamp}`}
                      className="border-b border-[#1E293B]/50 hover:bg-[#0B0F19]/30 transition-colors"
                    >
                      <td className="py-3 px-4 text-gray-300 whitespace-nowrap">{diag.timestamp}</td>
                      <td className="py-3 px-4 text-white font-medium text-xs">
                        {diag.display_name}
                      </td>
                      <td className="py-3 px-4 text-white font-mono text-right">{diag.isc_medido}</td>
                      <td className="py-3 px-4 text-gray-400 font-mono text-right">
                        {diag.isc_referencia > 0 ? diag.isc_referencia : '-'}
                      </td>
                      <td className={`py-3 px-4 font-mono text-right font-medium ${colorClasificacion(diag.clasificacion)}`}>
                        {diag.isc_referencia > 0 ? formatoPorcentaje(diag.desviacion_pct) : '-'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium border ${bgClasificacion(diag.clasificacion)}`}>
                          {diag.clasificacion}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function KPICard({ label, valor, color }: { label: string; valor: number; color: string }) {
  return (
    <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{valor}</p>
    </div>
  );
}