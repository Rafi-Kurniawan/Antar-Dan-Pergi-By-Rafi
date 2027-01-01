import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, StickyNote, Trash2 } from 'lucide-react';
import { formatRupiah } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import { EmptyBasketCarrot, ProductPhoto } from '../ui/ProduceIllustration';

export const CartView: React.FC = () => {
  const cart = useAppStore((s) => s.cart);
  const produk = useAppStore((s) => s.produk);
  const config = useAppStore((s) => s.config);
  const updateCartItem = useAppStore((s) => s.updateCartItem);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);

  const enrichedItems = useMemo(() => {
    const map = new Map(produk.map((p) => [p.id, p]));
    return cart
      .map((c) => {
        const p = map.get(c.produkId);
        return p ? { cart: c, produk: p } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, produk]);

  const subtotal = enrichedItems.reduce((sum, i) => sum + i.produk.harga * i.cart.qty, 0);

  if (enrichedItems.length === 0) {
    return (
      <div className="card-pasar p-8 text-center max-w-lg mx-auto my-6">
        <div className="flex justify-center">
          <EmptyBasketCarrot className="w-40 h-40" />
        </div>
        <h2 className="mt-3 text-xl font-extrabold text-tanah">
          Keranjang belanja masih kosong
        </h2>
        <p className="mt-1.5 text-base text-tanah-muda">
          Yuk pilih sayur petik subuh dan bumbu dapur segar dari Lapak Ambil dan Antar (LAA)!
        </p>
        <button
          onClick={() => setBuyerScreen('lapak')}
          className="btn-primary mt-5"
        >
          Lihat Katalog Lapak
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-12">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setBuyerScreen('lapak')}
          className="inline-flex items-center gap-2 font-bold text-tanah hover:text-daun min-h-[48px]"
        >
          <ArrowLeft className="w-5 h-5" />
          Tambah belanjaan lain
        </button>
        <span className="text-sm font-bold text-daun bg-daun-muda px-3 py-1 rounded-full">
          {enrichedItems.length} jenis produk
        </span>
      </div>

      <div className="space-y-3">
        {enrichedItems.map(({ cart: c, produk: p }) => (
          <div key={p.id} className="card-pasar p-4 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-[14px] overflow-hidden bg-krem shrink-0 border border-daun/15">
                <ProductPhoto
                  iconKey={p.iconKey}
                  fotoUrl={p.fotoUrl}
                  alt={p.nama}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-base text-tanah truncate">{p.nama}</h3>
                <p className="text-sm text-tanah-muda">
                  {formatRupiah(p.harga)} / {p.satuan}
                </p>
                <p className="price-num font-bold text-daun mt-0.5">
                  {formatRupiah(p.harga * c.qty)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => updateCartItem(p.id, c.qty - 1)}
                  className="w-11 h-11 rounded-full bg-krem text-tanah flex items-center justify-center hover:bg-krem-gelap"
                  aria-label={`Kurangi ${p.nama}`}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center font-extrabold">{c.qty}</span>
                <button
                  onClick={() => updateCartItem(p.id, c.qty + 1)}
                  disabled={c.qty >= p.stokHarian}
                  className="w-11 h-11 rounded-full bg-daun text-white flex items-center justify-center disabled:opacity-40"
                  aria-label={`Tambah ${p.nama}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => removeFromCart(p.id)}
                  className="w-11 h-11 rounded-full text-cabai hover:bg-cabai-muda flex items-center justify-center ml-1"
                  aria-label={`Hapus ${p.nama}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative">
              <StickyNote className="w-4 h-4 text-tanah-muda absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={c.catatan}
                onChange={(e) => updateCartItem(p.id, c.qty, e.target.value)}
                placeholder="Catatan item (mis. cabai yang merah saja)..."
                className="w-full min-h-[44px] pl-10 pr-3 rounded-[14px] bg-krem text-sm border border-daun/15 focus:outline-none focus:ring-2 focus:ring-daun"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Cost summary */}
      <div className="card-pasar p-5 space-y-2.5">
        <div className="flex justify-between text-base">
          <span className="text-tanah-muda">Subtotal belanja</span>
          <span className="price-num font-bold">{formatRupiah(subtotal)}</span>
        </div>
        <div className="flex justify-between text-base">
          <span className="text-tanah-muda">Biaya layanan platform</span>
          <span className="price-num font-bold">{formatRupiah(config.biayaLayanan)}</span>
        </div>
        <div className="border-t border-krem-gelap pt-2.5 flex justify-between items-center">
          <span className="font-extrabold">Perkiraan sementara</span>
          <span className="price-num text-xl font-bold text-daun">
            {formatRupiah(subtotal + config.biayaLayanan)}
          </span>
        </div>
        <p className="text-xs text-tanah-muda">
          Ongkir dihitung di langkah berikutnya (Gratis untuk Mode Ambil, atau patungan murah mulai Rp2.000 untuk Mode Antar Gabungan).
        </p>

        <button
          onClick={() => setBuyerScreen('slot')}
          className="btn-primary w-full mt-3 text-base"
        >
          Pilih Mode Ambil / Antar & Slot
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
