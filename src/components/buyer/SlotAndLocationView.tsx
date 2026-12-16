import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bike,
  Clock,
  MapPin,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { estimateBatchOngkir } from '../../lib/batching';
import { formatRupiah } from '../../lib/format';
import { detectZoneForPoint, findNearestTitikSerah } from '../../lib/geo';
import { useAppStore } from '../../store/useAppStore';
import type { OrderMode } from '../../types/domain';
import { LeafletMap } from '../ui/LeafletMap';

export const SlotAndLocationView: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const zones = useAppStore((s) => s.zones);
  const titikSerah = useAppStore((s) => s.titikSerah);
  const slots = useAppStore((s) => s.slots);
  const orders = useAppStore((s) => s.orders);
  const config = useAppStore((s) => s.config);
  const draft = useAppStore((s) => s.draft);
  const updateDraft = useAppStore((s) => s.updateDraft);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const simulateNeighborJoinBatch = useAppStore((s) => s.simulateNeighborJoinBatch);
  const reducedMotion = useAppStore((s) => s.accessibility.reducedMotion);

  const modeSlots = useMemo(
    () => slots.filter((sl) => sl.mode === draft.mode),
    [slots, draft.mode]
  );

  const selectedSlot = useMemo(
    () => modeSlots.find((s) => s.id === draft.slotId) ?? modeSlots.find((s) => s.terisi < s.kuota && !s.cutoffPassed),
    [modeSlots, draft.slotId]
  );

  const detectedZone = useMemo(() => {
    if (draft.titikSerahId) {
      const ts = titikSerah.find((t) => t.id === draft.titikSerahId);
      if (ts) return zones.find((z) => z.id === ts.zonaId) ?? null;
    }
    return detectZoneForPoint(draft.lokasi, zones);
  }, [draft.lokasi, draft.titikSerahId, titikSerah, zones]);

  const nearestDropoff = useMemo(
    () => findNearestTitikSerah(draft.lokasi, titikSerah),
    [draft.lokasi, titikSerah]
  );

  const existingNeighborsInBatch = useMemo(() => {
    if (!selectedSlot || !detectedZone) return 0;
    return orders.filter(
      (o) =>
        o.mode === 'antar' &&
        o.slotId === selectedSlot.id &&
        o.zonaId === detectedZone.id &&
        o.status !== 'DIBATALKAN'
    ).length;
  }, [orders, selectedSlot, detectedZone]);

  const ongkirEstimate = useMemo(() => {
    if (!detectedZone) return null;
    return estimateBatchOngkir(lapak.lokasi, detectedZone, existingNeighborsInBatch, config);
  }, [lapak.lokasi, detectedZone, existingNeighborsInBatch, config]);

  const handleModeSwitch = (mode: OrderMode) => {
    const firstAvailable = slots.find(
      (sl) => sl.mode === mode && sl.terisi < sl.kuota && !sl.cutoffPassed
    );
    updateDraft({ mode, slotId: firstAvailable?.id ?? '' });
  };

  const handlePinOutsideTest = () => {
    // Point intentionally south-east outside all polygons (AC-05)
    updateDraft({
      titikSerahId: undefined,
      lokasi: { lat: -7.686, lng: 109.681 },
      alamatCatatan: 'Pin uji luar zona layanan',
    });
  };

  const canProceed =
    Boolean(selectedSlot) &&
    !selectedSlot?.cutoffPassed &&
    (selectedSlot?.terisi ?? 0) < (selectedSlot?.kuota ?? 0) &&
    (draft.mode === 'ambil' || Boolean(detectedZone));

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-12">
      <button
        onClick={() => setBuyerScreen('keranjang')}
        className="inline-flex items-center gap-2 font-bold text-tanah hover:text-daun min-h-[48px]"
      >
        <ArrowLeft className="w-5 h-5" />
        Kembali ke Keranjang
      </button>

      {/* Big Animated Mode Toggle (PRD Section 10.4 & 10.7) */}
      <div className="card-pasar p-2.5">
        <div className="grid grid-cols-2 gap-2 relative">
          {(['ambil', 'antar'] as OrderMode[]).map((mode) => {
            const active = draft.mode === mode;
            const isAntar = mode === 'antar';
            return (
              <button
                key={mode}
                onClick={() => handleModeSwitch(mode)}
                className={`relative z-10 min-h-[60px] rounded-[16px] px-4 py-3 flex items-center justify-center gap-2.5 font-extrabold text-base transition-colors ${
                  active ? 'text-white' : 'text-tanah hover:bg-krem'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId={reducedMotion ? undefined : 'modeTogglePill'}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={`absolute inset-0 rounded-[16px] -z-10 ${
                      isAntar ? 'bg-wortel shadow-wortel' : 'bg-daun shadow-daun'
                    }`}
                  />
                )}
                {isAntar ? <Bike className="w-5 h-5" /> : <ShoppingBag className="w-5 h-5" />}
                <span>{isAntar ? 'Antar Gabungan' : 'Ambil di Lapak'}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-tanah-muda text-center mt-2 px-2">
          {draft.mode === 'ambil'
            ? 'Datang sesuai jam slot, kantong sudah dikemas tanpa antre · Ongkir Rp0'
            : 'Pesanan satu zona digabung dalam 1 rute kurir · Ongkir patungan hemat ≥50%'}
        </p>
      </div>

      {/* Location & Zone Map (Only for Antar Gabungan — Screen 5) */}
      {draft.mode === 'antar' && (
        <div className="card-pasar p-5 space-y-4">
          <div className="flex items-start justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
                <MapPin className="w-5 h-5 text-wortel" />
                Lokasi Antar & Deteksi Zona Otomatis
              </h2>
              <p className="text-sm text-tanah-muda">
                Klik peta atau geser pin 🏠, atau pilih Titik Serah Kolektif (diskon 30%).
              </p>
            </div>
            <button
              onClick={handlePinOutsideTest}
              className="text-xs font-bold text-cabai bg-cabai-muda hover:bg-cabai/20 px-3 py-2 rounded-full"
            >
              Uji Pin Luar Zona (AC-05)
            </button>
          </div>

          <LeafletMap
            center={draft.lokasi}
            zoom={14}
            heightClass="h-64 sm:h-72"
            lapakLokasi={lapak.lokasi}
            lapakNama={lapak.nama}
            zones={zones}
            titikSerahList={titikSerah}
            selectedTitikSerahId={draft.titikSerahId}
            userPin={draft.lokasi}
            onMapClick={(latlng) =>
              updateDraft({ lokasi: latlng, titikSerahId: undefined })
            }
            onSelectTitikSerah={(ts) =>
              updateDraft({
                titikSerahId: ts.id,
                lokasi: ts.lokasi,
                zonaId: ts.zonaId,
              })
            }
          />

          {/* Zone detection feedback OR Outside-zone AC-05 recovery */}
          {detectedZone ? (
            <div className="rounded-[16px] bg-daun-muda/70 border border-daun/20 p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-daun uppercase tracking-wide">
                  Zona Terdeteksi (Point-in-Polygon)
                </p>
                <p className="font-extrabold text-base text-tanah">
                  {detectedZone.nama}
                  {draft.titikSerahId && (
                    <span className="ml-2 inline-block rounded-full bg-kunyit px-2.5 py-0.5 text-xs font-extrabold">
                      Titik Serah · Diskon 30%
                    </span>
                  )}
                </p>
              </div>
              <span className="text-xs font-semibold text-tanah-muda">
                {draft.lokasi.lat.toFixed(4)}, {draft.lokasi.lng.toFixed(4)}
              </span>
            </div>
          ) : (
            <div className="rounded-[16px] bg-cabai-muda border border-cabai/30 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-cabai shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-cabai">
                    Pin berada di luar semua zona antar (AC-05)
                  </p>
                  <p className="text-sm text-tanah mt-0.5">
                    Antar langsung ke alamat belum tersedia di titik ini. Anda bisa memilih{' '}
                    <strong>Titik Serah Kolektif terdekat</strong> atau pindah ke{' '}
                    <strong>Mode Ambil</strong>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {nearestDropoff && (
                  <button
                    onClick={() =>
                      updateDraft({
                        titikSerahId: nearestDropoff.titik.id,
                        lokasi: nearestDropoff.titik.lokasi,
                        zonaId: nearestDropoff.titik.zonaId,
                      })
                    }
                    className="btn-wortel text-sm"
                  >
                    Pilih {nearestDropoff.titik.nama} ({nearestDropoff.jarakKm} km · Diskon 30%)
                  </button>
                )}
                <button
                  onClick={() => handleModeSwitch('ambil')}
                  className="btn-soft text-sm"
                >
                  Pindah ke Mode Ambil
                </button>
              </div>
            </div>
          )}

          {/* Collective Drop-off Quick Picker */}
          <div>
            <p className="text-sm font-extrabold text-tanah mb-2">
              Atau pilih Titik Serah Kolektif (Hemat 30% Ongkir):
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {titikSerah.map((ts) => {
                const selected = draft.titikSerahId === ts.id;
                const z = zones.find((zn) => zn.id === ts.zonaId);
                return (
                  <button
                    key={ts.id}
                    onClick={() =>
                      updateDraft({
                        titikSerahId: selected ? undefined : ts.id,
                        lokasi: ts.lokasi,
                        zonaId: ts.zonaId,
                      })
                    }
                    className={`text-left p-3 rounded-[16px] border-2 transition-all ${
                      selected
                        ? 'border-wortel bg-wortel-muda'
                        : 'border-krem-gelap bg-krem/60 hover:border-daun/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-tanah">📍 {ts.nama}</span>
                      <span className="text-[11px] font-extrabold bg-kunyit text-tanah px-2 py-0.5 rounded-full shrink-0">
                        -30%
                      </span>
                    </div>
                    <p className="text-xs text-tanah-muda mt-1 line-clamp-1">{ts.keterangan}</p>
                    <p className="text-[11px] font-bold text-daun mt-1">{z?.nama}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {!draft.titikSerahId && (
            <div>
              <label className="block text-sm font-bold text-tanah mb-1.5">
                Patokan / alamat rumah untuk kurir
              </label>
              <input
                type="text"
                value={draft.alamatCatatan}
                onChange={(e) => updateDraft({ alamatCatatan: e.target.value })}
                placeholder="Mis. Jl. Melati No. 7, pagar hijau dekat warung es"
                className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-wortel"
              />
            </div>
          )}
        </div>
      )}

      {/* Slot Selection Cards (F-B5, AC-01, AC-02) */}
      <div className="card-pasar p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
            <Clock className="w-5 h-5 text-daun" />
            Pilih Slot {draft.mode === 'ambil' ? 'Ambil' : 'Antar Gabungan'}
          </h2>
          <span className="text-xs font-semibold text-tanah-muda">
            Hijau longgar · Kuning sedang · Merah hampir penuh
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {modeSlots.map((sl) => {
            const ratio = sl.kuota > 0 ? sl.terisi / sl.kuota : 1;
            const isFull = sl.terisi >= sl.kuota;
            const isCutoff = Boolean(sl.cutoffPassed);
            const disabled = isFull || isCutoff;
            const almostFull = !disabled && ratio >= 0.8;
            const selected = selectedSlot?.id === sl.id && !disabled;

            const barColor =
              isFull || almostFull
                ? 'bg-cabai'
                : ratio >= 0.55
                  ? 'bg-kunyit'
                  : 'bg-daun';

            return (
              <button
                key={sl.id}
                disabled={disabled}
                onClick={() => updateDraft({ slotId: sl.id })}
                className={`text-left p-4 rounded-[18px] border-2 transition-all min-h-[104px] ${
                  disabled
                    ? 'bg-gray-50 border-gray-200 opacity-60 cursor-not-allowed'
                    : selected
                      ? draft.mode === 'antar'
                        ? 'bg-wortel-muda border-wortel shadow-wortel'
                        : 'bg-daun-muda border-daun shadow-daun'
                      : 'bg-white border-krem-gelap hover:border-daun/50'
                } ${almostFull && !reducedMotion ? 'animate-pulse-cabai' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-base text-tanah">
                    {sl.jamMulai}–{sl.jamSelesai}
                  </span>
                  {isFull ? (
                    <span className="rounded-full bg-cabai text-white px-2.5 py-0.5 text-xs font-extrabold">
                      Penuh
                    </span>
                  ) : isCutoff ? (
                    <span className="rounded-full bg-tanah-muda text-white px-2.5 py-0.5 text-xs font-extrabold">
                      Cut-off lewat
                    </span>
                  ) : almostFull ? (
                    <span className="rounded-full bg-cabai text-white px-2.5 py-0.5 text-xs font-extrabold">
                      Sisa {sl.kuota - sl.terisi}!
                    </span>
                  ) : (
                    <span className="rounded-full bg-daun-muda text-daun px-2.5 py-0.5 text-xs font-extrabold">
                      Tersedia
                    </span>
                  )}
                </div>

                <p className="text-xs font-semibold text-tanah-muda mt-1">
                  {sl.label}
                  {sl.cutoffAt ? ` · Cut-off ${sl.cutoffAt}` : ''}
                </p>

                <div className="mt-3">
                  <div className="h-2.5 w-full rounded-full bg-krem-gelap overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }}
                    />
                  </div>
                  <p className="text-xs font-bold text-tanah-muda mt-1 text-right">
                    {sl.terisi}/{sl.kuota} pesanan
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Batch Meter & Dynamic Fee Preview (PRD Section 10.4, F-B7, Section 11.1) */}
      {draft.mode === 'antar' && detectedZone && selectedSlot && ongkirEstimate && (
        <div className="card-pasar p-5 bg-gradient-to-br from-white to-wortel-muda/50 border-wortel/25 space-y-4">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-wortel uppercase tracking-wide">
                <Users className="w-4 h-4" />
                Meter Batch Patungan · {detectedZone.nama}
              </span>
              <h3 className="text-lg font-extrabold text-tanah mt-0.5">
                Tetangga satu zona yang ikut:{' '}
                <span className="price-num text-wortel">
                  {existingNeighborsInBatch}/{config.targetBatchPenuh}
                </span>
              </h3>
            </div>

            <button
              onClick={() => simulateNeighborJoinBatch(selectedSlot.id, detectedZone.id)}
              disabled={selectedSlot.terisi >= selectedSlot.kuota}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-wortel/40 px-3.5 py-2 text-xs font-extrabold text-tanah shadow-sm hover:bg-wortel-muda disabled:opacity-40"
            >
              <UserPlus className="w-4 h-4 text-wortel" />
              Simulasi +1 Tetangga Ikut
            </button>
          </div>

          <div className="h-3.5 w-full rounded-full bg-white border border-wortel/20 overflow-hidden p-0.5">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-kunyit via-wortel to-daun"
              initial={false}
              animate={{
                width: `${Math.min(
                  100,
                  Math.round(((existingNeighborsInBatch + 1) / config.targetBatchPenuh) * 100)
                )}%`,
              }}
              transition={{ duration: 0.45 }}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-white p-3.5 border border-daun/15">
              <p className="text-xs font-bold text-tanah-muda">
                {draft.titikSerahId
                  ? 'Ongkir Anda (Titik Serah -30%)'
                  : 'Ongkir Anda saat ini'}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <motion.span
                  key={
                    draft.titikSerahId
                      ? ongkirEstimate.ongkirTitikSerahSaatIni
                      : ongkirEstimate.ongkirSaatIni
                  }
                  initial={reducedMotion ? false : { scale: 1.18, color: '#2E9E5B' }}
                  animate={{ scale: 1, color: '#3B2F2A' }}
                  className="price-num text-2xl font-bold"
                >
                  {formatRupiah(
                    draft.titikSerahId
                      ? ongkirEstimate.ongkirTitikSerahSaatIni
                      : ongkirEstimate.ongkirSaatIni
                  )}
                </motion.span>
                <span className="text-xs font-bold text-daun">
                  → bisa turun ke{' '}
                  {formatRupiah(
                    draft.titikSerahId
                      ? ongkirEstimate.ongkirTitikSerahMinimal
                      : ongkirEstimate.ongkirMinimal
                  )}
                </span>
              </div>
              <p className="text-xs text-tanah-muda mt-1">
                Selisih penurunan ongkir saat cut-off dikembalikan otomatis!
              </p>
            </div>

            <div className="rounded-[16px] bg-daun-muda/70 p-3.5 border border-daun/20 flex flex-col justify-center">
              <p className="text-xs font-bold text-daun flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Hemat dibanding Ojol Instan
              </p>
              <p className="price-num text-xl font-bold text-tanah mt-1">
                Hemat {formatRupiah(ongkirEstimate.hematVsOjol)}
              </p>
              <p className="text-xs text-tanah-muda mt-0.5">
                Ojol instan area ini rata-rata {formatRupiah(detectedZone.ojolReferensi)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Proceed Button */}
      <button
        disabled={!canProceed}
        onClick={() => setBuyerScreen('checkout')}
        className={draft.mode === 'antar' ? 'btn-wortel w-full text-base' : 'btn-primary w-full text-base'}
      >
        Lanjut ke Checkout & Pembayaran
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
};
