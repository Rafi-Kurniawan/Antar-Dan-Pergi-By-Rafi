import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Bike,
  CheckCircle2,
  KeyRound,
  Package,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react';
import { formatRupiah } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import type { OrderStatus } from '../../types/domain';
import { ConfettiBurst } from '../ui/ConfettiBurst';
import { LeafletMap } from '../ui/LeafletMap';

const DELIVERY_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'DIBAYAR', label: 'Dibayar / Tunai' },
  { status: 'DIKEMAS', label: 'Dikemas di Lapak' },
  { status: 'MASUK_RUTE', label: 'Masuk Rute Batch' },
  { status: 'DALAM_PERJALANAN', label: 'Dalam Perjalanan' },
  { status: 'SELESAI', label: 'Diterima' },
];

const PICKUP_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'DIBAYAR', label: 'Dibayar / Tunai' },
  { status: 'DIKEMAS', label: 'Dikemas di Lapak' },
  { status: 'SIAP_AMBIL', label: 'Siap Ambil Tanpa Antre' },
  { status: 'SELESAI', label: 'Selesai Diambil' },
];

function getStepIndex(mode: 'ambil' | 'antar', status: OrderStatus): number {
  if (status === 'MENUNGGU_BAYAR' || status === 'DIBATALKAN') return -1;
  if (mode === 'ambil') {
    if (status === 'DIBAYAR' || status === 'TUNAI') return 0;
    if (status === 'DIKEMAS') return 1;
    if (status === 'SIAP_AMBIL') return 2;
    if (status === 'SELESAI') return 3;
    return 0;
  }
  if (status === 'DIBAYAR' || status === 'TUNAI') return 0;
  if (status === 'DIKEMAS') return 1;
  if (status === 'MASUK_RUTE') return 2;
  if (status === 'DIJEMPUT_KURIR' || status === 'DALAM_PERJALANAN') return 3;
  if (status === 'SELESAI') return 4;
  return 0;
}

