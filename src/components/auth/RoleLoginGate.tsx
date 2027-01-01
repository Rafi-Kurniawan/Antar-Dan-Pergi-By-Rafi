import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Shield,
  Store,
} from 'lucide-react';
import { getRoleHomePath, navigateTo } from '../../lib/router';
import { useAuthStore, type StaffRole } from '../../store/useAuthStore';

interface RoleLoginGateProps {
  requiredRole?: StaffRole; // undefined on generic /login portal
  children?: React.ReactNode;
}

const ROLE_META: Record<
  StaffRole,
  {
    title: string;
    subtitle: string;
    badgeBg: string;
    btnClass: string;
    icon: React.ReactNode;
    demoEmail: string;
    demoPass: string;
  }
> = {
  pedagang: {
    title: 'Portal Login Pedagang',
    subtitle: 'Kelola produk, stok harian, slot ambil/antar, cut-off batching, dan daftar kemas.',
    badgeBg: 'bg-daun text-white',
    btnClass: 'btn-primary w-full',
    icon: <Store className="w-6 h-6" />,
    demoEmail: 'pedagang@antardanpergi.id',
    demoPass: 'Pedagang123!',
  },
  kurir: {
    title: 'Portal Login Kurir',
    subtitle: 'Buka rute gabungan harian, urutan stop di peta, konfirmasi jemput & serah kode 4 digit.',
    badgeBg: 'bg-wortel text-white',
    btnClass: 'btn-wortel w-full',
    icon: <Bike className="w-6 h-6" />,
    demoEmail: 'kurir@antardanpergi.id',
    demoPass: 'Kurir123!',
  },
  admin: {
    title: 'Portal Login Admin',
    subtitle: 'Atur poligon zona Kebumen, titik serah kolektif, tarif dasar, kapasitas kurir & KPI.',
    badgeBg: 'bg-tanah text-white',
    btnClass: 'btn-pill w-full bg-tanah text-white hover:bg-tanah/90 shadow-daun',
    icon: <Shield className="w-6 h-6" />,
    demoEmail: 'admin@antardanpergi.id',
    demoPass: 'Admin123!',
  },
};

