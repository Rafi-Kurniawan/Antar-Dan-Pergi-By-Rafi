import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Package,
  Play,
  Plus,
  Printer,
  QrCode,
  Sparkles,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { downloadCsv, formatRupiah, playNotificationChime } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import type { ProduceIconKey, ProductCategory } from '../../types/domain';
import { ProductPhoto } from '../ui/ProduceIllustration';

type MerchantTab = 'ringkasan' | 'produk' | 'slot' | 'pesanan' | 'kemas' | 'rekap';

const PEAK_HOURS = [
  { jam: '05:00', count: 4 },
  { jam: '05:30', count: 11 },
  { jam: '06:00', count: 16 },
  { jam: '06:30', count: 19 },
  { jam: '07:00', count: 14 },
  { jam: '07:30', count: 9 },
  { jam: '15:00', count: 7 },
  { jam: '16:00', count: 12 },
];

export const MerchantApp: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const produk = useAppStore((s) => s.produk);
  const slots = useAppStore((s) => s.slots);
  const orders = useAppStore((s) => s.orders);
  const routes = useAppStore((s) => s.routes);
  const zones = useAppStore((s) => s.zones);
  const upsertProduk = useAppStore((s) => s.upsertProduk);
  const deleteProduk = useAppStore((s) => s.deleteProduk);
  const adjustStock = useAppStore((s) => s.adjustStock);
  const updateSlot = useAppStore((s) => s.updateSlot);
  const addSlot = useAppStore((s) => s.addSlot);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const runCutoffBatching = useAppStore((s) => s.runCutoffBatching);
  const simulateStressBatch12Orders = useAppStore((s) => s.simulateStressBatch12Orders);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<MerchantTab>('ringkasan');
  const [packGroup, setPackGroup] = useState<'rute' | 'slot'>('rute');
  const [handoverCodeLookup, setHandoverCodeLookup] = useState('');

  // New Product form
  const [newProd, setNewProd] = useState({
    nama: '',
    kategori: 'sayur' as ProductCategory,
    satuan: 'ikat',
    harga: 4000,
    stokHarian: 15,
    iconKey: 'kangkung' as ProduceIconKey,
    fotoUrl: '',
    deskripsi: 'Segar petik pagi langsung dari kebun.',
  });

  // New Slot form
  const [newSlot, setNewSlot] = useState({
    mode: 'ambil' as 'ambil' | 'antar',
    label: 'Gelombang Tambahan',
    jamMulai: '08:00',
    jamSelesai: '09:00',
    kuota: 10,
    cutoffAt: '07:15',
  });

  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'DIBATALKAN'),
    [orders]
  );

  const stats = useMemo(() => {
    let omzet = 0;
    let qrisTotal = 0;
    let tunaiTotal = 0;
    let perluDikemas = 0;
    const itemSales = new Map<string, { nama: string; qty: number; omzet: number }>();

    for (const o of validOrders) {
      omzet += o.subtotal;
      if (o.metodeBayar === 'qris') qrisTotal += o.total;
      else tunaiTotal += o.total;

      if (o.status === 'DIBAYAR' || o.status === 'TUNAI' || o.status === 'DIKEMAS') {
        perluDikemas++;
      }

      for (const it of o.items) {
        const prev = itemSales.get(it.produkId) ?? { nama: it.nama, qty: 0, omzet: 0 };
        prev.qty += it.qty;
        prev.omzet += it.harga * it.qty;
        itemSales.set(it.produkId, prev);
      }
    }

    const topProducts = Array.from(itemSales.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      omzet,
      qrisTotal,
      tunaiTotal,
      totalPesanan: validOrders.length,
      perluDikemas,
      topProducts,
    };
  }, [validOrders]);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProd.nama.trim()) return;
    upsertProduk({
      ...newProd,
      fotoUrl: newProd.fotoUrl.trim() || `/images/produk/${newProd.iconKey}.jpg`,
      segarPagiIni: true,
      aktif: true,
      beratKg: 0.3,
    });
    setNewProd({ ...newProd, nama: '', fotoUrl: '' });
  };

  const handlePickupCodeVerify = () => {
    const code = handoverCodeLookup.trim();
    if (!code) return;
    const match = orders.find(
      (o) =>
        o.mode === 'ambil' &&
        (o.kodeSerah === code || o.kode.toLowerCase() === code.toLowerCase()) &&
        o.status !== 'SELESAI' &&
        o.status !== 'DIBATALKAN'
    );
    if (!match) {
      showToast('Pesanan Ambil tidak ditemukan', `Tidak ada pesanan ambil aktif dengan kode "${code}".`, 'warning');
      return;
    }
    updateOrderStatus(match.id, 'SELESAI', 'Lapak Ambil dan Antar (LAA)', `Diserahkan ke pembeli via kode ${code}`);
    setHandoverCodeLookup('');
  };

  const handleExportCsv = () => {
    const rows: (string | number)[][] = [
      ['Kode', 'Pembeli', 'Mode', 'Status', 'Metode Bayar', 'Subtotal', 'Ongkir', 'Total', 'Item'],
      ...validOrders.map((o) => [
        o.kode,
        o.pembeliNama,
        o.mode,
        o.status,
        o.metodeBayar.toUpperCase(),
        o.subtotal,
        o.ongkir,
        o.total,
        o.items.map((i) => `${i.qty}x ${i.nama}`).join('; '),
      ]),
    ];
    downloadCsv(`rekap-harian-${lapak.slug}.csv`, rows);
    showToast('Rekap harian diekspor ke CSV!', `rekap-harian-${lapak.slug}.csv berhasil diunduh.`);
  };

  const navItems: { id: MerchantTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'ringkasan', label: 'Ringkasan', icon: <TrendingUp className="w-4 h-4" /> },
    {
      id: 'pesanan',
      label: 'Pesanan Masuk',
      icon: <BellRing className="w-4 h-4" />,
      count: stats.perluDikemas,
    },
    { id: 'kemas', label: 'Daftar Kemas', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'slot', label: 'Slot & Cut-off', icon: <Clock className="w-4 h-4" /> },
    { id: 'produk', label: 'Produk & Stok', icon: <Package className="w-4 h-4" /> },
    { id: 'rekap', label: 'Rekap & CSV', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* Merchant Header */}
      <div className="no-print card-pasar p-5 bg-gradient-to-r from-daun to-daun-gelap text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-daun-muda">
            Dasbor Pedagang · {lapak.pemilik}
          </span>
          <h1 className="text-2xl font-extrabold mt-0.5">{lapak.nama}</h1>
          <p className="text-sm text-white/85">
            Kelola stok harian, slot ambil/antar, cut-off batching, dan daftar kemas tanpa antre.
          </p>
        </div>
        <button
          onClick={() => {
            playNotificationChime();
            showToast('Bunyi notifikasi pesanan aktif', 'Chime berbunyi setiap ada pesanan baru.');
          }}
          className="btn-pill bg-white/15 text-white hover:bg-white/25 text-sm"
        >
          <BellRing className="w-4 h-4" />
          Tes Bunyi Pesanan
        </button>
      </div>

      {/* Sub-navigation */}
      <nav className="no-print flex items-center gap-2 overflow-x-auto pb-1">
        {navItems.map((n) => (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full font-bold text-sm transition-colors ${
              tab === n.id
                ? 'bg-tanah text-white'
                : 'bg-white text-tanah border border-daun/15 hover:bg-daun-muda/50'
            }`}
          >
            {n.icon}
            <span>{n.label}</span>
            {n.count !== undefined && n.count > 0 && (
              <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-cabai text-white text-xs font-extrabold flex items-center justify-center">
                {n.count}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* SCREEN 9: Ringkasan Hari Ini */}
      {tab === 'ringkasan' && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card-pasar p-5">
              <p className="text-xs font-bold text-tanah-muda uppercase">Omzet Belanja Hari Ini</p>
              <p className="price-num text-2xl font-bold text-daun mt-1">
                {formatRupiah(stats.omzet)}
              </p>
              <p className="text-xs text-tanah-muda mt-1">Dari {stats.totalPesanan} pesanan aktif/selesai</p>
            </div>
            <div className="card-pasar p-5">
              <p className="text-xs font-bold text-tanah-muda uppercase">Perlu Dikemas / Batch</p>
              <p className="price-num text-2xl font-bold text-cabai mt-1">
                {stats.perluDikemas} pesanan
              </p>
              <p className="text-xs text-tanah-muda mt-1">Siapkan sebelum slot dimulai</p>
            </div>
            <div className="card-pasar p-5">
              <p className="text-xs font-bold text-tanah-muda uppercase">Pembayaran QRIS</p>
              <p className="price-num text-2xl font-bold text-tanah mt-1">
                {formatRupiah(stats.qrisTotal)}
              </p>
              <p className="text-xs text-daun font-semibold mt-1">Masuk otomatis via gateway</p>
            </div>
            <div className="card-pasar p-5">
              <p className="text-xs font-bold text-tanah-muda uppercase">Tunai / COD</p>
              <p className="price-num text-2xl font-bold text-wortel mt-1">
                {formatRupiah(stats.tunaiTotal)}
              </p>
              <p className="text-xs text-tanah-muda mt-1">Setor kurir & ambil di lapak</p>
            </div>
          </div>

          {/* Peak Hour Bar Chart (PRD Section 10.4) */}
          <div className="card-pasar p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-tanah">
                  Grafik Jam Sibuk Lapak (Pagi 05.30–08.00 & Sore 15.00–17.00)
                </h2>
                <p className="text-sm text-tanah-muda">
                  Pre-order meratakan puncak antrean di lapak hingga ≥30%.
                </p>
              </div>
              <button onClick={() => setTab('slot')} className="btn-wortel text-sm min-h-[42px]">
                <Zap className="w-4 h-4" />
                Kelola Cut-off & Batching
              </button>
            </div>

            <div className="grid grid-cols-8 gap-2 sm:gap-4 items-end h-44 pt-4">
              {PEAK_HOURS.map((h) => {
                const pct = Math.round((h.count / 20) * 100);
                const peak = h.count >= 14;
                return (
                  <div key={h.jam} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="price-num text-xs font-bold text-tanah">{h.count}</span>
                    <div className="w-full max-w-[44px] bg-krem rounded-t-[10px] h-full flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-[10px] transition-all duration-500 ${
                          peak ? 'bg-wortel' : 'bg-daun'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-tanah-muda">{h.jam}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SCREEN 12: Pesanan Masuk & Serah via Kode (F-P4, F-P8) */}
      {tab === 'pesanan' && (
        <div className="space-y-4">
          {/* Quick Pickup Code Lookup (F-P8) */}
          <div className="card-pasar p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-daun-muda/50">
            <div className="flex items-center gap-2.5">
              <QrCode className="w-6 h-6 text-daun shrink-0" />
              <div>
                <p className="font-extrabold text-sm text-tanah">
                  Serah Pesanan Ambil (Scan QR / Input Kode Serah 4 Digit)
                </p>
                <p className="text-xs text-tanah-muda">
                  Contoh coba input <strong>7741</strong> atau <strong>AP-A08</strong> (pesanan Dina).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={handoverCodeLookup}
                onChange={(e) => setHandoverCodeLookup(e.target.value)}
                placeholder="Kode serah / AP-..."
                className="w-44 min-h-[44px] px-3.5 rounded-full bg-white border border-daun/30 text-sm font-bold"
              />
              <button onClick={handlePickupCodeVerify} className="btn-primary min-h-[44px] text-sm">
                Tandai Diambil
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {orders.slice(0, 15).map((o) => {
              const slot = slots.find((s) => s.id === o.slotId);
              const zona = o.zonaId ? zones.find((z) => z.id === o.zonaId) : undefined;
              return (
                <div
                  key={o.id}
                  className="card-pasar p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-base text-tanah">{o.kode}</span>
                      <span className="rounded-full bg-krem-gelap px-2.5 py-0.5 text-xs font-extrabold">
                        {o.mode === 'ambil' ? '🛍️ Ambil' : `🛵 Antar · ${zona?.nama ?? ''}`}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          o.status === 'SELESAI'
                            ? 'bg-daun-muda text-daun'
                            : o.status === 'DIBATALKAN'
                              ? 'bg-cabai-muda text-cabai'
                              : 'bg-kunyit-muda text-tanah'
                        }`}
                      >
                        {o.status.replace(/_/g, ' ')}
                      </span>
                      {o.stopUrutan && (
                        <span className="rounded-full bg-wortel text-white px-2.5 py-0.5 text-xs font-extrabold">
                          Stop #{o.stopUrutan}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-tanah">
                      {o.pembeliNama} · Slot {slot ? `${slot.jamMulai}–${slot.jamSelesai}` : '-'} ·{' '}
                      <span className="price-num text-daun">{formatRupiah(o.total)}</span> (
                      {o.metodeBayar.toUpperCase()})
                    </p>
                    <p className="text-xs text-tanah-muda">
                      {o.items
                        .map((i) => `${i.qty}× ${i.nama}${i.catatan ? ` (${i.catatan})` : ''}`)
                        .join(' · ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(o.status === 'DIBAYAR' || o.status === 'TUNAI') && (
                      <button
                        onClick={() => updateOrderStatus(o.id, 'DIKEMAS', 'Lapak Ambil dan Antar (LAA)')}
                        className="btn-soft min-h-[42px] px-4 text-xs"
                      >
                        Mulai Kemas
                      </button>
                    )}
                    {o.mode === 'ambil' &&
                      (o.status === 'DIBAYAR' || o.status === 'TUNAI' || o.status === 'DIKEMAS') && (
                        <button
                          onClick={() =>
                            updateOrderStatus(
                              o.id,
                              'SIAP_AMBIL',
                              'Lapak Ambil dan Antar (LAA)',
                              'Kantong siap diambil di rak depan (AC-07)'
                            )
                          }
                          className="btn-primary min-h-[42px] px-4 text-xs"
                        >
                          Tandai Siap Ambil (WA)
                        </button>
                      )}
                    {o.mode === 'ambil' && o.status === 'SIAP_AMBIL' && (
                      <button
                        onClick={() => updateOrderStatus(o.id, 'SELESAI', 'Lapak Ambil dan Antar (LAA)')}
                        className="btn-primary min-h-[42px] px-4 text-xs"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Selesai Diambil
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SCREEN 13: Daftar Kemas (F-P5, F-P6) */}
      {tab === 'kemas' && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-white p-1 rounded-full border border-daun/20">
              <button
                onClick={() => setPackGroup('rute')}
                className={`px-4 py-2 rounded-full text-sm font-extrabold ${
                  packGroup === 'rute' ? 'bg-wortel text-white' : 'text-tanah'
                }`}
              >
                Per Zona → Rute (Antar)
              </button>
              <button
                onClick={() => setPackGroup('slot')}
                className={`px-4 py-2 rounded-full text-sm font-extrabold ${
                  packGroup === 'slot' ? 'bg-daun text-white' : 'text-tanah'
                }`}
              >
                Per Slot (Ambil)
              </button>
            </div>
            <button onClick={() => window.print()} className="btn-primary min-h-[44px] text-sm">
              <Printer className="w-4 h-4" />
              Cetak Daftar Kemas & Label Kantong
            </button>
          </div>

          {packGroup === 'rute' ? (
            <div className="space-y-4">
              {routes.map((rute) => {
                const zona = zones.find((z) => z.id === rute.zonaId);
                return (
                  <div key={rute.id} className="card-pasar p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-krem-gelap pb-3">
                      <div>
                        <span className="text-xs font-extrabold text-wortel uppercase">
                          {zona?.nama} · Kurir {rute.kurirNama}
                        </span>
                        <h3 className="text-xl font-extrabold text-tanah">
                          {rute.kode} ({rute.stops.length} kantong · {rute.jarakKm} km)
                        </h3>
                      </div>
                      <span className="rounded-full bg-daun-muda text-daun px-3 py-1 text-xs font-extrabold">
                        Tempel kode & nomor stop di tiap kantong
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {rute.stops.map((st) => {
                        const ord = orders.find((o) => o.id === st.pesananId);
                        if (!ord) return null;
                        return (
                          <div
                            key={st.id}
                            className="rounded-[16px] border-2 border-dashed border-tanah/30 bg-krem/50 p-3.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="price-num text-lg font-extrabold text-tanah">
                                {ord.kode}
                              </span>
                              <span className="rounded-full bg-tanah text-white px-3 py-0.5 text-xs font-extrabold">
                                STOP #{st.urutan}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-tanah">
                              {ord.pembeliNama} · {st.isTitikSerah ? '📍 Titik Serah' : '🏠 Rumah'}
                            </p>
                            <ul className="text-xs text-tanah space-y-0.5 pl-3 list-disc">
                              {ord.items.map((it) => (
                                <li key={it.produkId}>
                                  <strong>{it.qty}×</strong> {it.nama}
                                  {it.catatan && (
                                    <span className="text-cabai font-bold"> — "{it.catatan}"</span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {slots
                .filter((s) => s.mode === 'ambil')
                .map((sl) => {
                  const slotOrders = orders.filter(
                    (o) => o.slotId === sl.id && o.status !== 'DIBATALKAN'
                  );
                  return (
                    <div key={sl.id} className="card-pasar p-5 space-y-3">
                      <h3 className="text-lg font-extrabold text-tanah">
                        🛍️ Slot Ambil {sl.jamMulai}–{sl.jamSelesai} ({sl.label}) ·{' '}
                        {slotOrders.length} kantong
                      </h3>
                      {slotOrders.length === 0 ? (
                        <p className="text-sm text-tanah-muda">Belum ada pesanan di slot ini.</p>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-3">
                          {slotOrders.map((ord) => (
                            <div
                              key={ord.id}
                              className="rounded-[16px] border-2 border-dashed border-daun/40 bg-daun-muda/30 p-3.5"
                            >
                              <div className="flex justify-between items-center">
                                <span className="price-num font-extrabold text-lg">{ord.kode}</span>
                                <span className="text-xs font-extrabold bg-daun text-white px-2.5 py-0.5 rounded-full">
                                  Kode: {ord.kodeSerah}
                                </span>
                              </div>
                              <p className="text-sm font-bold mt-1">{ord.pembeliNama}</p>
                              <p className="text-xs text-tanah-muda mt-1">
                                {ord.items.map((i) => `${i.qty}× ${i.nama}`).join(', ')}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* SCREEN 11: Pengaturan Slot, Cut-off & Mesin Batching (F-P2, F-P3, AC-04) */}
      {tab === 'slot' && (
        <div className="space-y-5">
          {/* Stress-test AC-04 Card */}
          <div className="card-pasar p-5 bg-gradient-to-br from-wortel-muda to-white border-wortel/30 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-wortel uppercase">
                <Sparkles className="w-4 h-4" />
                Mesin Batching & 2-Opt Otomatis (PRD Bagian 16 & AC-04)
              </span>
              <h2 className="text-lg font-extrabold text-tanah mt-0.5">
                Uji Pembagian Rute Otomatis (12 Pesanan → 2 Rute)
              </h2>
              <p className="text-sm text-tanah-muda mt-1">
                Sesuai AC-04, jika ada 12 pesanan di satu zona dan kapasitas kurir 10 pesanan, sistem otomatis memecah batch dengan <strong>k-means clustering</strong> dan mengurutkan stop dengan <strong>Nearest-Neighbor + 2-Opt</strong>.
              </p>
            </div>
            <button
              onClick={() => simulateStressBatch12Orders('slot-antar-3')}
              className="btn-wortel text-sm"
            >
              <Zap className="w-4 h-4" />
              Simulasi 12 Pesanan & Jalankan Batching (AC-04)
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {slots.map((sl) => {
              const queuedAntar = orders.filter(
                (o) =>
                  o.slotId === sl.id &&
                  o.mode === 'antar' &&
                  !o.ruteId &&
                  (o.status === 'DIBAYAR' || o.status === 'TUNAI' || o.status === 'DIKEMAS')
              ).length;

              return (
                <div key={sl.id} className="card-pasar p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          sl.mode === 'ambil'
                            ? 'bg-daun-muda text-daun'
                            : 'bg-wortel-muda text-wortel'
                        }`}
                      >
                        {sl.mode === 'ambil' ? '🛍️ Slot Ambil' : '🛵 Slot Antar'}
                      </span>
                      <h3 className="font-extrabold text-base text-tanah mt-1">
                        {sl.jamMulai}–{sl.jamSelesai} · {sl.label}
                      </h3>
                      <p className="text-xs text-tanah-muda">
                        Terisi {sl.terisi}/{sl.kuota}
                        {sl.cutoffAt ? ` · Cut-off ${sl.cutoffAt}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          updateSlot(sl.id, { kuota: Math.max(sl.terisi, sl.kuota - 1) })
                        }
                        className="w-9 h-9 rounded-full bg-krem font-bold"
                        aria-label="Kurangi kuota"
                      >
                        -
                      </button>
                      <span className="text-xs font-extrabold px-1">Kuota {sl.kuota}</span>
                      <button
                        onClick={() => updateSlot(sl.id, { kuota: sl.kuota + 2 })}
                        className="w-9 h-9 rounded-full bg-daun-muda text-daun font-bold"
                        aria-label="Tambah kuota"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {sl.mode === 'antar' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-krem-gelap">
                      <span className="text-xs font-bold text-tanah-muda">
                        Antrean belum masuk rute:{' '}
                        <strong className="text-wortel">{queuedAntar} pesanan</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            updateSlot(sl.id, { cutoffPassed: !sl.cutoffPassed })
                          }
                          className="text-xs font-bold px-3 py-1.5 rounded-full bg-krem hover:bg-krem-gelap"
                        >
                          {sl.cutoffPassed ? 'Buka Lagi Slot' : 'Tutup Cut-off'}
                        </button>
                        <button
                          onClick={() => runCutoffBatching(sl.id)}
                          className="btn-primary min-h-[38px] px-3.5 text-xs"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Jalankan Batching
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add new slot */}
          <div className="card-pasar p-5 space-y-3">
            <h3 className="font-extrabold text-base text-tanah">Tambah Slot Baru</h3>
            <div className="grid sm:grid-cols-5 gap-2.5">
              <select
                value={newSlot.mode}
                onChange={(e) =>
                  setNewSlot({ ...newSlot, mode: e.target.value as 'ambil' | 'antar' })
                }
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm font-bold"
              >
                <option value="ambil">Mode Ambil</option>
                <option value="antar">Mode Antar</option>
              </select>
              <input
                type="text"
                value={newSlot.label}
                onChange={(e) => setNewSlot({ ...newSlot, label: e.target.value })}
                placeholder="Nama slot"
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <input
                type="time"
                value={newSlot.jamMulai}
                onChange={(e) => setNewSlot({ ...newSlot, jamMulai: e.target.value })}
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <input
                type="time"
                value={newSlot.jamSelesai}
                onChange={(e) => setNewSlot({ ...newSlot, jamSelesai: e.target.value })}
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <button
                onClick={() => {
                  addSlot({
                    mode: newSlot.mode,
                    label: newSlot.label,
                    jamMulai: newSlot.jamMulai,
                    jamSelesai: newSlot.jamSelesai,
                    kuota: newSlot.kuota,
                    cutoffAt: newSlot.mode === 'antar' ? newSlot.cutoffAt : undefined,
                  });
                  showToast('Slot baru ditambahkan!', `${newSlot.jamMulai}–${newSlot.jamSelesai}`);
                }}
                className="btn-primary min-h-[44px] text-sm"
              >
                <Plus className="w-4 h-4" />
                Tambah Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCREEN 10: Kelola Produk & Stok (F-P1) */}
      {tab === 'produk' && (
        <div className="space-y-5">
          <form onSubmit={handleAddProduct} className="card-pasar p-5 space-y-3">
            <h2 className="font-extrabold text-base text-tanah">Tambah Produk Baru ke Katalog</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                value={newProd.nama}
                onChange={(e) => setNewProd({ ...newProd, nama: e.target.value })}
                placeholder="Nama sayur / bumbu..."
                className="min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <select
                value={newProd.kategori}
                onChange={(e) =>
                  setNewProd({ ...newProd, kategori: e.target.value as ProductCategory })
                }
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm font-semibold"
              >
                <option value="sayur">Sayur</option>
                <option value="bumbu">Bumbu</option>
                <option value="buah">Buah</option>
                <option value="lauk">Lauk</option>
              </select>
              <input
                type="number"
                min={500}
                step={500}
                value={newProd.harga}
                onChange={(e) => setNewProd({ ...newProd, harga: Number(e.target.value) })}
                placeholder="Harga Rp"
                className="min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <input
                type="text"
                value={newProd.satuan}
                onChange={(e) => setNewProd({ ...newProd, satuan: e.target.value })}
                placeholder="Satuan (ikat/ons/kg)"
                className="min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
              <button type="submit" className="btn-primary min-h-[44px] text-sm">
                <Plus className="w-4 h-4" />
                Simpan Produk
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={newProd.iconKey}
                onChange={(e) =>
                  setNewProd({ ...newProd, iconKey: e.target.value as ProduceIconKey })
                }
                className="min-h-[44px] px-3 rounded-[14px] bg-krem border border-daun/20 text-sm font-semibold"
              >
                <option value="kangkung">Foto Preset: Kangkung</option>
                <option value="bayam">Foto Preset: Bayam</option>
                <option value="sawi">Foto Preset: Sawi</option>
                <option value="wortel">Foto Preset: Wortel</option>
                <option value="tomat">Foto Preset: Tomat</option>
                <option value="cabai">Foto Preset: Cabai Rawit</option>
                <option value="bawang_merah">Foto Preset: Bawang Merah</option>
                <option value="bawang_putih">Foto Preset: Bawang Putih</option>
                <option value="kunyit">Foto Preset: Kunyit</option>
                <option value="jahe">Foto Preset: Jahe</option>
                <option value="pisang">Foto Preset: Pisang</option>
                <option value="pepaya">Foto Preset: Pepaya</option>
                <option value="jeruk">Foto Preset: Jeruk</option>
                <option value="tempe">Foto Preset: Tempe</option>
                <option value="tahu">Foto Preset: Tahu</option>
                <option value="telur">Foto Preset: Telur</option>
              </select>
              <input
                type="url"
                value={newProd.fotoUrl}
                onChange={(e) => setNewProd({ ...newProd, fotoUrl: e.target.value })}
                placeholder="Atau tempel URL foto custom (opsional)..."
                className="min-h-[44px] px-3.5 rounded-[14px] bg-krem border border-daun/20 text-sm"
              />
            </div>
          </form>

          <div className="grid sm:grid-cols-2 gap-3">
            {produk.map((p) => (
              <div key={p.id} className="card-pasar p-4 flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-[14px] overflow-hidden bg-krem shrink-0 border border-daun/15">
                  <ProductPhoto
                    iconKey={p.iconKey}
                    fotoUrl={p.fotoUrl}
                    alt={p.nama}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-sm text-tanah truncate">{p.nama}</p>
                  <p className="price-num text-sm font-bold text-daun">
                    {formatRupiah(p.harga)}{' '}
                    <span className="font-sans text-xs font-normal text-tanah-muda">
                      / {p.satuan} · {p.kategori}
                    </span>
                  </p>
                  <div className="flex items-center gap-1.5 mt-2">
                    <button
                      onClick={() => adjustStock(p.id, -1)}
                      className="w-8 h-8 rounded-full bg-krem font-bold text-sm"
                    >
                      -
                    </button>
                    <span
                      className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                        p.stokHarian === 0
                          ? 'bg-cabai-muda text-cabai'
                          : 'bg-daun-muda text-daun'
                      }`}
                    >
                      Stok: {p.stokHarian}
                    </span>
                    <button
                      onClick={() => adjustStock(p.id, 1)}
                      className="w-8 h-8 rounded-full bg-daun-muda text-daun font-bold text-sm"
                    >
                      +
                    </button>
                    <button
                      onClick={() => adjustStock(p.id, 5)}
                      className="px-2.5 h-8 rounded-full bg-daun text-white font-bold text-xs"
                    >
                      +5
                    </button>
                    <button
                      onClick={() => deleteProduk(p.id)}
                      className="ml-auto w-8 h-8 rounded-full text-cabai hover:bg-cabai-muda flex items-center justify-center"
                      aria-label={`Hapus ${p.nama}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCREEN 14: Rekap Harian & Ekspor CSV (F-P7) */}
      {tab === 'rekap' && (
        <div className="space-y-4">
          <div className="card-pasar p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-tanah">Rekap Penjualan Harian Otomatis</h2>
              <p className="text-sm text-tanah-muda">
                Tanpa catat manual — omzet, produk terlaris, dan pemisahan Tunai vs QRIS.
              </p>
            </div>
            <button onClick={handleExportCsv} className="btn-primary text-sm">
              <Download className="w-4 h-4" />
              Ekspor Rekap ke CSV
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="card-pasar p-5 space-y-3">
              <h3 className="font-extrabold text-base text-tanah">Produk Terlaris Hari Ini</h3>
              <div className="space-y-2.5">
                {stats.topProducts.map((tp, idx) => (
                  <div
                    key={tp.nama}
                    className="flex items-center justify-between border-b border-krem-gelap pb-2 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-daun-muda text-daun font-extrabold text-xs flex items-center justify-center">
                        #{idx + 1}
                      </span>
                      <span className="font-bold text-tanah">{tp.nama}</span>
                    </div>
                    <div className="text-right">
                      <p className="price-num font-bold text-daun">{formatRupiah(tp.omzet)}</p>
                      <p className="text-xs text-tanah-muda">{tp.qty} terjual</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card-pasar p-5 space-y-3">
              <h3 className="font-extrabold text-base text-tanah">Ringkasan Metode Bayar</h3>
              <div className="space-y-3">
                <div className="rounded-[16px] bg-daun-muda/70 p-4 flex justify-between items-center">
                  <div>
                    <p className="text-xs font-extrabold text-daun uppercase">QRIS (Lunas Digital)</p>
                    <p className="text-xs text-tanah-muda">
                      {validOrders.filter((o) => o.metodeBayar === 'qris').length} pesanan
                    </p>
                  </div>
                  <span className="price-num text-xl font-bold text-tanah">
                    {formatRupiah(stats.qrisTotal)}
                  </span>
                </div>
                <div className="rounded-[16px] bg-wortel-muda p-4 flex justify-between items-center">
                  <div>
                    <p className="text-xs font-extrabold text-wortel uppercase">Tunai / COD</p>
                    <p className="text-xs text-tanah-muda">
                      {validOrders.filter((o) => o.metodeBayar === 'tunai').length} pesanan (termasuk setoran kurir)
                    </p>
                  </div>
                  <span className="price-num text-xl font-bold text-tanah">
                    {formatRupiah(stats.tunaiTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
