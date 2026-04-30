'use client';

import { useState, useEffect, useMemo } from 'react';
import { plantas, fallas, mediciones, tecnicos } from '@/lib/mock-data';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Zap,
  Activity,
  Sun,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Users,
  ChevronRight,
  MapPin,
  Cpu,
  Calendar,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

// Calculate KPIs
const totalPlantas = plantas.filter(p => p.estado === 'Activa').length;
const totalFallas = fallas.length;
const totalMediciones = mediciones.length;
const totalTecnicos = tecnicos.length;
const potenciaTotal = plantas.reduce((acc, p) => acc + p.potencia_mw, 0);

const kpis = [
  { label: 'Plantas Activas', value: totalPlantas, icon: Building2, color: 'var(--accent)', bg: 'var(--accent)/10' },
  { label: 'Fallas Registradas', value: totalFallas, icon: Zap, color: 'var(--crit)', bg: 'var(--crit)/10' },
  { label: 'Mediciones', value: totalMediciones, icon: Activity, color: 'var(--ok)', bg: 'var(--ok)/10' },
  { label: 'Tecnicos O&M', value: totalTecnicos, icon: Users, color: 'var(--warn)', bg: 'var(--warn)/10' },
  { label: 'Potencia Total', value: `${potenciaTotal.toFixed(1)} MW`, icon: Sun, color: 'var(--gold)', bg: 'var(--gold)/10' },
];

// Deterministic delta based on planta id (no Math.random!)
const getDelta = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
  }
  return Number(((hash % 50) / 10).toFixed(1));
};

// Health per plant — fully deterministic
const getPlantHealth = (plantaId: string) => {
  const med = mediciones.filter(m => m.planta_id === plantaId);
  if (med.length === 0) return { salud: 100, normales: 0, alertas: 0, criticos: 0, fallas: 0, delta: 0 };
  const avg = med.reduce((a, m) => a + m.amperios, 0) / med.length;
  const normales = Math.floor(med.length * 0.75);
  const alertas = Math.floor(med.length * 0.15);
  const criticos = med.length - normales - alertas;
  const salud = Math.round((normales / med.length) * 100);
  const fallasCount = fallas.filter(f => f.planta_id === plantaId).length;
  const delta = getDelta(plantaId);
  return { salud, normales, alertas, criticos, fallas: fallasCount, delta, i_promedio: avg };
};

function HealthGauge({ value }: { value: number }) {
  const color = value >= 80 ? 'var(--ok)' : value >= 60 ? 'var(--warn)' : 'var(--crit)';
  return (
    <div className="flex items-center gap-2">
      <div className="relative w-12 h-12">
        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
          <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="var(--surface2)" strokeWidth="3" />
          <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={color} strokeWidth="3" strokeDasharray={`${value}, 100`} strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[var(--foreground)]">{value}%</span>
      </div>
    </div>
  );
}

// Inner content — only renders on client
function DashboardContent() {
  const router = useRouter();
  const activePlantas = plantas.filter(p => p.estado === 'Activa');

  const plantHealthMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof getPlantHealth>> = {};
    activePlantas.forEach(p => { map[p.id] = getPlantHealth(p.id); });
    return map;
  }, []);

  return (
    <div className="space-y-6">
      {/* ── KPIs ── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="overflow-hidden hover:shadow-md transition-shadow">
              <div className="h-1" style={{ background: kpi.color }} />
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wide">{kpi.label}</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: kpi.color }}>{kpi.value}</p>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg" style={{ background: kpi.bg }}>
                    <Icon className="h-5 w-5" style={{ color: kpi.color }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ── Plant Cards ── */}
      <div>
        <h3 className="text-base font-semibold text-[var(--foreground)] mb-4">Portafolio de Plantas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activePlantas.map((planta) => {
            const health = plantHealthMap[planta.id];
            return (
              <Card key={planta.id} className="group hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer" onClick={() => router.push(`/plantas/${planta.id}`)}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-semibold text-base text-[var(--foreground)]">{planta.nombre}</h4>
                      <div className="flex items-center gap-1 mt-1 text-xs text-[var(--muted-foreground)]">
                        <MapPin className="h-3 w-3" />
                        {planta.ubicacion}
                      </div>
                    </div>
                    <Badge variant="ok" className="text-[10px]">Activa</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="flex items-center gap-2">
                      <Sun className="h-3.5 w-3.5 text-[var(--warn)]" />
                      <span className="text-xs text-[var(--muted-foreground)]">{planta.potencia_mw} MWp</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span className="text-xs text-[var(--muted-foreground)]">{planta.tecnologia}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                      <span className="text-xs text-[var(--muted-foreground)]">{planta.fecha_registro}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {health.delta >= 0 ? (
                        <TrendingUp className="h-3.5 w-3.5 text-[var(--ok)]" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5 text-[var(--crit)]" />
                      )}
                      <span className={`text-xs font-medium ${health.delta >= 0 ? 'text-[var(--ok)]' : 'text-[var(--crit)]'}`}>
                        {health.delta >= 0 ? '+' : ''}{health.delta.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                    <div className="flex items-center gap-3">
                      <HealthGauge value={health.salud} />
                      <div className="flex gap-2">
                        <Badge variant="ok" className="text-[10px] px-1.5">{health.normales} OK</Badge>
                        <Badge variant="warn" className="text-[10px] px-1.5">{health.alertas} ⚠</Badge>
                        <Badge variant="crit" className="text-[10px] px-1.5">{health.criticos} ✗</Badge>
                      </div>
                    </div>
                  </div>

                  {health.fallas > 0 && (
                    <div className="mt-3 flex items-center gap-2 text-xs">
                      <AlertTriangle className="h-3.5 w-3.5 text-[var(--crit)]" />
                      <span className="text-[var(--crit)] font-medium">{health.fallas} falla{health.fallas > 1 ? 's' : ''}</span>
                    </div>
                  )}

                  <button onClick={(e) => { e.stopPropagation(); router.push(`/plantas/${planta.id}`); }} className="mt-4 flex items-center justify-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline pt-2 w-full">
                    Ver detalles <ChevronRight className="h-3 w-3" />
                  </button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[var(--surface2)]" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-[var(--surface2)]" />
          ))}
        </div>
      </div>
    );
  }

  return <DashboardContent />;
}
