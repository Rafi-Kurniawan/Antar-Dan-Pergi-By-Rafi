import React, { Suspense, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Bike,
  Contrast,
  Eye,
  KeyRound,
  LogOut,
  MessageCircle,
  Shield,
  Sparkles,
  Store,
  Type,
  User,
} from 'lucide-react';
import { RoleLoginGate } from './components/auth/RoleLoginGate';
import { BuyerApp } from './components/buyer/BuyerApp';
import { ToastAndWaDrawer } from './components/ui/ToastAndWaDrawer';
import { getRoleHomePath, useAppRoute } from './lib/router';
import { supabase } from './lib/supabase';
import { useAppStore } from './store/useAppStore';
import { useAuthStore, type StaffRole } from './store/useAuthStore';

const MerchantApp = React.lazy(() =>
  import('./components/merchant/MerchantApp').then((m) => ({ default: m.MerchantApp }))
);
const CourierApp = React.lazy(() =>
  import('./components/courier/CourierApp').then((m) => ({ default: m.CourierApp }))
);
const AdminApp = React.lazy(() =>
  import('./components/admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);

const ROLE_BADGE: Record<StaffRole, { label: string; color: string; icon: React.ReactNode }> = {
  pedagang: { label: 'Portal Pedagang', color: 'bg-daun text-white', icon: <Store className="w-4 h-4" /> },
  kurir: { label: 'Portal Kurir', color: 'bg-wortel text-white', icon: <Bike className="w-4 h-4" /> },
  admin: { label: 'Portal Admin', color: 'bg-tanah text-white', icon: <Shield className="w-4 h-4" /> },
};

export function App() {
  const { page, navigate } = useAppRoute();

  const accessibility = useAppStore((s) => s.accessibility);
  const updateAccessibility = useAppStore((s) => s.updateAccessibility);
  const waLogs = useAppStore((s) => s.waLogs);
  const setWaDrawerOpen = useAppStore((s) => s.setWaDrawerOpen);
  const dbConnected = useAppStore((s) => s.dbConnected);
  const hydrateFromSupabase = useAppStore((s) => s.hydrateFromSupabase);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const showToast = useAppStore((s) => s.showToast);

  const initAuth = useAuthStore((s) => s.initAuth);
  const authRole = useAuthStore((s) => s.role);
  const authProfile = useAuthStore((s) => s.profile);
  const buyerProfile = useAuthStore((s) => s.buyerProfile);
  const signOut = useAuthStore((s) => s.signOut);

  const [a11yOpen, setA11yOpen] = useState(false);

  const unreadWa = waLogs.filter((w) => !w.dibaca).length;

  // Initialize Supabase Auth listener
  useEffect(() => initAuth(), [initAuth]);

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

  // Sync accessibility classes with document root
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('large-text', accessibility.largeText);
    root.classList.toggle('high-contrast', accessibility.highContrast);
    root.classList.toggle('reduced-motion', accessibility.reducedMotion);
  }, [accessibility]);

  const handleLogout = async () => {
    const wasBuyer = authRole === 'pembeli';
    await signOut();
    showToast('Berhasil keluar', 'Sesi akun telah diakhiri dengan aman.');
    navigate(wasBuyer ? '/' : '/login');
  };

  const isStaffPage = page === 'pedagang' || page === 'kurir' || page === 'admin';
  const isStaffRoleLoggedIn =
    authRole === 'pedagang' || authRole === 'kurir' || authRole === 'admin';

  return (
    <MotionConfig reducedMotion={accessibility.reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen bg-krem text-tanah flex flex-col">
        {/* Top Sticky Header — tailored cleanly per page/role */}
        <header className="no-print sticky top-0 z-40 bg-krem/95 backdrop-blur-md border-b border-daun/15">
          <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
            {/* Brand */}
            <button
              onClick={() =>
                navigate(
                  page === 'pembeli'
                    ? '/'
                    : isStaffRoleLoggedIn
                      ? getRoleHomePath(authRole)
                      : '/'
                )
              }
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-11 h-11 rounded-full overflow-hidden bg-krem ring-2 ring-daun/30 shadow-daun shrink-0">
                <img
                  src="/images/logo-laa.jpg"
                  alt="Logo Lapak Ambil dan Antar (LAA)"
                  className="w-full h-full object-cover scale-[1.28]"
                />
              </div>
              <div className="leading-tight">
                <p className="font-extrabold text-sm sm:text-base lg:text-lg tracking-tight text-tanah">
                  Lapak Ambil dan Antar <span className="text-daun">(LAA)</span>
                </p>
                <p className="text-[11px] font-semibold text-daun hidden sm:flex items-center gap-1.5">
                  <span>Pre-order Sayur & Antar Gabungan Kebumen</span>
                  {dbConnected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-daun-muda px-2 py-0.5 text-[10px] font-extrabold text-daun">
                      <span className="w-1.5 h-1.5 rounded-full bg-daun" />
                      Supabase Live
                    </span>
                  )}
                </p>
              </div>
            </button>

            {/* Center Role Indicator when inside authenticated staff page */}
            {isStaffPage && isStaffRoleLoggedIn && authRole === page && authProfile && (
              <div className="hidden md:flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-full border border-daun/20 shadow-sm">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold ${ROLE_BADGE[authRole].color}`}
                >
                  {ROLE_BADGE[authRole].icon}
                  {ROLE_BADGE[authRole].label}
                </span>
                <span className="text-xs font-bold text-tanah pr-1">{authProfile.nama}</span>
              </div>
            )}

            {/* Right Utilities */}
            <div className="flex items-center gap-2 relative">
              {page === 'pembeli' && (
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
              )}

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

              {/* Auth Action Button */}
              {isStaffRoleLoggedIn && authProfile ? (
                <div className="flex items-center gap-1.5">
                  {page !== authRole && (
                    <button
                      onClick={() => navigate(getRoleHomePath(authRole))}
                      className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full text-xs font-extrabold ${ROLE_BADGE[authRole].color}`}
                    >
                      {ROLE_BADGE[authRole].icon}
                      <span className="hidden sm:inline">{ROLE_BADGE[authRole].label}</span>
                    </button>
                  )}
                  {isStaffPage && (
                    <button
                      onClick={() => navigate('/')}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-full bg-white border border-daun/20 text-xs font-bold text-tanah hover:bg-daun-muda/50"
                    >
                      Lihat Toko
                    </button>
                  )}
                  <button
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-full bg-cabai-muda text-cabai text-xs font-extrabold hover:bg-cabai hover:text-white transition-colors"
                    title={`Keluar dari ${authProfile.email}`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Keluar</span>
                  </button>
                </div>
              ) : authRole === 'pembeli' && buyerProfile ? (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      navigate('/');
                      setBuyerScreen('profil');
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full bg-daun text-white text-xs font-extrabold shadow-sm hover:bg-daun-gelap transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span className="max-w-[110px] truncate">
                      {buyerProfile.nama || 'Profil Saya'}
                    </span>
                  </button>
                  <button
                    onClick={() => void handleLogout()}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-full bg-cabai-muda text-cabai text-xs font-extrabold hover:bg-cabai hover:text-white transition-colors"
                    title={`Keluar dari ${buyerProfile.email}`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Keluar</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  {page === 'pembeli' && (
                    <button
                      onClick={() => setBuyerScreen('profil')}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full bg-daun text-white font-extrabold text-xs hover:bg-daun-gelap transition-colors shadow-sm"
                    >
                      <User className="w-4 h-4" />
                      <span>Masuk Pembeli</span>
                    </button>
                  )}
                  {page !== 'login' && (
                    <button
                      onClick={() => navigate('/login')}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-full bg-white border border-daun/25 text-tanah font-extrabold text-xs hover:bg-tanah hover:text-white transition-colors"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span className="hidden sm:inline">Portal Mitra</span>
                    </button>
                  )}
                </div>
              )}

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

        {/* Main Workspace — Separated Routes & RBAC Gates */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 pt-5">
          {page === 'pembeli' && <BuyerApp />}

          {page === 'login' && <RoleLoginGate />}

          {page === 'pedagang' && (
            <RoleLoginGate requiredRole="pedagang">
              <Suspense fallback={<PageSkeleton />}>
                <MerchantApp />
              </Suspense>
            </RoleLoginGate>
          )}

          {page === 'kurir' && (
            <RoleLoginGate requiredRole="kurir">
              <Suspense fallback={<PageSkeleton />}>
                <CourierApp />
              </Suspense>
            </RoleLoginGate>
          )}

          {page === 'admin' && (
            <RoleLoginGate requiredRole="admin">
              <Suspense fallback={<PageSkeleton />}>
                <AdminApp />
              </Suspense>
            </RoleLoginGate>
          )}
        </main>

        {/* Dedicated Staff Portal Footer on Buyer Page */}
        {page === 'pembeli' && (
          <footer className="no-print mt-auto border-t border-daun/15 bg-white/70">
            <div className="max-w-6xl mx-auto px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-tanah-muda">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-daun/25 shrink-0">
                  <img
                    src="/images/logo-laa.jpg"
                    alt="LAA"
                    className="w-full h-full object-cover scale-[1.28]"
                  />
                </div>
                <p className="font-semibold">
                  © Lapak Ambil dan Antar (LAA) · Kebumen, Jawa Tengah
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-tanah">Portal Khusus (Wajib Login):</span>
                <button
                  onClick={() => navigate('/pedagang')}
                  className="inline-flex items-center gap-1 rounded-full bg-daun-muda px-3 py-1.5 font-extrabold text-daun hover:bg-daun hover:text-white transition-colors"
                >
                  <Store className="w-3.5 h-3.5" />
                  /pedagang
                </button>
                <button
                  onClick={() => navigate('/kurir')}
                  className="inline-flex items-center gap-1 rounded-full bg-wortel-muda px-3 py-1.5 font-extrabold text-wortel hover:bg-wortel hover:text-white transition-colors"
                >
                  <Bike className="w-3.5 h-3.5" />
                  /kurir
                </button>
                <button
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-1 rounded-full bg-krem-gelap px-3 py-1.5 font-extrabold text-tanah hover:bg-tanah hover:text-white transition-colors"
                >
                  <Shield className="w-3.5 h-3.5" />
                  /admin
                </button>
              </div>
            </div>
          </footer>
        )}

        <ToastAndWaDrawer />
      </div>
    </MotionConfig>
  );
}

const PageSkeleton: React.FC = () => (
  <div className="grid sm:grid-cols-3 gap-4 py-8">
    {[1, 2, 3].map((n) => (
      <div key={n} className="h-44 rounded-[20px] bg-daun-muda/50 animate-pulse" />
    ))}
  </div>
);

export default App;
