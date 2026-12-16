import React from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { formatRupiah } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';

export const OrderHistoryView: React.FC = () => {
  const orders = useAppStore((s) => s.orders);
  const slots = useAppStore((s) => s.slots);
  const setActiveTrackOrderId = useAppStore((s) => s.setActiveTrackOrderId);
  const reorderFromHistory = useAppStore((s) => s.reorderFromHistory);

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold text-tanah">Riwayat Pesanan</h1>
        <p className="text-sm text-tanah-muda">
          Lacak status pesanan aktif atau ketuk <strong>Pesan Ulang</strong> untuk mengisi keranjang seketika (F-B11).
        </p>
      </div>

      <div className="space-y-3">
        {orders.slice(0, 12).map((order) => {
          const slot = slots.find((s) => s.id === order.slotId);
          return (
            <div
              key={order.id}
              className="card-pasar p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-base text-tanah">{order.kode}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      order.status === 'SELESAI'
                        ? 'bg-daun-muda text-daun'
                        : order.status === 'DIBATALKAN'
                          ? 'bg-cabai-muda text-cabai'
                          : 'bg-kunyit-muda text-tanah'
                    }`}
                  >
                    {order.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs font-semibold text-tanah-muda">
                    {order.mode === 'ambil' ? '🛍️ Ambil' : '🛵 Antar'} ·{' '}
                    {slot ? `${slot.jamMulai}–${slot.jamSelesai}` : ''}
                  </span>
                </div>
                <p className="text-sm font-bold text-tanah">
                  {order.pembeliNama} ·{' '}
                  <span className="font-medium text-tanah-muda">
                    {order.items.map((i) => `${i.qty}× ${i.nama}`).join(', ')}
                  </span>
                </p>
                <p className="price-num font-bold text-daun text-base">
                  {formatRupiah(order.total)}{' '}
                  <span className="font-sans text-xs font-semibold text-tanah-muda">
                    ({order.metodeBayar.toUpperCase()} · Kode serah {order.kodeSerah})
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setActiveTrackOrderId(order.id)}
                  className="btn-soft min-h-[44px] px-4 text-sm"
                >
                  <Eye className="w-4 h-4" />
                  Lacak
                </button>
                <button
                  onClick={() => reorderFromHistory(order.id)}
                  className="btn-primary min-h-[44px] px-4 text-sm"
                >
                  <RefreshCw className="w-4 h-4" />
                  Pesan Ulang
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
