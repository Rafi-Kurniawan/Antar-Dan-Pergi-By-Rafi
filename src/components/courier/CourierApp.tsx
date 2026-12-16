import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Bike,
  Camera,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  MapPin,
  PackageCheck,
  Phone,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { formatRupiah, maskPhone } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import type { RuteStop } from '../../types/domain';
import { LeafletMap } from '../ui/LeafletMap';

export const CourierApp: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const routes = useAppStore((s) => s.routes);
  const orders = useAppStore((s) => s.orders);
  const zones = useAppStore((s) => s.zones);
  const confirmRoutePickup = useAppStore((s) => s.confirmRoutePickup);
  const confirmStopHandover = useAppStore((s) => s.confirmStopHandover);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedRouteId, setSelectedRouteId] = useState<string>(routes[0]?.id ?? '');
  const [activeHandoverStop, setActiveHandoverStop] = useState<RuteStop | null>(null);
  const [kodeInput, setKodeInput] = useState('');
  const [handoverError, setHandoverError] = useState<string | null>(null);
  const [forcePhoto, setForcePhoto] = useState(false);

  const activeRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? routes[0] ?? null,
    [routes, selectedRouteId]
  );

  // Earnings & COD Cash Summary (F-K5, F-K6)
  const summary = useMemo(() => {
    let pendapatanHariIni = 0;
    let tunaiHarusDisetor = 0;
    let stopSelesai = 0;

    for (const r of routes) {
      pendapatanHariIni += r.pendapatanKurir;
      for (const st of r.stops) {
        if (st.diserahkanAt) {
          stopSelesai++;
          tunaiHarusDisetor += st.tunaiDiterima ?? 0;
        }
      }
    }

    return {
      pendapatanHariIni,
      pendapatanMingguanEstimasi: pendapatanHariIni * 6,
      tunaiHarusDisetor,
      stopSelesai,
    };
  }, [routes]);

  const buildGoogleMapsUrl = () => {
    if (!activeRoute || activeRoute.stops.length === 0) return '#';
    const origin = `${lapak.lokasi.lat},${lapak.lokasi.lng}`;
    const last = activeRoute.stops[activeRoute.stops.length - 1].lokasi;
    const destination = `${last.lat},${last.lng}`;
    const waypoints = activeRoute.stops
      .slice(0, -1)
      .map((s) => `${s.lokasi.lat},${s.lokasi.lng}`)
      .join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}${
      waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : ''
    }&travelmode=driving`;
  };

  const openHandoverModal = (stop: RuteStop) => {
    const ord = orders.find((o) => o.id === stop.pesananId);
    setActiveHandoverStop(stop);
    setKodeInput('');
    setHandoverError(null);
    setForcePhoto((ord?.salahKodeCount ?? 0) >= 3);
  };

  const submitCodeHandover = () => {
    if (!activeRoute || !activeHandoverStop) return;
    const res = confirmStopHandover({
      ruteId: activeRoute.id,
      stopId: activeHandoverStop.id,
      kodeInput,
    });
    if (res.ok) {
      setActiveHandoverStop(null);
    } else {
      setHandoverError(res.error ?? 'Kode tidak valid');
      if (res.forcePhoto) setForcePhoto(true);
    }
  };

  const submitSimulatedPhotoHandover = () => {
    if (!activeRoute || !activeHandoverStop) return;
    const res = confirmStopHandover({
      ruteId: activeRoute.id,
      stopId: activeHandoverStop.id,
      buktiFotoUrl: 'data:image/svg+xml;utf8,bukti-foto-serah',
    });
    if (res.ok) {
      setActiveHandoverStop(null);
    }
  };

  const activeZone = activeRoute
    ? zones.find((z) => z.id === activeRoute.zonaId)
    : undefined;

  const activeHandoverOrder = activeHandoverStop
    ? orders.find((o) => o.id === activeHandoverStop.pesananId)
    : undefined;

  return (
    <div className="space-y-5 pb-12">
      {/* Courier Header + Earnings & Cash Tracker (F-K5, F-K6) */}
      <div className="card-pasar p-5 bg-gradient-to-r from-wortel to-[#E46E22] text-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-white/85">
              Aplikasi Web Kurir · Mode Hemat Kuota
            </span>
            <h1 className="text-2xl font-extrabold flex items-center gap-2 mt-0.5">
              <Bike className="w-7 h-7" />
              Rian Pratama & Tim Kurir
            </h1>
          </div>
          <span className="rounded-full bg-white/20 px-4 py-1.5 text-sm font-extrabold">
            {routes.length} Rute Hari Ini · {summary.stopSelesai} Stop Selesai
          </span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-[16px] bg-white/15 backdrop-blur-sm p-3.5">
            <p className="text-xs font-semibold text-white/85 flex items-center gap-1.5">
              <Wallet className="w-4 h-4" />
              Pendapatan Kurir Hari Ini (85%)
            </p>
            <p className="price-num text-2xl font-bold mt-1">
              {formatRupiah(summary.pendapatanHariIni)}
            </p>
          </div>
          <div className="rounded-[16px] bg-white/15 backdrop-blur-sm p-3.5">
            <p className="text-xs font-semibold text-white/85 flex items-center gap-1.5">
              <Bike className="w-4 h-4" />
              Proyeksi Pendapatan Mingguan
            </p>
            <p className="price-num text-2xl font-bold mt-1">
              {formatRupiah(summary.pendapatanMingguanEstimasi)}
            </p>
          </div>
          <div className="rounded-[16px] bg-tanah/30 backdrop-blur-sm p-3.5 border border-white/20">
            <p className="text-xs font-semibold text-white/90 flex items-center gap-1.5">
              <Banknote className="w-4 h-4" />
              Uang Tunai/COD Wajib Setor ke Lapak
            </p>
            <p className="price-num text-2xl font-bold mt-1">
              {formatRupiah(summary.tunaiHarusDisetor)}
            </p>
          </div>
        </div>
      </div>

      {/* Route Selector List (Screen 15: Rute Hari Ini F-K1) */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {routes.map((r) => {
          const z = zones.find((zn) => zn.id === r.zonaId);
          const doneCount = r.stops.filter((s) => s.diserahkanAt).length;
          const active = activeRoute?.id === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setSelectedRouteId(r.id)}
              className={`shrink-0 text-left px-4 py-3 rounded-[18px] border-2 transition-all ${
                active
                  ? 'bg-wortel-muda border-wortel shadow-wortel'
                  : 'bg-white border-krem-gelap hover:border-wortel/40'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-tanah">{r.kode}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    r.status === 'SELESAI'
                      ? 'bg-daun text-white'
                      : r.status === 'DALAM_PERJALANAN'
                        ? 'bg-wortel text-white'
                        : 'bg-kunyit text-tanah'
                  }`}
                >
                  {r.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-tanah-muda mt-0.5">
                {z?.nama} · {doneCount}/{r.stops.length} stop · {r.jarakKm} km ·{' '}
                <strong className="text-daun">{formatRupiah(r.pendapatanKurir)}</strong>
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Route Detail + Map (Screen 16: F-K2, F-K3) */}
      {activeRoute ? (
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <div className="card-pasar p-5 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-tanah">
                    {activeRoute.kode} · {activeZone?.nama}
                  </h2>
                  <p className="text-sm text-tanah-muda">
                    Kurir: <strong>{activeRoute.kurirNama}</strong> · Total{' '}
                    <strong>{activeRoute.jarakKm} km</strong>
                    {activeRoute.jarakSebelum2OptKm &&
                      activeRoute.jarakSebelum2OptKm > activeRoute.jarakKm && (
                        <span className="ml-1.5 text-daun font-bold">
                          (2-Opt hemat {(activeRoute.jarakSebelum2OptKm - activeRoute.jarakKm).toFixed(2)} km!)
                        </span>
                      )}
                  </p>
                </div>

                <a
                  href={buildGoogleMapsUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-soft min-h-[42px] px-4 text-xs"
                >
                  Buka di Google Maps
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>

              <LeafletMap
                center={activeRoute.stops[0]?.lokasi ?? lapak.lokasi}
                zoom={15}
                heightClass="h-72 sm:h-80"
                lapakLokasi={lapak.lokasi}
                lapakNama={lapak.nama}
                zones={activeZone ? [activeZone] : []}
                route={activeRoute}
              />

              {/* Pickup Confirm Button (F-K3) */}
              {activeRoute.status === 'SIAP_JEMPUT' && (
                <button
                  onClick={() => confirmRoutePickup(activeRoute.id)}
                  className="btn-primary w-full text-base"
                >
                  <PackageCheck className="w-5 h-5" />
                  Konfirmasi Semua {activeRoute.stops.length} Kantong Sudah Dijemput dari Lapak
                </button>
              )}
            </div>
          </div>

          {/* Numbered Stop Sequence List */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="font-extrabold text-lg text-tanah flex items-center gap-2">
              <MapPin className="w-5 h-5 text-wortel" />
              Urutan Stop ({activeRoute.stops.length} Tujuan)
            </h3>

            {activeRoute.stops.map((stop) => {
              const ord = orders.find((o) => o.id === stop.pesananId);
              if (!ord) return null;
              const done = Boolean(stop.diserahkanAt);

              return (
                <div
                  key={stop.id}
                  className={`card-pasar p-4 space-y-2.5 border-2 ${
                    done
                      ? 'border-daun/30 bg-daun-muda/30'
                      : 'border-wortel/25 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-full font-extrabold text-sm flex items-center justify-center shrink-0 ${
                          done ? 'bg-daun text-white' : 'bg-tanah text-white'
                        }`}
                      >
                        {done ? '✓' : `#${stop.urutan}`}
                      </span>
                      <div>
                        <p className="font-extrabold text-base text-tanah">
                          {ord.kode} · {ord.pembeliNama}
                        </p>
                        <p className="text-xs text-tanah-muda">
                          ETA {stop.eta} · {stop.labelLokasi}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold shrink-0 ${
                        ord.metodeBayar === 'tunai'
                          ? 'bg-kunyit text-tanah'
                          : 'bg-daun-muda text-daun'
                      }`}
                    >
                      {ord.metodeBayar === 'tunai'
                        ? `COD ${formatRupiah(ord.total)}`
                        : 'QRIS Lunas'}
                    </span>
                  </div>

                  {/* Privacy NFR: Masked phone number + call button */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="font-bold text-tanah-muda">
                      HP Pembeli: <strong className="text-tanah">{maskPhone(ord.pembeliHp)}</strong>
                    </span>
                    <button
                      onClick={() =>
                        showToast(
                          `Menghubungi ${ord.pembeliNama}...`,
                          `Panggilan tersambung lewat nomor samaran ${maskPhone(ord.pembeliHp)} (Privasi terjaga).`,
                          'info'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-krem px-3 py-1.5 font-bold text-tanah hover:bg-krem-gelap"
                    >
                      <Phone className="w-3.5 h-3.5 text-daun" />
                      Telepon
                    </button>
                  </div>

                  {done ? (
                    <div className="rounded-[12px] bg-daun-muda p-2.5 text-xs font-bold text-daun flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Diterima pukul {stop.diserahkanAt}
                      {stop.buktiUrl ? ' · Dengan foto bukti' : ' · Kode serah cocok'}
                    </div>
                  ) : (
                    <button
                      disabled={activeRoute.status === 'SIAP_JEMPUT'}
                      onClick={() => openHandoverModal(stop)}
                      className="btn-wortel w-full min-h-[44px] text-sm"
                    >
                      <KeyRound className="w-4 h-4" />
                      {activeRoute.status === 'SIAP_JEMPUT'
                        ? 'Jemput Kantong di Lapak Dulu'
                        : 'Konfirmasi Serah (Kode / Foto)'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card-pasar p-8 text-center">
          <p className="font-bold">Belum ada rute ditugaskan. Jalankan Cut-off Batching di Dasbor Pedagang!</p>
        </div>
      )}

      {/* SCREEN 17: Handover Verification Modal (F-K4 & AC-06) */}
      {activeHandoverStop && activeHandoverOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setActiveHandoverStop(null)}
            className="fixed inset-0 bg-tanah/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-[24px] p-6 shadow-2xl space-y-4">
            <div>
              <span className="text-xs font-extrabold text-wortel uppercase">
                Konfirmasi Serah Stop #{activeHandoverStop.urutan}
              </span>
              <h3 className="text-xl font-extrabold text-tanah mt-0.5">
                {activeHandoverOrder.kode} · {activeHandoverOrder.pembeliNama}
              </h3>
              {activeHandoverOrder.metodeBayar === 'tunai' && (
                <div className="mt-2 rounded-[14px] bg-kunyit-muda border border-kunyit p-3 text-sm font-bold text-tanah">
                  💵 Tagih uang tunai COD sebesar{' '}
                  <span className="price-num text-base">{formatRupiah(activeHandoverOrder.total)}</span>{' '}
                  (otomatis masuk rekap setoran).
                </div>
              )}
            </div>

            {!forcePhoto ? (
              <div className="space-y-3">
                <label className="block text-sm font-bold text-tanah">
                  Masukkan Kode Serah 4 Digit dari Pembeli
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={kodeInput}
                  onChange={(e) => setKodeInput(e.target.value)}
                  placeholder="Contoh: 4817"
                  className="w-full min-h-[52px] px-4 rounded-[16px] bg-krem border-2 border-daun/30 text-center price-num text-2xl font-bold tracking-[0.3em]"
                />
                <p className="text-xs text-tanah-muda text-center">
                  (Petunjuk demo: kode benar adalah{' '}
                  <strong className="text-daun">{activeHandoverOrder.kodeSerah}</strong> · coba
                  input kode salah 3× untuk menguji aturan <strong>AC-06</strong>!)
                </p>

                {handoverError && (
                  <div className="rounded-[14px] bg-cabai-muda p-3 text-xs font-bold text-cabai flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    {handoverError}
                  </div>
                )}

                <div className="flex gap-2">
                  <button onClick={submitCodeHandover} className="btn-primary flex-1 text-sm">
                    Verifikasi Kode
                  </button>
                  <button
                    onClick={() => setForcePhoto(true)}
                    className="btn-soft px-4 text-sm"
                  >
                    <Camera className="w-4 h-4" />
                    Foto
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-[16px] bg-cabai-muda border border-cabai/30 p-3.5 text-sm text-tanah">
                  <p className="font-extrabold text-cabai flex items-center gap-1.5">
                    <Camera className="w-4 h-4" />
                    Wajib Foto Bukti Serah (AC-06)
                  </p>
                  <p className="text-xs mt-1">
                    Ambil foto kantong belanjaan di lokasi penerima / titik serah sebagai bukti sah.
                  </p>
                </div>

                <button
                  onClick={submitSimulatedPhotoHandover}
                  className="btn-primary w-full text-sm"
                >
                  <Camera className="w-5 h-5" />
                  Ambil Foto Bukti & Selesaikan Stop #{activeHandoverStop.urutan}
                </button>
              </div>
            )}

            <button
              onClick={() => setActiveHandoverStop(null)}
              className="w-full text-center text-sm font-bold text-tanah-muda hover:text-tanah py-1"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
