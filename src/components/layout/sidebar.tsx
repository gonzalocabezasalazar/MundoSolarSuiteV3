'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  Activity,
  Zap,
  AlertTriangle,
  FileText,
  Bot,
  Settings,
  Sun,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';

const mainNav = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Plantas', href: '/plantas', icon: Building2, badge: 0 },
  { label: 'Mediciones', href: '/mediciones', icon: Activity, badge: 0 },
  { label: 'Fallas', href: '/fallas', icon: Zap, badge: 3 },
  { label: 'Strings en Observación', href: '/strings', icon: AlertTriangle, badge: 8 },
  { label: 'Informes', href: '/informes', icon: FileText, badge: 0 },
  { label: 'Agente IA', href: '/agente-ia', icon: Bot, badge: 0 },
];

const adminNav = [
  { label: 'Configuración', href: '/config', icon: Settings },
];

export function useSidebarWidth() {
  const [collapsed, setCollapsed] = useState(false);
  return { collapsed, setCollapsed, width: collapsed ? 68 : 240 };
}

export function Sidebar({ collapsed, setCollapsed }: { collapsed: boolean; setCollapsed: (v: boolean) => void }) {
  const pathname = usePathname();
  const width = collapsed ? 68 : 240;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <aside
      className="fixed top-0 left-0 h-screen flex flex-col z-40 border-r border-[var(--border)] bg-[var(--sidebar-bg)] transition-all duration-300 overflow-hidden"
      style={{ width }}
    >
      {/* ── Branding ── */}
      <div className={cn('px-3 py-4 flex items-center gap-3', collapsed ? 'px-3 justify-center' : 'px-5')}>
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex-shrink-0">
          <Sun className="h-5 w-5 text-[var(--warn)]" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-base font-bold text-[var(--foreground)] tracking-tight truncate">
              Mundo Solar
            </h1>
            <p className="text-[10px] text-[var(--muted-foreground)] truncate">
              Suite de Gestión
            </p>
          </div>
        )}
      </div>

      <Separator className="mx-3" />

      {/* ── Navigation ── */}
      <ScrollArea className="flex-1 px-2 py-3">
        <div className="space-y-1">
          {!collapsed && (
            <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
              Principal
            </p>
          )}
          {collapsed && <div className="py-1" />}

          {mainNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative',
                  active
                    ? 'bg-[var(--accent)]/10 text-[var(--accent)]'
                    : 'text-[var(--muted-foreground)] hover:bg-[var(--surface2)] hover:text-[var(--foreground)]',
                  collapsed && 'justify-center px-2'
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className={cn('h-5 w-5 flex-shrink-0', active && 'text-[var(--accent)]')} />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge > 0 && (
                  <Badge variant="crit" className="ml-auto text-[10px] px-1.5 py-0 min-w-[20px] text-center">
                    {item.badge}
                  </Badge>
                )}
                {collapsed && item.badge > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--crit)] text-white text-[9px] flex items-center justify-center font-bold">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Admin Section */}
          <div className="pt-3">
            {!collapsed && (
              <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
                Administración
              </p>
            )}
            {collapsed && <div className="py-1" />}
            {adminNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                    active
                      ? 'bg-[var(--accent)]/10 text-[var(--accent)]'
                      : 'text-[var(--muted-foreground)] hover:bg-[var(--surface2)] hover:text-[var(--foreground)]',
                    collapsed && 'justify-center px-2'
                  )}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="h-5 w-5 flex-shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      </ScrollArea>

      {/* ── Collapse Toggle ── */}
      <Separator className="mx-3" />
      <div className="px-2 py-2">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[var(--muted-foreground)] hover:bg-[var(--surface2)] hover:text-[var(--foreground)] transition-all w-full',
            collapsed && 'justify-center px-2'
          )}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          {!collapsed && <span>Colapsar</span>}
        </button>
      </div>
    </aside>
  );
}
