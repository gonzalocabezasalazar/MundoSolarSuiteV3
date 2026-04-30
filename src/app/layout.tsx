'use client';

import { useState, useEffect } from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(240);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSidebarWidth(sidebarCollapsed ? 68 : 240);
  }, [sidebarCollapsed]);

  useEffect(() => { setMounted(true); }, []);

  return (
    <html lang="es" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          <Sidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />
          <div
            className="min-h-screen flex flex-col transition-all duration-300"
            style={{ marginLeft: mounted ? sidebarWidth : 240 }}
          >
            <Header />
            <main className="flex-1 p-6">{children}</main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
