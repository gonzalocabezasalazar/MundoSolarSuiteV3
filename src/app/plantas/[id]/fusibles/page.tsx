'use client';

import { useState, useMemo } from 'react';
import PlantaNav from '@/components/planta-nav';
import { plantas, fallas } from '@/lib/mock-data';
import { analizarFallas, colorSeveridad } from '@/lib/analysis-engine';

export default function FusiblesPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const planta = plantas.find(p => p.id === id);

  // Filtros
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [filtroInversor, setFiltroInversor] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState<string>('');
  const [tabActiva, setTabActiva] = useState<'historial' | 'reincidencia'>('historial');
  const [expandido, setExpandido] = useState<string | null>(null);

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

  // Análisis de fallas
  const stats = useMemo(
    () => analizarFallas(planta.id, fallas),
    [planta.id]
  );

  // Fallas filtradas
  const fallasFiltradas = useMemo(() => {
    return stats.ultimas_fallas.filter(f => {
      if (filtroEstado === 'activas' && f.resuelta !== false) return false;
      if (filtroEstado === 'resueltas' && f.resuelta !== true) return false;
      if (filtroInversor !== 'todos' && f.inversor !== filtroInversor) return false;
      if (busqueda) {
        const texto = busqueda.toLowerCase();
        const match =
          (f.inversor || '').toLowerCase().includes(texto) ||
          (f.caja || '').toLowerCase().includes(texto) ||
          (f.string || '').toLowerCase().includes(texto) ||
          (f.nota || '').toLowerCase().includes(texto) ||
          (f.tecnico_id || '').toLowerCase().includes(texto);
        if (!match) return false;
      }
      return true;
    });
  }, [stats, filtroEstado, filtroInversor, busqueda]);

  // Inversores únicos
  const inversores = useMemo(() => Object.keys(stats.por_inversor).sort(), [stats]);

  // Reincidencia filtrada
  const reincidenciaFiltrada = useMemo(() => {
    if (!busqueda) return stats.reincidencia;
    const texto = busqueda.toLowerCase();
    return stats.reincidencia.filter(r =>
      (r.inversor || '').toLowerCase().includes(texto) ||
      (r.caja || '').toLowerCase().includes(texto) ||
      (r.string_numero.toString()).includes(texto)
    );
  }, [stats, busqueda]);

  // Toggle expandir
  const toggleExpandir = (key: string) => {
    setExpandido(expandido === key ? null : key);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <PlantaNav plantaId={planta.id} plantaNombre={planta.nombre} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* KPIs de Fallas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-1">Total Fallas</p>
            <p className="text-3xl font-bold text-white">{stats.total_fallas}</p>
          </div>
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-1">Activas</p>
            <p className={`text-3xl font-bold ${stats.fallas_activas > 0 ? 'text-red-400' : 'text-green-400'}`}>
              {stats.fallas_activas}
            </p>
          </div>
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-1">Resueltas</p>
            <p className="text-3xl font-bold text-green-400">{stats.fallas_resueltas}</p>
          </div>
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-1">Reincidencia</p>
            <p className={`text-3xl font-bold ${stats.reincidencia.length > 0 ? 'text-orange-400' : 'text-green-400'}`}>
              {stats.reincidencia.length}
            </p>
            <p className="text-xs text-gray-500 mt-1">strings con más de 1 falla</p>
          </div>
        </div>

        {/* Fallas por Inversor */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-[#F4C430]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Fallas por Inversor
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {inversores.map(inv => {
              const cantidad = stats.por_inversor[inv];
              const maxCantidad = Math.max(...Object.values(stats.por_inversor));
              const porcentaje = maxCantidad > 0 ? (cantidad / maxCantidad) * 100 : 0;
              return (
                <div key={inv} className="bg-[#0B0F19] rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-white">{inv}</span>
                    <span className="text-sm font-bold text-gray-300">{cantidad}</span>
                  </div>
                  <div className="w-full bg-[#111827] rounded-full h-2">
                    <div
                      className="bg-[#F4C430] h-2 rounded-full transition-all duration-500"
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabs: Historial / Reincidencia */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl overflow-hidden">
          {/* Tab headers */}
          <div className="flex border-b border-[#1E293B]">
            <button
              onClick={() => setTabActiva('historial')}
              className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                tabActiva === 'historial'
                  ? 'text-[#F4C430] border-b-2 border-[#F4C430] bg-[#F4C430]/5'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Historial de Fallas
              </span>
            </button>
            <button
              onClick={() => setTabActiva('reincidencia')}
              className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                tabActiva === 'reincidencia'
                  ? 'text-[#F4C430] border-b-2 border-[#F4C430] bg-[#F4C430]/5'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Reincidencia
                {stats.reincidencia.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs">
                    {stats.reincidencia.length}
                  </span>
                )}
              </span>
            </button>
          </div>

          {/* Filtros (historial) */}
          {tabActiva === 'historial' && (
            <div className="p-4 border-b border-[#1E293B] bg-[#0B0F19]/50">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Buscar inversor, caja, string, nota..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-[#111827] border border-[#1E293B] rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#F4C430]/50"
                  />
                </div>
                <select
                  value={filtroEstado}
                  onChange={(e) => setFiltroEstado(e.target.value)}
                  className="px-3 py-2 bg-[#111827] border border-[#1E293B] rounded-lg text-sm text-white focus:outline-none focus:border-[#F4C430]/50"
                >
                  <option value="todos">Todos los estados</option>
                  <option value="activas">Activas</option>
                  <option value="resueltas">Resueltas</option>
                </select>
                <select
                  value={filtroInversor}
                  onChange={(e) => setFiltroInversor(e.target.value)}
                  className="px-3 py-2 bg-[#111827] border border-[#1E293B] rounded-lg text-sm text-white focus:outline-none focus:border-[#F4C430]/50"
                >
                  <option value="todos">Todos los inversores</option>
                  {inversores.map(inv => (
                    <option key={inv} value={inv}>{inv}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Contenido: Historial */}
          {tabActiva === 'historial' && (
            <div className="overflow-x-auto">
              {fallasFiltradas.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-lg">Sin fallas registradas</p>
                  <p className="text-sm mt-1">Los fusibles reemplazados aparecerán aquí</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#0B0F19]/50">
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Fecha</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Inversor</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Caja</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">String</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Polaridad</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-medium">Amperios</th>
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Nota</th>
                      <th className="text-center py-3 px-4 text-gray-400 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fallasFiltradas.map((falla) => {
                      const estadoLabel = falla.resuelta === false
                        ? 'Activa'
                        : falla.resuelta === true
                          ? 'Resuelta'
                          : 'Registrada';
                      const estadoColor = falla.resuelta === false
                        ? 'bg-red-500/20 text-red-400 border-red-500/30'
                        : falla.resuelta === true
                          ? 'bg-green-500/20 text-green-400 border-green-500/30'
                          : 'bg-gray-500/20 text-gray-400 border-gray-500/30';

                      const polaridadColor = (falla.polaridad || '').toLowerCase().includes('neg')
                        ? 'bg-blue-500/20 text-blue-400'
                        : (falla.polaridad || '').toLowerCase().includes('pos')
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-gray-500/20 text-gray-400';

                      // Parsear string_numero desde "Str-12"
                      const strDisplay = falla.string || '-';

                      return (
                        <tr
                          key={falla.id}
                          className={`border-b border-[#1E293B]/50 hover:bg-[#0B0F19]/30 transition-colors ${
                            falla.resuelta === true ? 'opacity-60' : ''
                          }`}
                        >
                          <td className="py-3 px-4 text-gray-300 whitespace-nowrap">{falla.fecha}</td>
                          <td className="py-3 px-4 text-white font-medium">{falla.inversor}</td>
                          <td className="py-3 px-4 text-gray-300">{falla.caja}</td>
                          <td className="py-3 px-4 text-white font-medium">{strDisplay}</td>
                          <td className="py-3 px-4">
                            <span className={`text-xs px-1.5 py-0.5 rounded ${polaridadColor}`}>
                              {falla.polaridad || '-'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-white font-mono text-right">
                            {falla.amperios} A
                          </td>
                          <td className="py-3 px-4 text-gray-400 max-w-[200px] truncate">
                            {falla.nota || '-'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium border ${estadoColor}`}>
                              {estadoLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Contenido: Reincidencia */}
          {tabActiva === 'reincidencia' && (
            <div className="p-4">
              {reincidenciaFiltrada.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-lg">Sin reincidencia</p>
                  <p className="text-sm mt-1">Los strings que fallan repetidamente aparecerán aquí</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {reincidenciaFiltrada.map((r, i) => {
                    const key = `${r.inversor}-${r.caja}-${r.string_numero}`;
                    const estaExpandido = expandido === key;

                    return (
                      <div
                        key={key}
                        className={`rounded-lg border overflow-hidden ${colorSeveridad(r.severidad)}`}
                      >
                        {/* Cabecera clickeable */}
                        <button
                          onClick={() => toggleExpandir(key)}
                          className="w-full flex items-center justify-between p-4 text-left hover:opacity-80 transition-opacity"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex flex-col items-center justify-center w-12 h-12 rounded-lg bg-black/30 flex-shrink-0">
                              <span className="text-xs text-gray-500">#{i + 1}</span>
                              <span className="text-lg font-bold text-white">{r.total_fallas}</span>
                              <span className="text-[10px] text-gray-500">fallas</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white">
                                {r.inversor} / {r.caja} / {r.string_numero}
                              </p>
                              <div className="flex flex-wrap gap-2 mt-1">
                                <p className="text-xs opacity-70">
                                  Última: {r.ultima_fecha}
                                </p>
                                {r.polaridades_unicas.length > 0 && (
                                  <p className="text-xs opacity-70">
                                    Polaridad: {r.polaridades_unicas.join(', ')}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className={`hidden sm:inline-flex px-3 py-1.5 rounded-lg text-xs font-bold uppercase border ${colorSeveridad(r.severidad)}`}>
                              {r.severidad === 'critica' && '🚨 '}
                              {r.severidad === 'alta' && '⚠️ '}
                              {r.severidad}
                            </span>
                            <svg
                              className={`w-5 h-5 transition-transform duration-200 flex-shrink-0 ${estaExpandido ? 'rotate-180' : ''}`}
                              fill="none" stroke="currentColor" viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </button>

                        {/* Panel desplegable con detalle de cada evento */}
                        {estaExpandido && (
                          <div className="border-t border-white/10 bg-black/20 px-4 py-3">
                            <p className="text-xs text-gray-400 mb-3 font-medium uppercase tracking-wide">
                              Historial de fallas ({r.eventos.length} eventos)
                            </p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="border-b border-white/10">
                                    <th className="text-left py-2 px-2 text-gray-500 font-medium">#</th>
                                    <th className="text-left py-2 px-2 text-gray-500 font-medium">Fecha</th>
                                    <th className="text-left py-2 px-2 text-gray-500 font-medium">Polaridad</th>
                                    <th className="text-right py-2 px-2 text-gray-500 font-medium">Amperios</th>
                                    <th className="text-left py-2 px-2 text-gray-500 font-medium">Nota</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {r.eventos.map((evento, idx) => {
                                    const polColor = (evento.polaridad || '').toLowerCase().includes('neg')
                                      ? 'text-blue-400'
                                      : (evento.polaridad || '').toLowerCase().includes('pos')
                                        ? 'text-red-400'
                                        : 'text-gray-400';

                                    return (
                                      <tr key={idx} className="border-b border-white/5 hover:bg-white/5">
                                        <td className="py-2 px-2 text-gray-500">{idx + 1}</td>
                                        <td className="py-2 px-2 text-white font-mono">{evento.fecha}</td>
                                        <td className={`py-2 px-2 ${polColor}`}>{evento.polaridad || '-'}</td>
                                        <td className="py-2 px-2 text-white font-mono text-right">{evento.amperios} A</td>
                                        <td className="py-2 px-2 text-gray-400 truncate max-w-[150px]">{evento.nota || '-'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                            {r.eventos.length >= 2 && (
                              <div className="mt-3 pt-2 border-t border-white/5 flex flex-wrap gap-4 text-xs text-gray-500">
                                <span>Primera: <span className="text-white font-mono">{r.eventos[0].fecha}</span></span>
                                <span>Última: <span className="text-white font-mono">{r.eventos[r.eventos.length - 1].fecha}</span></span>
                                <span>Polaridades: <span className="text-white">{r.polaridades_unicas.join(', ') || '-'}</span></span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}