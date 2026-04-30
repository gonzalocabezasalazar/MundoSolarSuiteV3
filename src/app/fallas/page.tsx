'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Zap, CalendarDays } from 'lucide-react';

export default function FallasPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--warn)]/10">
          <Zap className="h-5 w-5 text-[var(--warn)]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Fusibles y Fallas</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Control y seguimiento de fallas de fusibles</p>
        </div>
      </div>
      <Card>
        <CardContent className="p-12 text-center">
          <CalendarDays className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4 opacity-30" />
          <p className="text-lg font-semibold text-[var(--foreground)]">Módulo en desarrollo</p>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">El registro de fallas estará disponible en la Fase 2.</p>
        </CardContent>
      </Card>
    </div>
  );
}