export const RoleLoginGate: React.FC<RoleLoginGateProps> = ({ requiredRole, children }) => {
  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const profile = useAuthStore((s) => s.profile);
  const buyerProfile = useAuthStore((s) => s.buyerProfile);
  const role = useAuthStore((s) => s.role);
  const error = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signOut = useAuthStore((s) => s.signOut);
  const clearError = useAuthStore((s) => s.clearError);

  const [selectedPortal, setSelectedPortal] = useState<StaffRole>(requiredRole ?? 'pedagang');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleMismatchMsg, setRoleMismatchMsg] = useState<string | null>(null);
  const [showDemoHint, setShowDemoHint] = useState(false);

  const activePortalRole: StaffRole = requiredRole ?? selectedPortal;
  const meta = ROLE_META[activePortalRole];

  if (!initialized) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-daun mx-auto" />
        <p className="text-sm font-bold text-tanah-muda">Memeriksa sesi login akun...</p>
      </div>
    );
  }

  // Case 1: Protected route and user IS authenticated with the exact required role
  if (requiredRole && role === requiredRole && children) {
    return <>{children}</>;
  }

  // Case 2: User is already logged in on generic /login portal
  if (!requiredRole && role && (profile || buyerProfile)) {
    const activeName = profile?.nama ?? buyerProfile?.nama ?? 'Pengguna';
    const activeEmail = profile?.email ?? buyerProfile?.email ?? '';
    const isBuyer = role === 'pembeli';
    const targetPath = isBuyer ? '/' : getRoleHomePath(role);
    return (
      <div className="max-w-md mx-auto my-8 card-pasar p-6 text-center space-y-4">
        <div
          className={`w-14 h-14 rounded-[18px] mx-auto flex items-center justify-center ${
            isBuyer ? 'bg-daun text-white' : ROLE_META[role].badgeBg
          }`}
        >
          {isBuyer ? <Store className="w-6 h-6" /> : ROLE_META[role].icon}
        </div>
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-daun">
            Sudah Masuk Sebagai {role.toUpperCase()}
          </span>
          <h1 className="text-xl font-extrabold text-tanah mt-1">{activeName}</h1>
          <p className="text-sm text-tanah-muda">{activeEmail}</p>
        </div>
        <div className="space-y-2.5 pt-2">
          <button
            onClick={() => navigateTo(targetPath)}
            className="btn-primary w-full"
          >
            {isBuyer
              ? 'Kembali ke Halaman Belanja Pembeli (/)'
              : `Masuk ke Halaman ${role.charAt(0).toUpperCase() + role.slice(1)} (/${role})`}
          </button>
          <button
            onClick={() => void signOut()}
            className="btn-soft w-full"
          >
            <LogOut className="w-4 h-4" />
            Keluar & Ganti Akun Role Lain
          </button>
        </div>
      </div>
    );
  }

  // Case 3: Logged in, but WRONG role for this protected route (RBAC enforcement!)
  if (requiredRole && role && role !== requiredRole && (profile || buyerProfile)) {
    const activeName = profile?.nama ?? buyerProfile?.nama ?? 'Pengguna';
    const activeEmail = profile?.email ?? buyerProfile?.email ?? '';
    const isBuyer = role === 'pembeli';
    const homePath = isBuyer ? '/' : getRoleHomePath(role);
    return (
      <div className="max-w-lg mx-auto my-8 card-pasar p-6 sm:p-7 space-y-4 border-2 border-cabai/30">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-[16px] bg-cabai-muda text-cabai flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-cabai">
              Akses Ditolak · Khusus Role {requiredRole.toUpperCase()}
            </span>
            <h1 className="text-xl font-extrabold text-tanah mt-0.5">
              Akun Anda bukan akun {requiredRole}
            </h1>
            <p className="text-sm text-tanah-muda mt-1 leading-relaxed">
              Saat ini Anda login sebagai <strong>{activeName}</strong> ({activeEmail}) dengan role{' '}
              <strong className="uppercase text-daun">{role}</strong>. Halaman{' '}
              <code className="px-1.5 py-0.5 rounded bg-krem font-bold">/{requiredRole}</code> hanya dapat dibuka oleh akun dengan role{' '}
              <strong className="uppercase">{requiredRole}</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            onClick={() => navigateTo(homePath)}
            className="btn-primary flex-1 text-sm"
          >
            {isBuyer
              ? 'Kembali ke Halaman Pembeli (/)'
              : `Buka Halaman ${role.charAt(0).toUpperCase() + role.slice(1)} Saya (/${role})`}
          </button>
          <button
            onClick={() => void signOut()}
            className="btn-soft flex-1 text-sm"
          >
            <LogOut className="w-4 h-4" />
            Keluar & Login Akun {requiredRole}
          </button>
        </div>
      </div>
    );
  }

  // Case 4: Not logged in — show dedicated role login form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleMismatchMsg(null);
    clearError();

    const res = await signIn(email, password);
    if (!res.ok || !res.role) return;

    if (requiredRole && res.role !== requiredRole) {
      setRoleMismatchMsg(
        `Akun ini terdaftar sebagai ${res.role.toUpperCase()}, bukan ${requiredRole.toUpperCase()}.`
      );
      return;
    }

    navigateTo(res.role === 'pembeli' ? '/' : getRoleHomePath(res.role));
  };

  return (
    <div className="max-w-md mx-auto my-4 sm:my-8 space-y-4">
      <button
        onClick={() => navigateTo('/')}
        className="inline-flex items-center gap-2 text-sm font-bold text-tanah-muda hover:text-daun min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Halaman Belanja Pembeli
      </button>

      {/* Role portal tabs when on /login or quick switch between dedicated login pages */}
      <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-full border border-daun/15 shadow-sm">
        {(['pedagang', 'kurir', 'admin'] as StaffRole[]).map((r) => {
          const active = activePortalRole === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => {
                setSelectedPortal(r);
                setRoleMismatchMsg(null);
                clearError();
                if (requiredRole) navigateTo(`/${r}`);
              }}
              className={`min-h-[42px] rounded-full text-xs sm:text-sm font-extrabold capitalize transition-colors ${
                active
                  ? r === 'kurir'
                    ? 'bg-wortel text-white'
                    : r === 'admin'
                      ? 'bg-tanah text-white'
                      : 'bg-daun text-white'
                  : 'text-tanah hover:bg-daun-muda/60'
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>

      <div className="card-pasar p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-krem-gelap">
          <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-daun/25 shadow-sm shrink-0">
            <img
              src="/images/logo-laa.jpg"
              alt="Logo LAA"
              className="w-full h-full object-cover scale-[1.28]"
            />
          </div>
          <div>
            <p className="font-extrabold text-sm text-tanah">Lapak Ambil dan Antar (LAA)</p>
            <p className="text-xs text-tanah-muda">Kebumen, Jawa Tengah</p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <div
            className={`w-13 h-13 p-3 rounded-[16px] flex items-center justify-center shrink-0 ${meta.badgeBg}`}
          >
            {meta.icon}
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-daun">
              Halaman Khusus · /{activePortalRole}
            </span>
            <h1 className="text-xl font-extrabold text-tanah mt-0.5">{meta.title}</h1>
            <p className="text-xs text-tanah-muda mt-1 leading-relaxed">{meta.subtitle}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-tanah mb-1.5">Email Akun</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-tanah-muda absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={meta.demoEmail}
                className="w-full min-h-[48px] pl-11 pr-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-tanah mb-1.5">Kata Sandi</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-tanah-muda absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[48px] pl-11 pr-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
              />
            </div>
          </div>

          {(error || roleMismatchMsg) && (
            <div className="rounded-[14px] bg-cabai-muda border border-cabai/30 p-3 text-xs font-bold text-cabai">
              {roleMismatchMsg ?? error}
            </div>
          )}

          <button type="submit" disabled={loading} className={meta.btnClass}>
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Memverifikasi Akun...
              </>
            ) : (
              <>
                <KeyRound className="w-5 h-5" />
                Masuk sebagai {activePortalRole.charAt(0).toUpperCase() + activePortalRole.slice(1)}
              </>
            )}
          </button>
        </form>

        {/* Collapsible Demo Account Helper */}
        <div className="border-t border-krem-gelap pt-3">
          <button
            type="button"
            onClick={() => setShowDemoHint((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-tanah-muda hover:text-daun py-1"
          >
            <span>Lihat kredensial uji coba untuk {activePortalRole}</span>
            {showDemoHint ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showDemoHint && (
            <div className="mt-2 rounded-[14px] bg-krem p-3 text-xs space-y-2 border border-daun/15">
              <p>
                Email: <strong className="select-all">{meta.demoEmail}</strong>
              </p>
              <p>
                Password: <strong className="select-all">{meta.demoPass}</strong>
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail(meta.demoEmail);
                  setPassword(meta.demoPass);
                }}
                className="btn-soft min-h-[36px] px-3 text-xs w-full"
              >
                Isi Otomatis Form {activePortalRole.charAt(0).toUpperCase() + activePortalRole.slice(1)}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
