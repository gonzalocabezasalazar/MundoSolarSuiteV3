'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, CalendarDays } from 'lucide-react';

export default function MedicionesPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--ok)]/10">
          <Activity className="h-5 w-5 text-[var(--ok)]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Campaña de Mediciones</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Registro y análisis de mediciones de strings</p>
        </div>
      </div>
      <Card>
        <CardContent className="p-12 text-center">
          <CalendarDays className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4 opacity-30" />
          <p className="text-lg font-semibold text-[var(--foreground)]">Módulo en desarrollo</p>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">El formulario de ingreso de mediciones estará disponible en la Fase 2.</p>
        </CardContent>
      </Card>
    </div>
  );
}
