'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Moon,
  User,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/plantas': 'Plantas',
  '/mediciones': 'Mediciones',
  '/fallas': 'Fallas',
  '/strings': 'Strings en Observacion',
  '/informes': 'Informes',
  '/agente-ia': 'Agente IA',
  '/config': 'Configuracion',
  '/login': 'Iniciar Sesion',
  '/diagnostico': 'Diagnostico',
};

export function Header() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const title = pageTitles[pathname] || 'Mundo Solar Suite';

  useEffect(() => { setMounted(true); }, []);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-14 px-6 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">{title}</h2>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="text-xs font-semibold text-[var(--muted-foreground)] hover:text-[var(--foreground)] h-8 px-2">
          ES
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setTheme(mounted && theme === 'dark' ? 'light' : 'dark')}
        >
          {mounted && theme === 'dark' ? <Moon className="h-4 w-4" /> : <span className="h-4 w-4 text-sm">&#9728;</span>}
        </Button>

        <Button variant="ghost" size="icon" className="h-8 w-8 relative">
          <Bell className="h-4 w-4" />
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--crit)] text-white text-[9px] flex items-center justify-center font-bold">
            3
          </span>
        </Button>

        <div className="flex items-center gap-2 ml-2 pl-3 border-l border-[var(--border)]">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[var(--accent)]/10">
            <User className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-[var(--foreground)] leading-tight">Gonzalo Cabezas</p>
            <p className="text-[10px] text-[var(--muted-foreground)]">Admin</p>
          </div>
        </div>
      </div>
    </header>
  );
}