import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Shield,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../../lib/format';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import type { StaffProfile } from '../../store/useAuthStore';
import type { LatLng } from '../../types/domain';
import { LeafletMap } from '../ui/LeafletMap';

type AdminTab = 'zona' | 'titik' | 'config' | 'akun' | 'kpi';

export const AdminApp: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const zones = useAppStore((s) => s.zones);
  const titikSerah = useAppStore((s) => s.titikSerah);
  const config = useAppStore((s) => s.config);
  const orders = useAppStore((s) => s.orders);
  const routes = useAppStore((s) => s.routes);
  const upsertZona = useAppStore((s) => s.upsertZona);
  const deleteZona = useAppStore((s) => s.deleteZona);
  const addTitikSerah = useAppStore((s) => s.addTitikSerah);
  const deleteTitikSerah = useAppStore((s) => s.deleteTitikSerah);
  const updateConfig = useAppStore((s) => s.updateConfig);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<AdminTab>('zona');
  const [staffAccounts, setStaffAccounts] = useState<StaffProfile[]>([]);

  useEffect(() => {
    if (!supabase) return;
    void supabase
      .from('profiles')
      .select('id, email, nama, role, no_hp')
      .order('role', { ascending: true })
      .then(({ data }) => {
        if (data) {
          setStaffAccounts(
            data.map((r) => ({
              id: r.id,
              email: r.email,
              nama: r.nama,
              role: r.role as StaffProfile['role'],
              noHp: r.no_hp ?? '',
            }))
          );
        }
      });
  }, []);

  // Polygon drawing state
  const [draftPoints, setDraftPoints] = useState<LatLng[]>([]);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneBase, setNewZoneBase] = useState(8500);
  const [newZonePerKm, setNewZonePerKm] = useState(2000);
  const [newZoneColor, setNewZoneColor] = useState('#7C3AED');

  // New Titik Serah form
  const [tsName, setTsName] = useState('');
  const [tsDesc, setTsDesc] = useState('');
  const [tsZonaId, setTsZonaId] = useState(zones[0]?.id ?? '');
  const [tsLoc, setTsLoc] = useState<LatLng>({ lat: -7.6685, lng: 109.6555 });

  const handleSavePolygonZone = () => {
    if (!newZoneName.trim() || draftPoints.length < 3) {
      showToast(
        'Poligon belum lengkap',
        'Masukkan nama zona dan klik minimal 3 titik sudut pada peta.',
        'warning'
      );
      return;
    }
    upsertZona({
      nama: newZoneName.trim(),
      warna: newZoneColor,
      area: draftPoints,
      tarifDasar: newZoneBase,
      tarifPerKm: newZonePerKm,
      ongkirMin: 2500,
      ojolReferensi: 13000,
    });
    setDraftPoints([]);
    setNewZoneName('');
  };

  const handleSaveTitikSerah = () => {
    if (!tsName.trim() || !tsZonaId) return;
    addTitikSerah({
      zonaId: tsZonaId,
      nama: tsName.trim(),
      keterangan: tsDesc.trim() || 'Titik serah kolektif warga',
      lokasi: tsLoc,
    });
    setTsName('');
    setTsDesc('');
  };

  // Live KPI stats aligned with PRD Section 3
  const kpi = useMemo(() => {
    const deliveryOrders = orders.filter(
      (o) => o.mode === 'antar' && o.status !== 'DIBATALKAN'
    );
    const avgOngkir =
      deliveryOrders.length > 0
        ? Math.round(
            deliveryOrders.reduce((s, o) => s + o.ongkir, 0) / deliveryOrders.length
          )
        : 2500;
    const avgOrdersPerRoute =
      routes.length > 0
        ? Number(
            (
              routes.reduce((s, r) => s + r.stops.length, 0) / routes.length
            ).toFixed(1)
          )
        : 0;
    const pctVsOjol = Math.round((avgOngkir / 13000) * 100);
    return { avgOngkir, avgOrdersPerRoute, pctVsOjol, totalOrders: orders.length };
  }, [orders, routes]);

  return (
    <div className="space-y-5 pb-12">
      <div className="card-pasar p-5 bg-tanah text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-kunyit">
            Panel Admin Platform · Pengaturan Wilayah & KPI
          </span>
          <h1 className="text-2xl font-extrabold mt-0.5 flex items-center gap-2">
            <Shield className="w-6 h-6 text-kunyit" />
            Manajemen Zona, Titik Serah & Tarif Batching
          </h1>
        </div>
        <button
          onClick={resetDemoData}
          className="btn-pill bg-white/15 text-white hover:bg-white/25 text-sm"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Data Demo
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'zona', label: 'Zona & Poligon Peta', icon: <MapPin className="w-4 h-4" /> },
            { id: 'titik', label: 'Titik Serah Kolektif', icon: <Plus className="w-4 h-4" /> },
            { id: 'config', label: 'Tarif & Kapasitas Kurir', icon: <Settings2 className="w-4 h-4" /> },
            { id: 'akun', label: 'Akun Role & Portal', icon: <Users className="w-4 h-4" /> },
            { id: 'kpi', label: 'Monitor KPI MVP', icon: <Target className="w-4 h-4" /> },
          ] as { id: AdminTab; label: string; icon: React.ReactNode }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full font-bold text-sm ${
              tab === t.id
                ? 'bg-daun text-white shadow-daun'
                : 'bg-white text-tanah border border-daun/15'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Polygon Zone Manager */}
      {tab === 'zona' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 card-pasar p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="font-extrabold text-lg text-tanah">
                  Peta Poligon Zona (Klik Peta untuk Gambar Zona Baru)
                </h2>
                <p className="text-xs text-tanah-muda">
                  Klik minimal 3 titik di peta untuk membentuk poligon zona antar baru.
                </p>
              </div>
              {draftPoints.length > 0 && (
                <button
                  onClick={() => setDraftPoints([])}
                  className="text-xs font-bold text-cabai bg-cabai-muda px-3 py-1.5 rounded-full"
                >
                  Hapus {draftPoints.length} Titik Draft
                </button>
              )}
            </div>

            <LeafletMap
              center={lapak.lokasi}
              zoom={14}
              heightClass="h-80"
              lapakLokasi={lapak.lokasi}
              lapakNama={lapak.nama}
              zones={zones}
              titikSerahList={titikSerah}
              draftPolygonPoints={draftPoints}
              onMapClick={(pt) => setDraftPoints((prev) => [...prev, pt])}
            />

            <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
              <input
                type="text"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="Nama zona baru (mis. Zona Anggrek)"
                className="min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newZoneBase}
                  onChange={(e) => setNewZoneBase(Number(e.target.value))}
                  placeholder="Tarif dasar"
                  className="w-1/2 min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm"
                />
                <input
                  type="number"
                  value={newZonePerKm}
                  onChange={(e) => setNewZonePerKm(Number(e.target.value))}
                  placeholder="Per km"
                  className="w-1/2 min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-tanah-muda">
                Warna Poligon:
                <input
                  type="color"
                  value={newZoneColor}
                  onChange={(e) => setNewZoneColor(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer"
                />
              </label>
              <button onClick={handleSavePolygonZone} className="btn-primary text-sm min-h-[44px]">
                <Save className="w-4 h-4" />
                Simpan Poligon Zona ({draftPoints.length} titik)
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-extrabold text-base text-tanah">Zona Aktif ({zones.length})</h3>
            {zones.map((z) => (
              <div key={z.id} className="card-pasar p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: z.warna }}
                    />
                    <span className="font-extrabold text-sm text-tanah">{z.nama}</span>
                  </div>
                  {zones.length > 1 && (
                    <button
                      onClick={() => deleteZona(z.id)}
                      className="p-2 text-cabai hover:bg-cabai-muda rounded-full"
                      aria-label={`Hapus ${z.nama}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-tanah-muda">Tarif Dasar (Rp)</span>
                    <input
                      type="number"
                      step={500}
                      value={z.tarifDasar}
                      onChange={(e) =>
                        upsertZona({ ...z, tarifDasar: Number(e.target.value) })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-krem border border-daun/15 font-bold"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-tanah-muda">Tarif / km (Rp)</span>
                    <input
                      type="number"
                      step={250}
                      value={z.tarifPerKm}
                      onChange={(e) =>
                        upsertZona({ ...z, tarifPerKm: Number(e.target.value) })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-krem border border-daun/15 font-bold"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-tanah-muda">
                  Poligon {z.area.length} titik · Ongkir min {formatRupiah(z.ongkirMin)} · Ref Ojol{' '}
                  {formatRupiah(z.ojolReferensi)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Collective Drop-off Points */}
      {tab === 'titik' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 card-pasar p-5 space-y-3">
            <h2 className="font-extrabold text-lg text-tanah">
              Tambah Titik Serah Kolektif (Klik Peta)
            </h2>
            <LeafletMap
              center={tsLoc}
              zoom={14}
              heightClass="h-64"
              lapakLokasi={lapak.lokasi}
              zones={zones}
              titikSerahList={titikSerah}
              userPin={tsLoc}
              onMapClick={(pt) => setTsLoc(pt)}
            />
            <select
              value={tsZonaId}
              onChange={(e) => setTsZonaId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm font-bold"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nama}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={tsName}
              onChange={(e) => setTsName(e.target.value)}
              placeholder="Nama titik serah (mis. Pos Ronda RT 04)"
              className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
            />
            <input
              type="text"
              value={tsDesc}
              onChange={(e) => setTsDesc(e.target.value)}
              placeholder="Keterangan lokasi..."
              className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
            />
            <button onClick={handleSaveTitikSerah} className="btn-primary w-full text-sm">
              <Plus className="w-4 h-4" />
              Simpan Titik Serah Kolektif
            </button>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-extrabold text-base text-tanah">
              Daftar Titik Serah ({titikSerah.length})
            </h3>
            {titikSerah.map((ts) => {
              const z = zones.find((zn) => zn.id === ts.zonaId);
              return (
                <div
                  key={ts.id}
                  className="card-pasar p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-extrabold text-sm text-tanah">📍 {ts.nama}</p>
                    <p className="text-xs text-tanah-muda">{ts.keterangan}</p>
                    <p className="text-[11px] font-bold text-daun mt-1">{z?.nama}</p>
                  </div>
                  <button
                    onClick={() => deleteTitikSerah(ts.id)}
                    className="p-2 text-cabai hover:bg-cabai-muda rounded-full"
                    aria-label={`Hapus ${ts.nama}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Platform Config */}
      {tab === 'config' && (
        <div className="card-pasar p-5 max-w-2xl space-y-4">
          <h2 className="text-lg font-extrabold text-tanah">
            Parameter Model Revenue & Kapasitas Batching (PRD Bagian 11 & 16)
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-sm font-bold text-tanah">Biaya Layanan Pembeli (Rp)</span>
              <input
                type="number"
                step={500}
                value={config.biayaLayanan}
                onChange={(e) => updateConfig({ biayaLayanan: Number(e.target.value) })}
                className="w-full min-h-[46px] px-3.5 rounded-[14px] bg-krem border border-daun/20 font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-bold text-tanah">Diskon Titik Serah Kolektif (%)</span>
              <input
                type="number"
                value={config.diskonTitikSerahPersen}
                onChange={(e) =>
                  updateConfig({ diskonTitikSerahPersen: Number(e.target.value) })
                }
                className="w-full min-h-[46px] px-3.5 rounded-[14px] bg-krem border border-daun/20 font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-bold text-tanah">
                Kapasitas Maks Kurir per Rute (Pesanan)
              </span>
              <input
                type="number"
                min={2}
                max={20}
                value={config.kapasitasKurirPesanan}
                onChange={(e) =>
                  updateConfig({ kapasitasKurirPesanan: Number(e.target.value) })
                }
                className="w-full min-h-[46px] px-3.5 rounded-[14px] bg-krem border border-daun/20 font-bold"
              />
            </label>
            <label className="space-y-1">
              <span className="text-sm font-bold text-tanah">
                Potongan Platform dari Ongkir (%)
              </span>
              <input
                type="number"
                min={5}
                max={30}
                value={config.potonganOngkirPersen}
                onChange={(e) =>
                  updateConfig({ potonganOngkirPersen: Number(e.target.value) })
                }
                className="w-full min-h-[46px] px-3.5 rounded-[14px] bg-krem border border-daun/20 font-bold"
              />
            </label>
          </div>
          <p className="text-xs text-tanah-muda">
            Perubahan parameter langsung berlaku pada kalkulasi ongkir dinamis pembeli, pembagian rute k-means, dan pendapatan kurir (saat ini kurir menerima {100 - config.potonganOngkirPersen}% biaya rute).
          </p>
        </div>
      )}

      {/* TAB 4: Staff Accounts & Role Portals */}
      {tab === 'akun' && (
        <div className="space-y-4">
          <div className="card-pasar p-5 space-y-2">
            <h2 className="text-lg font-extrabold text-tanah">
              Akun Staf Terdaftar (Supabase Auth + RBAC)
            </h2>
            <p className="text-sm text-tanah-muda">
              Setiap peran memiliki halaman khusus yang dilindungi login Supabase Auth dan verifikasi{' '}
              <code className="px-1.5 py-0.5 rounded bg-krem font-bold">app_metadata.role</code>.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {staffAccounts.map((acc) => (
              <div key={acc.id} className="card-pasar p-5 space-y-2">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                    acc.role === 'admin'
                      ? 'bg-tanah text-white'
                      : acc.role === 'kurir'
                        ? 'bg-wortel text-white'
                        : 'bg-daun text-white'
                  }`}
                >
                  {acc.role}
                </span>
                <h3 className="font-extrabold text-base text-tanah">{acc.nama}</h3>
                <p className="text-xs font-bold text-tanah-muda">{acc.email}</p>
                <p className="text-xs text-daun font-bold pt-1">
                  Halaman khusus: <code>/{acc.role}</code>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: KPI Monitor (PRD Section 3) */}
      {tab === 'kpi' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="card-pasar p-5 space-y-1">
            <p className="text-xs font-extrabold text-daun uppercase">Ongkir Murah (Target ≤ 50% Ojol)</p>
            <p className="price-num text-3xl font-bold text-tanah">{kpi.pctVsOjol}%</p>
            <p className="text-xs text-tanah-muda">
              Rata-rata ongkir saat ini <strong>{formatRupiah(kpi.avgOngkir)}</strong> vs ojol instan Rp13.000.
            </p>
          </div>
          <div className="card-pasar p-5 space-y-1">
            <p className="text-xs font-extrabold text-wortel uppercase">Efisiensi Kurir (Target ≥ 6/rute)</p>
            <p className="price-num text-3xl font-bold text-tanah">
              {kpi.avgOrdersPerRoute} pesanan/rute
            </p>
            <p className="text-xs text-tanah-muda">
              Coba jalankan simulasi 12 pesanan di Dasbor Pedagang untuk melihat batch penuh!
            </p>
          </div>
          <div className="card-pasar p-5 space-y-1">
            <p className="text-xs font-extrabold text-daun uppercase">Total Pesanan Terproses</p>
            <p className="price-num text-3xl font-bold text-tanah">{kpi.totalOrders}</p>
            <p className="text-xs text-tanah-muda">
              Target ketepatan slot ≥ 95% · Retensi 14 hari ≥ 50%.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
