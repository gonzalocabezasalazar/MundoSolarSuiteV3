'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { plantas, fallas, mediciones } from '@/lib/mock-data';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Building2, MapPin, Sun, Cpu, ChevronRight,
  Activity, AlertTriangle, Filter,
} from 'lucide-react';

const getPlantHealth = (plantaId: string) => {
  const med = mediciones.filter(m => m.planta_id === plantaId);
  const fallasCount = fallas.filter(f => f.planta_id === plantaId).length;
  if (med.length === 0) return { salud: 100, normales: 0, alertas: 0, criticos: 0, fallas: fallasCount, i_promedio: 0, hasMediciones: false };
  const avg = med.reduce((a, m) => a + m.amperios, 0) / med.length;
  const normales = Math.floor(med.length * 0.75);
  const alertas = Math.floor(med.length * 0.15);
  const criticos = med.length - normales - alertas;
  const salud = Math.round((normales / med.length) * 100);
  return { salud, normales, alertas, criticos, fallas: fallasCount, i_promedio: avg, hasMediciones: true };
};

function HealthBar({ value, hasMediciones }: { value: number; hasMediciones: boolean }) {
  if (!hasMediciones) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 rounded-full bg-[var(--surface2)] overflow-hidden">
          <div className="h-full rounded-full bg-[var(--ok)]" style={{ width: '100%' }} />
        </div>
        <span className="text-xs font-bold text-[var(--ok)]">100%</span>
        <span className="text-[10px] text-[var(--muted-foreground)]">Sin mediciones</span>
      </div>
    );
  }
  const color = value >= 80 ? 'var(--ok)' : value >= 60 ? 'var(--warn)' : 'var(--crit)';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-[var(--surface2)] overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="text-xs font-bold" style={{ color }}>{value}%</span>
    </div>
  );
}

export default function PlantasPage() {
  const router = useRouter();
  const [filter, setFilter] = useState('Todos');
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const activePlantas = plantas.filter(p => p.estado === 'Activa');

  const filtered = filter === 'Todos'
    ? activePlantas
    : activePlantas.filter(p => p.nombre === filter);

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-[var(--surface2)] rounded-lg w-64" />
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-[var(--surface2)]" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-[var(--muted-foreground)]" />
          <span className="text-sm text-[var(--muted-foreground)]">Filtrar:</span>
          <div className="flex gap-1 flex-wrap">
            <Button variant={filter === 'Todos' ? 'default' : 'ghost'} size="sm" className="text-xs h-7" onClick={() => setFilter('Todos')}>Todos</Button>
            {activePlantas.map(p => (
              <Button key={p.id} variant={filter === p.nombre ? 'default' : 'ghost'} size="sm" className="text-xs h-7" onClick={() => setFilter(p.nombre)}>{p.nombre}</Button>
            ))}
          </div>
        </div>
        <span className="text-xs text-[var(--muted-foreground)]">{filtered.length} planta{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <Card><CardContent className="p-8 text-center"><p className="text-sm text-[var(--muted-foreground)]">No se encontraron plantas con este filtro.</p></CardContent></Card>
        )}

        {filtered.map((planta) => {
          const health = getPlantHealth(planta.id);
          return (
            <Card key={planta.id} className="overflow-hidden transition-all hover:shadow-md cursor-pointer" onClick={() => router.push(`/plantas/${planta.id}`)}>
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg" style={{ background: 'rgba(59,130,246,0.1)' }}>
                    <Building2 className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-[var(--foreground)]">{planta.nombre}</h3>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-[var(--muted-foreground)] flex items-center gap-1"><MapPin className="h-3 w-3" />{planta.ubicacion}</span>
                      <span className="text-xs text-[var(--muted-foreground)]">{planta.potencia_mw} MW</span>
                      <span className="text-xs text-[var(--muted-foreground)]">{planta.tecnologia}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge variant="ok" className="text-[10px]">Activa</Badge>
                  <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
                </div>
              </div>
              <div className="border-t border-[var(--border)] px-4 py-3" style={{ background: 'rgba(30,41,59,0.3)' }}>
                <div className="flex items-center gap-4">
                  <div className="flex-1"><HealthBar value={health.salud} hasMediciones={health.hasMediciones} /></div>
                  <div className="flex gap-2 flex-shrink-0">
                    {health.hasMediciones ? (
                      <>
                        <Badge variant="ok" className="text-[10px]">{health.normales} OK</Badge>
                        <Badge variant="warn" className="text-[10px]">{health.alertas} !</Badge>
                        <Badge variant="crit" className="text-[10px]">{health.criticos} x</Badge>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}