'use client';
import { Card, CardContent } from '@/components/ui/card';
import { Settings, CalendarDays } from 'lucide-react';
export default function ConfigPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--surface2)]">
          <Settings className="h-5 w-5 text-[var(--muted-foreground)]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--foreground)]">Configuración</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Administración del sistema</p>
        </div>
      </div>
      <Card>
        <CardContent className="p-12 text-center">
          <CalendarDays className="h-12 w-12 mx-auto text-[var(--muted-foreground)] mb-4 opacity-30" />
          <p className="text-lg font-semibold text-[var(--foreground)]">Módulo en desarrollo</p>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">CRUD de plantas, usuarios y técnicos disponible en la Fase 5.</p>
        </CardContent>
      </Card>
    </div>
  );
}