export const OrderTrackView: React.FC = () => {
  const orders = useAppStore((s) => s.orders);
  const routes = useAppStore((s) => s.routes);
  const slots = useAppStore((s) => s.slots);
  const zones = useAppStore((s) => s.zones);
  const lapak = useAppStore((s) => s.lapak);
  const activeTrackOrderId = useAppStore((s) => s.activeTrackOrderId);
  const setActiveTrackOrderId = useAppStore((s) => s.setActiveTrackOrderId);
  const setActiveRole = useAppStore((s) => s.setActiveRole);
  const reorderFromHistory = useAppStore((s) => s.reorderFromHistory);
  const reducedMotion = useAppStore((s) => s.accessibility.reducedMotion);

  const order = useMemo(
    () => orders.find((o) => o.id === activeTrackOrderId) ?? orders[0],
    [orders, activeTrackOrderId]
  );

  if (!order) {
    return (
      <div className="card-pasar p-8 text-center max-w-lg mx-auto">
        <p className="font-bold">Belum ada pesanan untuk dilacak.</p>
      </div>
    );
  }

  const slot = slots.find((s) => s.id === order.slotId);
  const zona = order.zonaId ? zones.find((z) => z.id === order.zonaId) : undefined;
  const route = order.ruteId ? routes.find((r) => r.id === order.ruteId) : undefined;
  const steps = order.mode === 'antar' ? DELIVERY_STEPS : PICKUP_STEPS;
  const currentIdx = getStepIndex(order.mode, order.status);
  const progressPct =
    currentIdx < 0 ? 0 : Math.round((currentIdx / (steps.length - 1)) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12">
      {/* Quick order selector so user can inspect any active order */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {orders.slice(0, 6).map((o) => (
          <button
            key={o.id}
            onClick={() => setActiveTrackOrderId(o.id)}
            className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-extrabold border transition-colors ${
              o.id === order.id
                ? 'bg-daun text-white border-daun'
                : 'bg-white text-tanah border-daun/20 hover:bg-daun-muda/60'
            }`}
          >
            {o.kode} · {o.pembeliNama} ({o.status.replace('_', ' ')})
          </button>
        ))}
      </div>

      {/* Confetti celebration on SELESAI (PRD Section 10.4) */}
      {order.status === 'SELESAI' && (
        <div className="card-pasar p-6 bg-gradient-to-br from-daun-muda via-white to-kunyit-muda text-center space-y-2 border-daun/30 overflow-hidden">
          <ConfettiBurst />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-daun text-white px-4 py-1 text-xs font-extrabold">
            <Sparkles className="w-4 h-4" />
            Pesanan Diterima!
          </span>
          <h2 className="text-2xl font-extrabold text-tanah">Selamat masak, {order.pembeliNama}! 🥬🌶️</h2>
          <p className="text-sm text-tanah-muda">
            Terima kasih sudah belanja lokal di {lapak.nama}. Sayur segar siap diolah!
          </p>
          <button
            onClick={() => reorderFromHistory(order.id)}
            className="btn-primary mt-2 text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Pesan Ulang Sekali Ketuk
          </button>
        </div>
      )}

      {/* Header Card + Big Senior-Friendly Handover Code */}
      <div className="card-pasar p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-daun-muda text-daun px-3 py-1 text-xs font-extrabold">
                Pesanan {order.kode}
              </span>
              <span className="rounded-full bg-krem-gelap text-tanah px-3 py-1 text-xs font-bold">
                {order.mode === 'ambil' ? '🛍️ Mode Ambil' : '🛵 Antar Gabungan'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-tanah mt-2">
              {order.status.replace(/_/g, ' ')}
            </h1>
            <p className="text-sm text-tanah-muda mt-0.5">
              Slot {slot ? `${slot.jamMulai}–${slot.jamSelesai}` : '-'}
              {zona ? ` · ${zona.nama}` : ''}
              {order.stopUrutan ? ` · Stop #${order.stopUrutan}` : ''}
            </p>
          </div>

          {/* 4-Digit Handover Code (PRD Wireframe 10.7) */}
          <div className="rounded-[18px] bg-kunyit-muda border-2 border-kunyit px-4 py-3 text-center">
            <p className="text-[11px] font-extrabold text-tanah uppercase tracking-wider flex items-center justify-center gap-1">
              <KeyRound className="w-3.5 h-3.5" />
              Kode Serah
            </p>
            <p className="price-num text-2xl font-bold tracking-[0.28em] text-tanah mt-0.5 pl-1">
              {order.kodeSerah.split('').join(' ')}
            </p>
            <p className="text-[11px] text-tanah-muda">
              Tunjukkan ke {order.mode === 'ambil' ? 'Lapak Antar Dan Pergi' : 'Kurir'}
            </p>
          </div>
        </div>

        {/* Animated Scooter / Bag Progress Track (PRD Section 10.4) */}
        {order.status !== 'DIBATALKAN' && (
          <div className="pt-3 pb-2">
            <div className="relative h-3 rounded-full bg-krem-gelap">
              <motion.div
                className={`h-full rounded-full ${
                  order.mode === 'antar' ? 'bg-wortel' : 'bg-daun'
                }`}
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.6 }}
              />
              <motion.div
                initial={false}
                animate={{ left: `${progressPct}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.6 }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-white border-2 border-wortel shadow-md flex items-center justify-center text-lg"
              >
                {order.mode === 'antar' ? '🛵' : '🛍️'}
              </motion.div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {steps.map((st, idx) => {
                const done = currentIdx >= idx;
                const active = currentIdx === idx;
                return (
                  <div
                    key={st.status}
                    className={`rounded-[14px] p-2.5 border text-xs font-bold transition-colors ${
                      active
                        ? 'bg-daun text-white border-daun shadow-sm'
                        : done
                          ? 'bg-daun-muda/70 text-tanah border-daun/25'
                          : 'bg-krem/60 text-tanah-muda border-krem-gelap'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-white' : done ? 'text-daun' : 'text-tanah-muda/40'
                        }`}
                      />
                      <span className="leading-tight">{st.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Mini Map when assigned to a Route (F-B10) */}
      {order.mode === 'antar' && route && (
        <div className="card-pasar p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
                <Bike className="w-5 h-5 text-wortel" />
                Posisi Kurir Live · {route.kurirNama}
              </h2>
              <p className="text-sm text-tanah-muda">
                {route.kode} · Kurir sedang di Stop #{route.currentStopIndex + 1} dari{' '}
                {route.stops.length} · Jarak rute {route.jarakKm} km
              </p>
            </div>
            <button
              onClick={() => setActiveRole('kurir')}
              className="btn-soft min-h-[42px] px-4 text-xs"
            >
              Buka Tampilan Kurir untuk Serahkan →
            </button>
          </div>

          <LeafletMap
            center={order.lokasi ?? lapak.lokasi}
            zoom={15}
            heightClass="h-60"
            lapakLokasi={lapak.lokasi}
            lapakNama={lapak.nama}
            zones={zona ? [zona] : []}
            route={route}
          />
        </div>
      )}

      {/* Order Items & Timeline Log */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card-pasar p-5 space-y-3">
          <h3 className="font-extrabold text-base text-tanah flex items-center gap-2">
            <Package className="w-5 h-5 text-daun" />
            Rincian Belanja
          </h3>
          <ul className="space-y-2 text-sm">
            {order.items.map((item) => (
              <li
                key={item.produkId}
                className="flex justify-between gap-2 border-b border-krem-gelap pb-2"
              >
                <div>
                  <p className="font-bold text-tanah">
                    {item.qty}× {item.nama}
                  </p>
                  {item.catatan && (
                    <p className="text-xs text-wortel font-semibold">
                      Catatan: "{item.catatan}"
                    </p>
                  )}
                </div>
                <span className="price-num font-bold shrink-0">
                  {formatRupiah(item.harga * item.qty)}
                </span>
              </li>
            ))}
          </ul>
          <div className="text-sm space-y-1 pt-1">
            <div className="flex justify-between text-tanah-muda">
              <span>Ongkir {order.diskonTitikSerah ? '(Titik Serah -30%)' : ''}</span>
              <span className="price-num font-bold text-tanah">
                {order.ongkir === 0 ? 'Gratis' : formatRupiah(order.ongkir)}
              </span>
            </div>
            <div className="flex justify-between text-tanah-muda">
              <span>Biaya layanan</span>
              <span className="price-num font-bold text-tanah">
                {formatRupiah(order.biayaLayanan)}
              </span>
            </div>
            <div className="flex justify-between font-extrabold text-base pt-1 text-daun">
              <span>Total ({order.metodeBayar.toUpperCase()})</span>
              <span className="price-num">{formatRupiah(order.total)}</span>
            </div>
          </div>
        </div>

        <div className="card-pasar p-5 space-y-3">
          <h3 className="font-extrabold text-base text-tanah flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-wortel" />
            Riwayat Status Real-time
          </h3>
          <div className="space-y-3">
            {[...order.statusLog].reverse().map((log, idx) => (
              <div key={`${log.status}-${idx}`} className="flex items-start gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-daun mt-1.5 shrink-0" />
                <div className="text-sm">
                  <p className="font-extrabold text-tanah">
                    {log.status.replace(/_/g, ' ')}{' '}
                    <span className="font-semibold text-tanah-muda text-xs">· {log.waktu}</span>
                  </p>
                  <p className="text-xs text-tanah-muda">
                    {log.oleh}
                    {log.keterangan ? ` — ${log.keterangan}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-krem-gelap flex flex-wrap gap-2">
            <button
              onClick={() => setActiveRole('pedagang')}
              className="btn-soft min-h-[40px] px-3.5 text-xs"
            >
              <Store className="w-4 h-4" />
              Proses di Dasbor Pedagang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
