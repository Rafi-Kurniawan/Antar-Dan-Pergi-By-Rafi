import React, { Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Bike,
  Contrast,
  Eye,
  MessageCircle,
  Shield,
  ShoppingBasket,
  Sparkles,
  Store,
  Type,
} from 'lucide-react';
import { BuyerApp } from './components/buyer/BuyerApp';
import { ToastAndWaDrawer } from './components/ui/ToastAndWaDrawer';
import { supabase } from './lib/supabase';
import { useAppStore } from './store/useAppStore';
import type { Role } from './types/domain';

const MerchantApp = React.lazy(() =>
  import('./components/merchant/MerchantApp').then((m) => ({ default: m.MerchantApp }))
);
const CourierApp = React.lazy(() =>
  import('./components/courier/CourierApp').then((m) => ({ default: m.CourierApp }))
);
const AdminApp = React.lazy(() =>
  import('./components/admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);

const ROLES: { id: Role; label: string; short: string; icon: React.ReactNode }[] = [
  { id: 'pembeli', label: 'Pembeli', short: 'Pembeli', icon: <ShoppingBasket className="w-4 h-4" /> },
  { id: 'pedagang', label: 'Pedagang', short: 'Pedagang', icon: <Store className="w-4 h-4" /> },
  { id: 'kurir', label: 'Kurir', short: 'Kurir', icon: <Bike className="w-4 h-4" /> },
  { id: 'admin', label: 'Admin', short: 'Admin', icon: <Shield className="w-4 h-4" /> },
];

export function App() {
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const accessibility = useAppStore((s) => s.accessibility);
  const updateAccessibility = useAppStore((s) => s.updateAccessibility);
  const waLogs = useAppStore((s) => s.waLogs);
  const setWaDrawerOpen = useAppStore((s) => s.setWaDrawerOpen);
  const dbConnected = useAppStore((s) => s.dbConnected);
  const hydrateFromSupabase = useAppStore((s) => s.hydrateFromSupabase);

  const [a11yOpen, setA11yOpen] = useState(false);

  // Hydrate initial state from Supabase & subscribe to Realtime changes
  useEffect(() => {
    void hydrateFromSupabase();
    const client = supabase;
    if (!client) return;

    let refreshTimer: number | undefined;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        void hydrateFromSupabase();
      }, 450);
    };

    const channel = client
      .channel('ambil-dan-pergi-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pesanan' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rute' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'slot' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produk' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wa_notifications' }, scheduleRefresh)
      .subscribe();

    return () => {
      window.clearTimeout(refreshTimer);
      void client.removeChannel(channel);
    };
  }, [hydrateFromSupabase]);

  const unreadWa = waLogs.filter((w) => !w.dibaca).length;

  // Sync accessibility classes with document root (WCAG AA/AAA, Senior Large Text, AC-08 Reduced Motion)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('large-text', accessibility.largeText);
    root.classList.toggle('high-contrast', accessibility.highContrast);
    root.classList.toggle('reduced-motion', accessibility.reducedMotion);
  }, [accessibility]);

  return (
    <MotionConfig reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen bg-krem text-tanah flex flex-col">
        {/* Top Sticky Header */}
        <header className="no-print sticky top-0 z-40 bg-krem/95 backdrop-blur-md border-b border-daun/15">
          <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            {/* Brand */}
            <button
              onClick={() => setActiveRole('pembeli')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-10 h-10 rounded-[14px] bg-daun text-white flex items-center justify-center shadow-daun shrink-0">
                <span className="text-xl leading-none">🥬</span>
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-base sm:text-lg tracking-tight text-tanah">
                  Ambil dan Pergi
                </p>
                <p className="text-[11px] font-semibold text-daun hidden sm:flex items-center gap-1.5">
                  <span>Pre-order Lapak & Antar Gabungan</span>
                  {dbConnected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-daun-muda px-2 py-0.5 text-[10px] font-extrabold text-daun">
                      <span className="w-1.5 h-1.5 rounded-full bg-daun" />
                      Supabase Live
                    </span>
                  )}
                </p>
              </div>
            </button>

            {/* Role Switcher */}
            <div
              role="tablist"
              aria-label="Pilih peran demo"
              className="flex items-center gap-1 bg-white p-1 rounded-full border border-daun/20 shadow-sm order-3 sm:order-2 w-full sm:w-auto justify-between sm:justify-start"
            >
              {ROLES.map((r) => {
                const active = activeRole === r.id;
                return (
                  <button
                    key={r.id}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveRole(r.id)}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors ${
                      active
                        ? r.id === 'kurir'
                          ? 'bg-wortel text-white shadow-sm'
                          : r.id === 'admin'
                            ? 'bg-tanah text-white shadow-sm'
                            : 'bg-daun text-white shadow-sm'
                        : 'text-tanah hover:bg-daun-muda/60'
                    }`}
                  >
                    {r.icon}
                    <span>{r.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Utilities: Accessibility + Simulated WhatsApp Log */}
            <div className="flex items-center gap-2 order-2 sm:order-3 relative">
              <button
                onClick={() => setA11yOpen((o) => !o)}
                className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-full border text-xs font-extrabold transition-colors ${
                  accessibility.largeText || accessibility.highContrast || accessibility.reducedMotion
                    ? 'bg-kunyit text-tanah border-kunyit'
                    : 'bg-white text-tanah border-daun/20 hover:bg-daun-muda/50'
                }`}
                aria-label="Pengaturan aksesibilitas lansia"
                title="Aksesibilitas (Teks Besar, Kontras Tinggi, Kurangi Animasi)"
              >
                <Eye className="w-4 h-4" />
                <span className="hidden md:inline">Ramah Lansia</span>
              </button>

              <button
                onClick={() => setWaDrawerOpen(true)}
                className="relative inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full bg-daun-muda text-daun font-extrabold text-xs hover:bg-daun hover:text-white transition-colors"
                aria-label="Buka log notifikasi WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">WA Live</span>
                {unreadWa > 0 && (
                  <span className="min-w-[20px] h-[20px] px-1 rounded-full bg-cabai text-white text-[11px] font-extrabold flex items-center justify-center">
                    {unreadWa}
                  </span>
                )}
              </button>

              {/* Accessibility Popover */}
              {a11yOpen && (
                <div className="absolute right-0 top-12 w-72 bg-white rounded-[20px] shadow-daun-lg border border-daun/20 p-4 space-y-3 z-50">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-daun">
                    Aksesibilitas (Ramah Lansia & WCAG)
                  </p>
                  <button
                    onClick={() =>
                      updateAccessibility({ largeText: !accessibility.largeText })
                    }
                    className={`w-full flex items-center justify-between p-2.5 rounded-[14px] text-sm font-bold ${
                      accessibility.largeText ? 'bg-daun-muda text-daun' : 'bg-krem text-tanah'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Type className="w-4 h-4" />
                      Ukuran Teks Besar (20px)
                    </span>
                    <span>{accessibility.largeText ? 'Aktif' : 'Mati'}</span>
                  </button>
                  <button
                    onClick={() =>
                      updateAccessibility({ highContrast: !accessibility.highContrast })
                    }
                    className={`w-full flex items-center justify-between p-2.5 rounded-[14px] text-sm font-bold ${
                      accessibility.highContrast ? 'bg-daun-muda text-daun' : 'bg-krem text-tanah'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Contrast className="w-4 h-4" />
                      Mode Kontras Tinggi
                    </span>
                    <span>{accessibility.highContrast ? 'Aktif' : 'Mati'}</span>
                  </button>
                  <button
                    onClick={() =>
                      updateAccessibility({ reducedMotion: !accessibility.reducedMotion })
                    }
                    className={`w-full flex items-center justify-between p-2.5 rounded-[14px] text-sm font-bold ${
                      accessibility.reducedMotion ? 'bg-daun-muda text-daun' : 'bg-krem text-tanah'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      Matikan Animasi (AC-08)
                    </span>
                    <span>{accessibility.reducedMotion ? 'Aktif' : 'Mati'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 pt-5">
          {activeRole === 'pembeli' && <BuyerApp />}

          {activeRole !== 'pembeli' && (
            <Suspense
              fallback={
                <div className="grid sm:grid-cols-3 gap-4 py-8">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-44 rounded-[20px] bg-daun-muda/50 animate-pulse"
                    />
                  ))}
                </div>
              }
            >
              {activeRole === 'pedagang' && <MerchantApp />}
              {activeRole === 'kurir' && <CourierApp />}
              {activeRole === 'admin' && <AdminApp />}
            </Suspense>
          )}
        </main>

        <ToastAndWaDrawer />
      </div>
    </MotionConfig>
  );
}

export default App;
