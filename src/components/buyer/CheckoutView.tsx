import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Clock,
  MessageSquareCode,
  QrCode,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { estimateBatchOngkir } from '../../lib/batching';
import { formatRupiah } from '../../lib/format';
import { detectZoneForPoint } from '../../lib/geo';
import { useAppStore } from '../../store/useAppStore';
import type { PaymentMethod } from '../../types/domain';

export const CheckoutView: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const produk = useAppStore((s) => s.produk);
  const cart = useAppStore((s) => s.cart);
  const zones = useAppStore((s) => s.zones);
  const titikSerah = useAppStore((s) => s.titikSerah);
  const slots = useAppStore((s) => s.slots);
  const orders = useAppStore((s) => s.orders);
  const config = useAppStore((s) => s.config);
  const draft = useAppStore((s) => s.draft);
  const updateDraft = useAppStore((s) => s.updateDraft);
  const placeOrder = useAppStore((s) => s.placeOrder);
  const confirmQrisPayment = useAppStore((s) => s.confirmQrisPayment);
  const expireQrisOrder = useAppStore((s) => s.expireQrisOrder);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const showToast = useAppStore((s) => s.showToast);

  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('2741');
  const [otpInput, setOtpInput] = useState('');
  const [pendingQrisOrderId, setPendingQrisOrderId] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState(15 * 60);

  const pendingOrder = useMemo(
    () => orders.find((o) => o.id === pendingQrisOrderId) ?? null,
    [orders, pendingQrisOrderId]
  );

  // Live 15-minute QRIS countdown (F-B9, F-S8, AC-03)
  useEffect(() => {
    if (!pendingOrder || pendingOrder.status !== 'MENUNGGU_BAYAR') return;
    const interval = window.setInterval(() => {
      setRemainingSec((sec) => {
        if (sec <= 1) {
          window.clearInterval(interval);
          expireQrisOrder(pendingOrder.id);
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pendingOrder, expireQrisOrder]);

  const subtotal = useMemo(() => {
    const map = new Map(produk.map((p) => [p.id, p]));
    return cart.reduce((sum, c) => sum + (map.get(c.produkId)?.harga ?? 0) * c.qty, 0);
  }, [cart, produk]);

  const selectedSlot = slots.find((s) => s.id === draft.slotId);
  const detectedZone = useMemo(() => {
    if (draft.mode !== 'antar') return null;
    if (draft.titikSerahId) {
      const ts = titikSerah.find((t) => t.id === draft.titikSerahId);
      if (ts) return zones.find((z) => z.id === ts.zonaId) ?? null;
    }
    return detectZoneForPoint(draft.lokasi, zones);
  }, [draft, titikSerah, zones]);

  const batchCount = useMemo(() => {
    if (!selectedSlot || !detectedZone) return 0;
    return orders.filter(
      (o) =>
        o.mode === 'antar' &&
        o.slotId === selectedSlot.id &&
        o.zonaId === detectedZone.id &&
        o.status !== 'DIBATALKAN'
    ).length;
  }, [orders, selectedSlot, detectedZone]);

  const ongkirDetail = useMemo(() => {
    if (draft.mode !== 'antar' || !detectedZone) {
      return { ongkir: 0, diskonTitikSerah: 0 };
    }
    const est = estimateBatchOngkir(lapak.lokasi, detectedZone, batchCount, config);
    if (draft.titikSerahId) {
      return {
        ongkir: est.ongkirTitikSerahSaatIni,
        diskonTitikSerah: Math.max(0, est.ongkirSaatIni - est.ongkirTitikSerahSaatIni),
      };
    }
    return { ongkir: est.ongkirSaatIni, diskonTitikSerah: 0 };
  }, [draft.mode, draft.titikSerahId, detectedZone, lapak.lokasi, batchCount, config]);

  const total = subtotal + ongkirDetail.ongkir + config.biayaLayanan;

  const handleSendOtp = () => {
    if (draft.pembeliHp.trim().length < 9) {
      showToast('Nomor WhatsApp belum valid', 'Masukkan minimal 9 digit nomor HP.', 'warning');
      return;
    }
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);
    setOtpSent(true);
    setOtpInput(code); // Auto-fill hint for frictionless MVP demo
    showToast(`Kode OTP WhatsApp: ${code}`, `Terkirim ke ${draft.pembeliHp} (simulasi OTP WA).`, 'info');
  };

  const handleVerifyOtp = () => {
    if (otpInput.trim() === generatedOtp) {
      updateDraft({ otpVerified: true });
      showToast('Nomor WhatsApp terverifikasi!', 'Silakan lanjutkan konfirmasi pesanan.');
    } else {
      showToast('Kode OTP salah', `Coba masukkan kode ${generatedOtp}.`, 'warning');
    }
  };

  const handleCreateOrder = () => {
    const created = placeOrder(ongkirDetail.ongkir, ongkirDetail.diskonTitikSerah);
    if (!created) return;
    if (created.metodeBayar === 'qris') {
      setPendingQrisOrderId(created.id);
      setRemainingSec(15 * 60);
    } else {
      setBuyerScreen('lacak');
    }
  };

  // QRIS Dynamic Payment Screen
  if (pendingOrder) {
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    const isCanceled = pendingOrder.status === 'DIBATALKAN';

    return (
      <div className="max-w-lg mx-auto space-y-5 pb-12">
        <div className="card-pasar p-6 text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-daun-muda px-4 py-1.5 text-sm font-extrabold text-daun">
            <QrCode className="w-4 h-4" />
            QRIS Dinamis · {pendingOrder.kode}
          </div>

          {isCanceled ? (
            <div className="rounded-[18px] bg-cabai-muda p-5 space-y-3">
              <XCircle className="w-12 h-12 text-cabai mx-auto" />
              <h2 className="text-xl font-extrabold text-cabai">
                Pesanan Dibatalkan Otomatis
              </h2>
              <p className="text-sm text-tanah">
                Batas bayar 15 menit habis. Seluruh stok produk di Lapak Ambil dan Antar (LAA) dan kuota slot sudah dikembalikan otomatis (AC-03).
              </p>
              <button
                onClick={() => {
                  setPendingQrisOrderId(null);
                  setBuyerScreen('lapak');
                }}
                className="btn-primary w-full"
              >
                Kembali ke Katalog Lapak
              </button>
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm text-tanah-muda">Total yang harus dibayar</p>
                <p className="price-num text-3xl font-bold text-tanah mt-1">
                  {formatRupiah(pendingOrder.total)}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-cabai-muda text-cabai px-4 py-1.5 text-sm font-extrabold">
                <Clock className="w-4 h-4" />
                Batas bayar: {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>

              {/* Stylized QRIS graphic */}
              <div className="mx-auto w-56 h-56 rounded-[20px] bg-white border-4 border-tanah p-4 flex flex-col items-center justify-center shadow-inner">
                <svg viewBox="0 0 120 120" className="w-40 h-40" aria-label="Kode QRIS">
                  <rect width="120" height="120" fill="#fff" />
                  {/* Corner finders */}
                  <rect x="8" y="8" width="28" height="28" rx="4" fill="#3B2F2A" />
                  <rect x="14" y="14" width="16" height="16" rx="2" fill="#fff" />
                  <rect x="18" y="18" width="8" height="8" fill="#2E9E5B" />
                  <rect x="84" y="8" width="28" height="28" rx="4" fill="#3B2F2A" />
                  <rect x="90" y="14" width="16" height="16" rx="2" fill="#fff" />
                  <rect x="94" y="18" width="8" height="8" fill="#2E9E5B" />
                  <rect x="8" y="84" width="28" height="28" rx="4" fill="#3B2F2A" />
                  <rect x="14" y="90" width="16" height="16" rx="2" fill="#fff" />
                  <rect x="18" y="94" width="8" height="8" fill="#2E9E5B" />
                  {/* Data modules */}
                  {[44, 52, 60, 68, 76].map((x) =>
                    [12, 24, 44, 56, 68, 84, 96, 104].map((y, idx) =>
                      (x + y + idx) % 3 !== 0 ? (
                        <rect key={`${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="#3B2F2A" />
                      ) : null
                    )
                  )}
                  {[12, 24, 88, 100].map((x) =>
                    [46, 58, 70].map((y, idx) =>
                      (x + y + idx) % 2 === 0 ? (
                        <rect key={`s-${x}-${y}`} x={x} y={y} width="6" height="6" rx="1" fill="#3B2F2A" />
                      ) : null
                    )
                  )}
                </svg>
                <span className="text-[11px] font-extrabold tracking-widest text-tanah-muda mt-1">
                  QRIS · LAPAK AMBIL DAN ANTAR (LAA)
                </span>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => confirmQrisPayment(pendingOrder.id)}
                  className="btn-primary w-full text-base"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Simulasikan Pembayaran Berhasil (Webhook)
                </button>
                <button
                  onClick={() => expireQrisOrder(pendingOrder.id)}
                  className="btn-pill w-full bg-cabai-muda text-cabai hover:bg-cabai/20 text-sm"
                >
                  Simulasikan Expired 15 Menit (Uji AC-03 Auto-Batal)
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-12">
      <button
        onClick={() => setBuyerScreen('slot')}
        className="inline-flex items-center gap-2 font-bold text-tanah hover:text-daun min-h-[48px]"
      >
        <ArrowLeft className="w-5 h-5" />
        Kembali ke Pilih Mode & Slot
      </button>

      {/* Guest Info + WhatsApp OTP (F-B8) */}
      <div className="card-pasar p-5 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-tanah flex items-center gap-2">
            <MessageSquareCode className="w-5 h-5 text-daun" />
            Data Pembeli (Tanpa Buat Akun)
          </h2>
          <p className="text-sm text-tanah-muda">
            Cukup nama dan nomor WhatsApp untuk menerima status pesanan & kode serah.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-sm font-bold text-tanah mb-1">Nama Anda</label>
            <input
              type="text"
              value={draft.pembeliNama}
              onChange={(e) => updateDraft({ pembeliNama: e.target.value })}
              placeholder="Mis. Bu Sari / Pak Harun"
              className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-tanah mb-1">Nomor WhatsApp</label>
            <input
              type="tel"
              value={draft.pembeliHp}
              onChange={(e) => updateDraft({ pembeliHp: e.target.value, otpVerified: false })}
              placeholder="0812xxxxxxxx"
              className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
            />
          </div>
        </div>

        {/* OTP Verification */}
        {draft.otpVerified ? (
          <div className="rounded-[16px] bg-daun-muda p-3.5 flex items-center gap-2.5 text-daun font-bold text-sm">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            Nomor WhatsApp terverifikasi via OTP
          </div>
        ) : (
          <div className="rounded-[16px] bg-krem p-3.5 border border-daun/15 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-tanah">
                Verifikasi OTP WhatsApp (Simulasi cepat)
              </span>
              <button
                onClick={handleSendOtp}
                className="btn-soft min-h-[42px] px-4 text-sm"
              >
                {otpSent ? 'Kirim Ulang OTP' : 'Kirim Kode OTP WA'}
              </button>
            </div>
            {otpSent && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="4 digit OTP"
                  className="w-36 min-h-[48px] px-4 rounded-[14px] bg-white border border-daun/30 text-center font-extrabold tracking-widest text-lg"
                />
                <button onClick={handleVerifyOtp} className="btn-primary min-h-[48px] text-sm">
                  Verifikasi OTP
                </button>
                <span className="text-xs text-tanah-muda">
                  (Demo OTP: <strong>{generatedOtp}</strong>)
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Payment Method (F-B9) */}
      <div className="card-pasar p-5 space-y-3.5">
        <h2 className="text-lg font-extrabold text-tanah">Metode Pembayaran</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {(
            [
              {
                id: 'qris',
                title: 'QRIS Dinamis',
                desc: 'Bayar lewat GoPay, OVO, Dana, ShopeePay, m-Banking (batas 15 mnt)',
                icon: <QrCode className="w-6 h-6 text-daun" />,
              },
              {
                id: 'tunai',
                title: 'Tunai / COD',
                desc: 'Bayar pas saat ambil di lapak atau langsung ke kurir saat serah',
                icon: <Banknote className="w-6 h-6 text-wortel" />,
              },
            ] as { id: PaymentMethod; title: string; desc: string; icon: React.ReactNode }[]
          ).map((m) => {
            const active = draft.metodeBayar === m.id;
            return (
              <button
                key={m.id}
                onClick={() => updateDraft({ metodeBayar: m.id })}
                className={`text-left p-4 rounded-[18px] border-2 transition-all flex items-start gap-3 ${
                  active
                    ? 'border-daun bg-daun-muda/60 shadow-daun'
                    : 'border-krem-gelap bg-white hover:border-daun/40'
                }`}
              >
                <div className="mt-0.5">{m.icon}</div>
                <div>
                  <p className="font-extrabold text-base text-tanah">{m.title}</p>
                  <p className="text-xs text-tanah-muda mt-0.5 leading-relaxed">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Order Summary & Submit */}
      <div className="card-pasar p-5 space-y-3">
        <h2 className="text-lg font-extrabold text-tanah">Ringkasan Pesanan</h2>
        <div className="text-sm space-y-1.5 text-tanah-muda">
          <div className="flex justify-between">
            <span>Mode & Slot</span>
            <strong className="text-tanah">
              {draft.mode === 'ambil' ? 'Ambil di Lapak' : 'Antar Gabungan'} ·{' '}
              {selectedSlot ? `${selectedSlot.jamMulai}–${selectedSlot.jamSelesai}` : '-'}
            </strong>
          </div>
          {draft.mode === 'antar' && detectedZone && (
            <div className="flex justify-between">
              <span>Zona Tujuan</span>
              <strong className="text-tanah">{detectedZone.nama}</strong>
            </div>
          )}
          <div className="flex justify-between">
            <span>Subtotal ({cart.reduce((s, c) => s + c.qty, 0)} item)</span>
            <span className="price-num font-bold text-tanah">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>
              Ongkir {draft.titikSerahId ? '(Diskon Titik Serah 30%)' : draft.mode === 'ambil' ? '(Gratis)' : '(Estimasi Batch)'}
            </span>
            <span className="price-num font-bold text-daun">
              {ongkirDetail.ongkir === 0 ? 'Gratis' : formatRupiah(ongkirDetail.ongkir)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Biaya layanan</span>
            <span className="price-num font-bold text-tanah">
              {formatRupiah(config.biayaLayanan)}
            </span>
          </div>
          <div className="border-t border-krem-gelap pt-2.5 flex justify-between items-center text-base">
            <span className="font-extrabold text-tanah">Total Bayar</span>
            <span className="price-num text-2xl font-bold text-daun">
              {formatRupiah(total)}
            </span>
          </div>
        </div>

        <button
          disabled={cart.length === 0 || !draft.pembeliNama.trim()}
          onClick={handleCreateOrder}
          className="btn-primary w-full text-base mt-2"
        >
          {draft.metodeBayar === 'qris'
            ? `Buat Pesanan & Tampilkan QRIS · ${formatRupiah(total)}`
            : `Konfirmasi Pesanan Tunai · ${formatRupiah(total)}`}
        </button>
        {!draft.otpVerified && (
          <p className="text-xs text-center text-tanah-muda">
            Tip: Anda dapat langsung klik tombol di atas atau uji verifikasi OTP WhatsApp terlebih dahulu.
          </p>
        )}
      </div>
    </div>
  );
};
