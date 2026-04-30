'use client';

import { useState } from 'react';
import PlantaNav from '@/components/planta-nav';
import { plantas, mediciones, fallas } from '@/lib/mock-data';
import { obtenerResumenStrings, calcularSaludPlanta, bgClasificacion } from '@/lib/analysis-engine';

export default function PlantaResumenPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const planta = plantas.find(p => p.id === id);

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

  // Análisis
  const medicionesPlanta = mediciones.filter(m => m.planta_id === planta.id);
  const fallasPlanta = fallas.filter(f => f.planta_id === planta.id);
  const fallasActivas = fallasPlanta.filter(f => f.resuelta === false);
  const fallasResueltas = fallasPlanta.filter(f => f.resuelta === true);
  const salud = calcularSaludPlanta(planta.id, mediciones, fallas);
  const resumenStrings = obtenerResumenStrings(planta, mediciones);

  // Últimas 5 mediciones
  const ultimasMediciones = [...medicionesPlanta]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 5);

  // Últimas 5 fallas
  const ultimasFallas = [...fallasPlanta]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 5);

  // Total de strings según config_electrica
  const totalStrings = planta.config_electrica.reduce(
    (acc, inv) => acc + inv.cajas.reduce((acc2, caja) => acc2 + caja.num_strings, 0),
    0
  );

  const totalCajas = planta.config_electrica.reduce(
    (acc, inv) => acc + inv.cajas.length, 0
  );

  // Color de salud
  const saludColor = salud >= 80 ? 'text-green-400' : salud >= 60 ? 'text-yellow-400' : salud >= 40 ? 'text-orange-400' : 'text-red-400';
  const saludBg = salud >= 80 ? 'bg-green-500' : salud >= 60 ? 'bg-yellow-500' : salud >= 40 ? 'bg-orange-500' : 'bg-red-500';

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <PlantaNav plantaId={planta.id} plantaNombre={planta.nombre} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Tarjeta Info Principal */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">{planta.nombre}</h1>
              <p className="text-gray-400 mt-1">{planta.ubicacion}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1E293B] text-sm text-gray-300">
                <svg className="w-4 h-4 text-[#F4C430]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {planta.potencia_mw} MW
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1E293B] text-sm text-gray-300">
                {planta.tecnologia}
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium ${
                planta.estado === 'Operativo'
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
              }`}>
                <span className="w-2 h-2 rounded-full bg-current"></span>
                {planta.estado}
              </span>
            </div>
          </div>
        </div>

        {/* KPIs Principales */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Salud */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-2">Salud de planta</p>
            <div className="flex items-end gap-2">
              <span className={`text-3xl font-bold ${saludColor}`}>{salud}%</span>
            </div>
            <div className="mt-3 w-full bg-[#0B0F19] rounded-full h-2">
              <div
                className={`${saludBg} h-2 rounded-full transition-all duration-500`}
                style={{ width: `${salud}%` }}
              />
            </div>
          </div>

          {/* Strings operativos */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-2">Strings operativos</p>
            <div className="flex items-end gap-1">
              <span className="text-3xl font-bold text-green-400">{resumenStrings.operativos}</span>
              <span className="text-gray-500 text-lg">/ {resumenStrings.total_strings}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {resumenStrings.con_problema} con problema · {resumenStrings.sin_datos} sin datos
            </p>
          </div>

          {/* Fallas activas */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-2">Fallas activas</p>
            <span className={`text-3xl font-bold ${fallasActivas.length > 0 ? 'text-red-400' : 'text-green-400'}`}>
              {fallasActivas.length}
            </span>
            <p className="text-xs text-gray-500 mt-2">
              {fallasResueltas.length} resueltas · {fallasPlanta.length} totales
            </p>
          </div>

          {/* Mediciones */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <p className="text-sm text-gray-400 mb-2">Mediciones</p>
            <span className="text-3xl font-bold text-white">{medicionesPlanta.length}</span>
            <p className="text-xs text-gray-500 mt-2">
              registradas en sistema
            </p>
          </div>
        </div>

        {/* Fila media: Estructura + Últimas fallas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Estructura Eléctrica */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#F4C430]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              Estructura Eléctrica
            </h2>
            <div className="space-y-3">
              <div className="flex gap-6 text-sm">
                <div className="flex items-center gap-2 text-gray-300">
                  <span className="w-2 h-2 rounded-full bg-[#F4C430]"></span>
                  {planta.config_electrica.length} Inversores
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  {totalCajas} Cajas
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <span className="w-2 h-2 rounded-full bg-purple-400"></span>
                  {totalStrings} Strings
                </div>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {planta.config_electrica.map((inv) => (
                  <div key={inv.numero} className="bg-[#0B0F19] rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-2 h-2 rounded-full bg-[#F4C430]"></span>
                      <span className="text-sm font-medium text-white">Inv-{inv.numero}</span>
                      <span className="text-xs text-gray-500 ml-auto">{inv.cajas.length} cajas</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {inv.cajas.map((caja) => {
                        const stringsDeCaja = [];
                        for (let s = 1; s <= caja.num_strings; s++) {
                          const key = `Inv-${inv.numero}|${caja.nombre}|${s}`;
                          const diag = resumenStrings.diagnostico_por_string.get(key);
                          stringsDeCaja.push({ num: s, diag });
                        }

                        const conProblema = stringsDeCaja.filter(s => s.diag && s.diag.clasificacion !== 'Operativo (+/-5%)').length;

                        return (
                          <div
                            key={caja.nombre}
                            className={`px-2.5 py-1.5 rounded-md border text-xs ${
                              conProblema > 0
                                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                                : 'bg-[#111827] border-[#1E293B] text-gray-300'
                            }`}
                          >
                            <span className="font-medium">{caja.nombre}</span>
                            <span className="text-gray-500 ml-1">({caja.num_strings} str)</span>
                            {conProblema > 0 && (
                              <span className="ml-1 text-red-400 font-medium">⚠ {conProblema}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Últimas Fallas */}
          <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              Últimas Fallas
              <span className="ml-auto text-sm font-normal text-gray-400">
                {fallasPlanta.length} total
              </span>
            </h2>

            {ultimasFallas.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <svg className="w-10 h-10 mx-auto mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p>Sin fallas registradas</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {ultimasFallas.map((falla) => {
                  const estadoLabel = falla.resuelta === false ? 'Activa' : falla.resuelta === true ? 'Resuelta' : 'Registrada';
                  const estadoColor = falla.resuelta === false
                    ? 'bg-red-500/20 text-red-400'
                    : falla.resuelta === true
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-gray-500/20 text-gray-400';

                  return (
                    <div
                      key={falla.id}
                      className="flex items-center justify-between p-3 rounded-lg border bg-[#0B0F19]/30 border-[#1E293B]/50"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-white font-medium">
                            {falla.inversor} / {falla.caja} / S{falla.string}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${estadoColor}`}>
                            {estadoLabel}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          {falla.fecha} · {falla.amperios}A · {falla.nota || 'Sin nota'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <a
              href={`/plantas/${planta.id}/fusibles`}
              className="block mt-4 text-center text-sm text-[#F4C430] hover:underline py-2 rounded-lg bg-[#0B0F19] border border-[#1E293B] transition-colors hover:border-[#F4C430]/30"
            >
              Ver todas las fallas →
            </a>
          </div>
        </div>

        {/* Últimas Mediciones */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
            </svg>
            Últimas Mediciones
            <span className="ml-auto text-sm font-normal text-gray-400">
              {medicionesPlanta.length} total
            </span>
          </h2>

          {ultimasMediciones.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <svg className="w-10 h-10 mx-auto mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p>Sin mediciones registradas</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#1E293B]">
                    <th className="text-left py-2.5 px-3 text-gray-400 font-medium">Fecha</th>
                    <th className="text-left py-2.5 px-3 text-gray-400 font-medium">String</th>
                    <th className="text-left py-2.5 px-3 text-gray-400 font-medium">Amperios</th>
                    <th className="text-left py-2.5 px-3 text-gray-400 font-medium">Irradiancia</th>
                    <th className="text-left py-2.5 px-3 text-gray-400 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {ultimasMediciones.map((med) => {
                    const ubicacion = med.inversor && med.caja && med.string_numero
                      ? `${med.inversor} / ${med.caja} / S${med.string_numero}`
                      : med.string_id || 'Sin ID';

                    return (
                      <tr key={med.id} className="border-b border-[#1E293B]/50 hover:bg-[#0B0F19]/50">
                        <td className="py-2.5 px-3 text-gray-300">{med.fecha}</td>
                        <td className="py-2.5 px-3 text-white font-medium text-xs">
                          {ubicacion}
                        </td>
                        <td className="py-2.5 px-3 text-white font-mono">{med.amperios} A</td>
                        <td className="py-2.5 px-3 text-gray-300">{med.irradiancia_wm2} W/m²</td>
                        <td className="py-2.5 px-3">
                          <span className="text-xs text-gray-500">Ver campaña</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <a
            href={`/plantas/${planta.id}/campania`}
            className="block mt-4 text-center text-sm text-[#F4C430] hover:underline py-2 rounded-lg bg-[#0B0F19] border border-[#1E293B] transition-colors hover:border-[#F4C430]/30"
          >
            Ver todas las mediciones →
          </a>
        </div>

        {/* Info Técnica */}
        <div className="bg-[#111827] border border-[#1E293B] rounded-xl p-5">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Configuración Técnica
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <InfoItem label="Módulo" value={planta.modulo} />
            <InfoItem label="Pmax" value={`${planta.pmax_w} W`} />
            <InfoItem label="Isc STC" value={`${planta.isc_stc_a} A`} />
            <InfoItem label="Impp STC" value={`${planta.impp_stc_a} A`} />
            <InfoItem label="Paneles/String" value={String(planta.panels_por_string || '-')} />
            <InfoItem label="Capacidad" value={planta.capacidad} />
            <InfoItem label="Umbral Alerta" value={`${planta.umbral_alerta_pct}%`} />
            <InfoItem label="Umbral Crítico" value={`${planta.umbral_critico_pct}%`} />
          </div>
          {planta.observaciones && (
            <div className="mt-4 pt-4 border-t border-[#1E293B]">
              <p className="text-sm text-gray-400">
                <span className="font-medium text-gray-300">Observaciones: </span>
                {planta.observaciones}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className="text-sm text-white font-medium">{value || '-'}</p>
    </div>
  );
}