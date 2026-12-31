import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Save,
  ShoppingBag,
  User,
  UserPlus,
} from 'lucide-react';
import { detectZoneForPoint } from '../../lib/geo';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import type { LatLng } from '../../types/domain';
import { LeafletMap } from '../ui/LeafletMap';

export const BuyerProfileView: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const zones = useAppStore((s) => s.zones);
  const titikSerah = useAppStore((s) => s.titikSerah);
  const orders = useAppStore((s) => s.orders);
  const updateDraft = useAppStore((s) => s.updateDraft);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const showToast = useAppStore((s) => s.showToast);

  const initialized = useAuthStore((s) => s.initialized);
  const loading = useAuthStore((s) => s.loading);
  const role = useAuthStore((s) => s.role);
  const buyerProfile = useAuthStore((s) => s.buyerProfile);
  const staffProfile = useAuthStore((s) => s.profile);
  const error = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUpBuyer = useAuthStore((s) => s.signUpBuyer);
  const saveBuyerProfile = useAuthStore((s) => s.saveBuyerProfile);
  const signOut = useAuthStore((s) => s.signOut);
  const clearError = useAuthStore((s) => s.clearError);

  // Auth form mode when logged out
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showDemoHint, setShowDemoHint] = useState(false);

  // Register fields
  const [regNama, setRegNama] = useState('');
  const [regHp, setRegHp] = useState('');
  const [regAlamat, setRegAlamat] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [registerNotice, setRegisterNotice] = useState<string | null>(null);

  // Editable buyer profile state
  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');
  const [alamat, setAlamat] = useState('');
  const [lokasi, setLokasi] = useState<LatLng>({ lat: -7.6648, lng: 109.6525 });
  const [titikSerahId, setTitikSerahId] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!buyerProfile) return;
    setNama(buyerProfile.nama);
    setNoHp(buyerProfile.noHp);
    setAlamat(buyerProfile.alamat);
    if (buyerProfile.lokasi) setLokasi(buyerProfile.lokasi);
    setTitikSerahId(buyerProfile.titikSerahId);
  }, [buyerProfile]);

  const detectedZone = useMemo(() => {
    if (titikSerahId) {
      const ts = titikSerah.find((t) => t.id === titikSerahId);
      if (ts) return zones.find((z) => z.id === ts.zonaId) ?? null;
    }
    return detectZoneForPoint(lokasi, zones);
  }, [lokasi, titikSerahId, titikSerah, zones]);

  const myOrdersCount = useMemo(() => {
    if (!buyerProfile) return 0;
    const cleanHp = buyerProfile.noHp.replace(/\D/g, '');
    return orders.filter(
      (o) =>
        (cleanHp && o.pembeliHp.replace(/\D/g, '') === cleanHp) ||
        (buyerProfile.nama &&
          o.pembeliNama.toLowerCase() === buyerProfile.nama.toLowerCase())
    ).length;
  }, [orders, buyerProfile]);

  if (!initialized) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-daun mx-auto" />
        <p className="text-sm font-bold text-tanah-muda">Memuat akun pembeli...</p>
      </div>
    );
  }

  // If currently logged in as Pedagang/Kurir/Admin while viewing Buyer profile tab
  if (role && role !== 'pembeli' && staffProfile) {
    return (
      <div className="max-w-lg mx-auto my-6 card-pasar p-6 space-y-4 text-center">
        <div className="w-14 h-14 rounded-full bg-daun-muda text-daun mx-auto flex items-center justify-center">
          <User className="w-7 h-7" />
        </div>
        <div>
          <span className="text-xs font-extrabold uppercase text-daun">
            Sesi Aktif: {role.toUpperCase()}
          </span>
          <h2 className="text-xl font-extrabold text-tanah mt-1">{staffProfile.nama}</h2>
          <p className="text-sm text-tanah-muda mt-1">
            Saat ini Anda sedang masuk sebagai akun staf ({staffProfile.email}). Untuk mengelola
            profil & alamat khusus Pembeli, silakan keluar terlebih dahulu lalu masuk menggunakan
            akun Pembeli.
          </p>
        </div>
        <button onClick={() => void signOut()} className="btn-soft w-full">
          <LogOut className="w-4 h-4" />
          Keluar & Masuk sebagai Pembeli
        </button>
      </div>
    );
  }

  // Logged-out Buyer Login / Register screen
  if (role !== 'pembeli' || !buyerProfile) {
    const handleBuyerLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      clearError();
      setRegisterNotice(null);
      const res = await signIn(loginEmail, loginPassword);
      if (res.ok && res.role === 'pembeli') {
        showToast('Selamat datang kembali!', 'Data diri & alamat Anda otomatis diterapkan ke checkout.');
      }
    };

    const handleBuyerRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      clearError();
      setRegisterNotice(null);
      const res = await signUpBuyer({
        email: regEmail,
        password: regPassword,
        nama: regNama,
        noHp: regHp,
        alamat: regAlamat,
        lokasi: { lat: -7.6664, lng: 109.6535 },
      });
      if (res.ok) {
        if (res.needsEmailConfirm) {
          setRegisterNotice(
            'Pendaftaran berhasil! Silakan cek kotak masuk email Anda untuk konfirmasi sebelum masuk.'
          );
          setAuthTab('login');
          setLoginEmail(regEmail);
        } else {
          showToast('Akun Pembeli berhasil dibuat!', 'Data diri & alamat Anda kini tersimpan di Supabase.');
        }
      }
    };

    return (
      <div className="max-w-lg mx-auto space-y-5 pb-12">
        <div className="card-pasar p-5 bg-gradient-to-br from-daun-muda/70 to-white border-daun/25 space-y-1.5">
          <h1 className="text-xl font-extrabold text-tanah flex items-center gap-2">
            <User className="w-6 h-6 text-daun" />
            Akun & Profil Pembeli
          </h1>
          <p className="text-sm text-tanah-muda leading-relaxed">
            Simpan <strong>nama, nomor WhatsApp, alamat rumah Kebumen, dan pin peta</strong> agar
            checkout berikutnya cukup 1 ketuk. Belanja tanpa login (tamu) juga tetap bisa dilakukan.
          </p>
        </div>

        {/* Toggle Masuk / Daftar */}
        <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-full border border-daun/15 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              clearError();
            }}
            className={`min-h-[44px] rounded-full text-sm font-extrabold transition-colors ${
              authTab === 'login' ? 'bg-daun text-white shadow-sm' : 'text-tanah hover:bg-daun-muda/50'
            }`}
          >
            Masuk Akun Pembeli
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              clearError();
            }}
            className={`min-h-[44px] rounded-full text-sm font-extrabold transition-colors ${
              authTab === 'register'
                ? 'bg-daun text-white shadow-sm'
                : 'text-tanah hover:bg-daun-muda/50'
            }`}
          >
            Daftar Pembeli Baru
          </button>
        </div>

        {registerNotice && (
          <div className="rounded-[16px] bg-daun-muda border border-daun/30 p-4 text-sm font-bold text-daun flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{registerNotice}</span>
          </div>
        )}

        {authTab === 'login' ? (
          <div className="card-pasar p-6 space-y-4">
            <form onSubmit={handleBuyerLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-tanah mb-1.5">Email Pembeli</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-tanah-muda absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="pembeli@antardanpergi.id"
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
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[48px] pl-11 pr-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-[14px] bg-cabai-muda border border-cabai/30 p-3 text-xs font-bold text-cabai">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-5 h-5" />
                    Masuk sebagai Pembeli
                  </>
                )}
              </button>
            </form>

            {/* Demo Buyer Account Helper */}
            <div className="border-t border-krem-gelap pt-3">
              <button
                type="button"
                onClick={() => setShowDemoHint((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-bold text-tanah-muda hover:text-daun py-1"
              >
                <span>Lihat akun demo Pembeli (Bu Sari, Kebumen)</span>
                {showDemoHint ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showDemoHint && (
                <div className="mt-2 rounded-[14px] bg-krem p-3 text-xs space-y-2 border border-daun/15">
                  <p>
                    Email: <strong className="select-all">pembeli@antardanpergi.id</strong>
                  </p>
                  <p>
                    Password: <strong className="select-all">Pembeli123!</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail('pembeli@antardanpergi.id');
                      setLoginPassword('Pembeli123!');
                    }}
                    className="btn-soft min-h-[36px] px-3 text-xs w-full"
                  >
                    Isi Otomatis Akun Demo Pembeli
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="card-pasar p-6 space-y-4">
            <form onSubmit={handleBuyerRegister} className="space-y-3.5">
              <div>
                <label className="block text-sm font-bold text-tanah mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={regNama}
                  onChange={(e) => setRegNama(e.target.value)}
                  placeholder="Mis. Bu Sari / Pak Harun"
                  className="w-full min-h-[46px] px-4 rounded-[14px] bg-krem border border-daun/20 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-tanah mb-1">Nomor WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={regHp}
                  onChange={(e) => setRegHp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full min-h-[46px] px-4 rounded-[14px] bg-krem border border-daun/20 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-tanah mb-1">
                  Alamat Rumah di Kebumen
                </label>
                <textarea
                  rows={2}
                  required
                  value={regAlamat}
                  onChange={(e) => setRegAlamat(e.target.value)}
                  placeholder="Mis. Jl. Kusuma No. 14 Kutosari, Kebumen — pagar hijau"
                  className="w-full p-3.5 rounded-[14px] bg-krem border border-daun/20 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-tanah mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full min-h-[46px] px-4 rounded-[14px] bg-krem border border-daun/20 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-tanah mb-1">
                  Kata Sandi (min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Buat kata sandi"
                  className="w-full min-h-[46px] px-4 rounded-[14px] bg-krem border border-daun/20 text-base"
                />
              </div>

              {error && (
                <div className="rounded-[14px] bg-cabai-muda border border-cabai/30 p-3 text-xs font-bold text-cabai">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Mendaftarkan Akun...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5" />
                    Daftar & Simpan Profil Pembeli
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // Logged-in Buyer Profile Editor (Data Diri + Alamat & Pin Peta Kebumen)
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveBuyerProfile({
      nama,
      noHp,
      alamat,
      lokasi,
      titikSerahId,
    });
    if (res.ok) {
      updateDraft({
        pembeliNama: nama,
        pembeliHp: noHp,
        alamatCatatan: alamat,
        lokasi,
        titikSerahId,
        zonaId: detectedZone?.id,
      });
      showToast(
        'Profil & alamat tersimpan!',
        'Data diri, alamat, dan pin peta Anda otomatis dipakai saat checkout.'
      );
    } else {
      showToast('Gagal menyimpan profil', res.error, 'warning');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12">
      {/* Buyer Identity Banner */}
      <div className="card-pasar p-5 bg-gradient-to-r from-daun to-daun-gelap text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-white/20 text-white font-extrabold text-2xl flex items-center justify-center shrink-0 border-2 border-white/40">
            {(buyerProfile.nama || 'P').charAt(0).toUpperCase()}
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Akun Pembeli Aktif · Tersimpan di Supabase
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              {buyerProfile.nama || 'Pembeli'}
            </h1>
            <p className="text-xs sm:text-sm text-white/85">
              {buyerProfile.email} · {myOrdersCount} pesanan tercatat
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBuyerScreen('riwayat')}
            className="btn-pill bg-white/15 text-white hover:bg-white/25 min-h-[42px] px-4 text-xs"
          >
            <ShoppingBag className="w-4 h-4" />
            Riwayat ({myOrdersCount})
          </button>
          <button
            onClick={() => void signOut()}
            className="btn-pill bg-white text-cabai hover:bg-cabai-muda min-h-[42px] px-4 text-xs"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-5">
        {/* Personal Data Card */}
        <div className="card-pasar p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
            <User className="w-5 h-5 text-daun" />
            Data Diri Pengguna
          </h2>
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-bold text-tanah mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-tanah mb-1 flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-daun" />
                Nomor WhatsApp
              </label>
              <input
                type="tel"
                required
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-tanah-muda mb-1">Email Akun</label>
            <input
              type="email"
              disabled
              value={buyerProfile.email}
              className="w-full min-h-[46px] px-4 rounded-[16px] bg-krem-gelap/60 border border-daun/10 text-sm text-tanah-muda cursor-not-allowed"
            />
          </div>
        </div>

        {/* Address & Kebumen Pin Card */}
        <div className="card-pasar p-5 space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
              <Home className="w-5 h-5 text-wortel" />
              Alamat Pengantaran Utama & Pin Peta (Kebumen)
            </h2>
            <p className="text-sm text-tanah-muda">
              Klik peta atau geser pin 🏠 untuk menyimpan koordinat rumah Anda, atau pilih Titik
              Serah Kolektif favorit (diskon 30%).
            </p>
          </div>

          <div>
            <label className="block text-sm font-bold text-tanah mb-1">
              Alamat Lengkap & Patokan untuk Kurir
            </label>
            <textarea
              rows={2}
              required
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Contoh: Jl. Kusuma No. 14 Kutosari, Kebumen — pagar hijau dekat warung es"
              className="w-full p-3.5 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-wortel"
            />
          </div>

          <LeafletMap
            center={lokasi}
            zoom={14}
            heightClass="h-64"
            lapakLokasi={lapak.lokasi}
            lapakNama={lapak.nama}
            zones={zones}
            titikSerahList={titikSerah}
            selectedTitikSerahId={titikSerahId}
            userPin={lokasi}
            onMapClick={(pt) => {
              setLokasi(pt);
              setTitikSerahId(undefined);
            }}
            onSelectTitikSerah={(ts) => {
              setTitikSerahId(ts.id);
              setLokasi(ts.lokasi);
            }}
          />

          <div className="rounded-[16px] bg-daun-muda/60 border border-daun/20 p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-daun shrink-0" />
              <span className="font-bold text-tanah">
                {detectedZone
                  ? `Masuk ${detectedZone.nama}`
                  : 'Di luar zona antar langsung — pilih Titik Serah atau Mode Ambil'}
              </span>
            </div>
            <span className="text-xs font-semibold text-tanah-muda">
              {lokasi.lat.toFixed(4)}, {lokasi.lng.toFixed(4)}
            </span>
          </div>

          <div>
            <label className="block text-sm font-bold text-tanah mb-1.5">
              Titik Serah Kolektif Favorit (Opsional · Diskon Ongkir 30%)
            </label>
            <select
              value={titikSerahId ?? ''}
              onChange={(e) => {
                const val = e.target.value || undefined;
                setTitikSerahId(val);
                if (val) {
                  const ts = titikSerah.find((t) => t.id === val);
                  if (ts) setLokasi(ts.lokasi);
                }
              }}
              className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-sm font-bold"
            >
              <option value="">Antar langsung ke alamat rumah saya</option>
              {titikSerah.map((ts) => (
                <option key={ts.id} value={ts.id}>
                  📍 {ts.nama} (-30% ongkir)
                </option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full text-base">
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Menyimpan ke Supabase...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Simpan Profil & Terapkan ke Checkout
            </>
          )}
        </button>
      </form>
    </div>
  );
};
