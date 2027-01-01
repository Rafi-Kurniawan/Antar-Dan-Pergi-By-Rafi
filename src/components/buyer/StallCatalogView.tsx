import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Minus,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { formatRupiah } from '../../lib/format';
import { useAppStore } from '../../store/useAppStore';
import type { ProductCategory, Produk, TimeOfDayMode } from '../../types/domain';
import { ProductPhoto, StallHeroBanner } from '../ui/ProduceIllustration';

const CATEGORIES: { id: 'semua' | ProductCategory; label: string; emoji: string }[] = [
  { id: 'semua', label: 'Semua', emoji: '🧺' },
  { id: 'sayur', label: 'Sayur', emoji: '🥬' },
  { id: 'bumbu', label: 'Bumbu', emoji: '🌶️' },
  { id: 'buah', label: 'Buah', emoji: '🍌' },
  { id: 'lauk', label: 'Lauk', emoji: '🥚' },
];

export const StallCatalogView: React.FC = () => {
  const lapak = useAppStore((s) => s.lapak);
  const produk = useAppStore((s) => s.produk);
  const cart = useAppStore((s) => s.cart);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateCartItem = useAppStore((s) => s.updateCartItem);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const timeOfDayMode = useAppStore((s) => s.timeOfDayMode);
  const setTimeOfDayMode = useAppStore((s) => s.setTimeOfDayMode);
  const reducedMotion = useAppStore((s) => s.accessibility.reducedMotion);

  const [selectedCategory, setSelectedCategory] = useState<'semua' | ProductCategory>('semua');
  const [search, setSearch] = useState('');
  const [detailProduk, setDetailProduk] = useState<Produk | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [detailNote, setDetailNote] = useState('');
  const [cartBump, setCartBump] = useState(0);
  const [flyingBadge, setFlyingBadge] = useState<{ id: number; name: string } | null>(null);

  const cartMap = useMemo(() => new Map(cart.map((c) => [c.produkId, c])), [cart]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return produk.filter((p) => {
      if (!p.aktif) return false;
      if (selectedCategory !== 'semua' && p.kategori !== selectedCategory) return false;
      if (q && !p.nama.toLowerCase().includes(q) && !p.deskripsi.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [produk, selectedCategory, search]);

  const cartSummary = useMemo(() => {
    const productById = new Map(produk.map((p) => [p.id, p]));
    let totalItems = 0;
    let totalPrice = 0;
    for (const item of cart) {
      const p = productById.get(item.produkId);
      if (p) {
        totalItems += item.qty;
        totalPrice += p.harga * item.qty;
      }
    }
    return { totalItems, totalPrice };
  }, [cart, produk]);

  const triggerAddAnimation = (name: string) => {
    setCartBump((c) => c + 1);
    if (!reducedMotion) {
      const id = Date.now();
      setFlyingBadge({ id, name });
      window.setTimeout(() => {
        setFlyingBadge((curr) => (curr?.id === id ? null : curr));
      }, 650);
    }
  };

  const handleQuickAdd = (e: React.MouseEvent, item: Produk) => {
    e.stopPropagation();
    if (item.stokHarian <= 0) return;
    addToCart(item.id, 1);
    triggerAddAnimation(item.nama);
  };

  const openDetail = (item: Produk) => {
    const existing = cartMap.get(item.id);
    setDetailProduk(item);
    setDetailQty(existing ? existing.qty : 1);
    setDetailNote(existing ? existing.catatan : '');
  };

  const handleSaveDetail = () => {
    if (!detailProduk) return;
    const existing = cartMap.get(detailProduk.id);
    if (existing) {
      updateCartItem(detailProduk.id, detailQty, detailNote);
    } else {
      addToCart(detailProduk.id, detailQty, detailNote);
    }
    triggerAddAnimation(detailProduk.nama);
    setDetailProduk(null);
  };

  const timeModes: { id: TimeOfDayMode; label: string; icon: React.ReactNode }[] = [
    { id: 'subuh', label: 'Subuh', icon: <Sunrise className="w-3.5 h-3.5" /> },
    { id: 'pagi', label: 'Pagi', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'sore', label: 'Sore', icon: <Sunset className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5 pb-28">
      {/* Dynamic Sky Hero + Time-of-Day Preview Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold text-tanah-muda bg-white/80 px-3 py-1 rounded-full border border-daun/15">
            Tautan Lapak: <strong className="text-daun">/lapak/{lapak.slug}</strong>
          </span>
          <div className="flex items-center gap-1 bg-white/85 p-1 rounded-full border border-daun/15">
            <span className="text-[11px] font-bold text-tanah-muda px-2 hidden sm:inline">
              Suasana langit:
            </span>
            {timeModes.map((tm) => (
              <button
                key={tm.id}
                onClick={() => setTimeOfDayMode(tm.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  timeOfDayMode === tm.id
                    ? 'bg-daun text-white'
                    : 'text-tanah-muda hover:bg-daun-muda/60'
                }`}
              >
                {tm.icon}
                {tm.label}
              </button>
            ))}
          </div>
        </div>

        <StallHeroBanner
          timeMode={timeOfDayMode}
          lapakNama={lapak.nama}
          jamBuka={lapak.jamBuka}
          jamTutup={lapak.jamTutup}
          alamat={lapak.alamat}
        />
      </div>

      {/* Search + Category Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 text-tanah-muda absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari sayur, cabai, bawang, tempe..."
            className="w-full min-h-[48px] pl-12 pr-4 rounded-full bg-white border border-daun/20 shadow-sm text-base focus:outline-none focus:ring-2 focus:ring-daun"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-full font-bold text-sm transition-all ${
                  active
                    ? 'bg-daun text-white shadow-daun'
                    : 'bg-white text-tanah border border-daun/15 hover:bg-daun-muda/60'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {filteredProducts.map((item) => {
          const inCart = cartMap.get(item.id);
          const outOfStock = item.stokHarian <= 0;

          return (
            <motion.article
              key={item.id}
              whileHover={reducedMotion ? undefined : { y: -3 }}
              onClick={() => openDetail(item)}
              className={`card-pasar p-3.5 flex flex-col justify-between cursor-pointer transition-shadow hover:shadow-daun-lg ${
                outOfStock ? 'opacity-60' : ''
              }`}
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-krem/90 mb-3 group">
                  <ProductPhoto
                    iconKey={item.iconKey}
                    fotoUrl={item.fotoUrl}
                    alt={item.nama}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {item.segarPagiIni && !outOfStock && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-kunyit/95 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-extrabold text-tanah shadow-sm">
                      <Sparkles className="w-3 h-3" />
                      Segar pagi ini
                    </span>
                  )}
                  {outOfStock && (
                    <span className="absolute top-2 left-2 rounded-full bg-cabai px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      Habis
                    </span>
                  )}
                  {inCart && (
                    <span className="absolute top-2 right-2 min-w-[26px] h-[26px] px-1.5 rounded-full bg-daun text-white text-xs font-extrabold flex items-center justify-center shadow">
                      {inCart.qty}
                    </span>
                  )}
                </div>

                <h3 className="font-extrabold text-base leading-snug text-tanah line-clamp-2">
                  {item.nama}
                </h3>
                <p className="text-xs text-tanah-muda mt-1">
                  Stok tersisa:{' '}
                  <strong className={item.stokHarian <= 5 ? 'text-cabai' : 'text-daun'}>
                    {item.stokHarian} {item.satuan}
                  </strong>
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-krem-gelap flex items-end justify-between gap-2">
                <div>
                  <p className="price-num font-bold text-lg text-tanah leading-none">
                    {formatRupiah(item.harga)}
                  </p>
                  <p className="text-xs text-tanah-muda mt-0.5">/ {item.satuan}</p>
                </div>

                {inCart ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 bg-daun-muda rounded-full p-1"
                  >
                    <button
                      onClick={() => updateCartItem(item.id, inCart.qty - 1)}
                      className="w-9 h-9 rounded-full bg-white text-tanah flex items-center justify-center font-bold shadow-sm active:scale-95"
                      aria-label={`Kurangi ${item.nama}`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-extrabold text-sm">
                      {inCart.qty}
                    </span>
                    <button
                      onClick={(e) => handleQuickAdd(e, item)}
                      disabled={inCart.qty >= item.stokHarian}
                      className="w-9 h-9 rounded-full bg-daun text-white flex items-center justify-center font-bold shadow-sm active:scale-95 disabled:opacity-40"
                      aria-label={`Tambah ${item.nama}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => handleQuickAdd(e, item)}
                    disabled={outOfStock}
                    className="w-12 h-12 rounded-full bg-daun text-white flex items-center justify-center shadow-daun hover:bg-daun-gelap active:scale-95 transition-transform disabled:opacity-40"
                    aria-label={`Tambah ${item.nama} ke keranjang`}
                  >
                    <Plus className="w-6 h-6" />
                  </button>
                )}
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Fly-to-cart floating particle feedback */}
      <AnimatePresence>
        {flyingBadge && (
          <motion.div
            key={flyingBadge.id}
            initial={{ opacity: 1, y: -120, scale: 1 }}
            animate={{ opacity: 0, y: 0, scale: 0.45 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeIn' }}
            className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-40 rounded-full bg-kunyit text-tanah px-4 py-1.5 font-extrabold text-xs shadow-lg"
          >
            +1 {flyingBadge.name} masuk keranjang!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Cart Bar (PRD Wireframe 10.7) */}
      {cartSummary.totalItems > 0 && (
        <div className="no-print fixed bottom-4 left-4 right-4 z-30 flex justify-center">
          <motion.button
            key={cartBump}
            initial={reducedMotion ? false : { scale: 0.95 }}
            animate={reducedMotion ? undefined : { scale: [1, 1.03, 1], rotate: [0, -0.8, 0.8, 0] }}
            transition={{ duration: 0.32 }}
            onClick={() => setBuyerScreen('keranjang')}
            className="w-full max-w-xl rounded-full bg-daun text-white px-5 py-3.5 shadow-daun-lg flex items-center justify-between gap-3 hover:bg-daun-gelap"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <ShoppingBasket className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-white/90">
                  {cartSummary.totalItems} item di keranjang
                </p>
                <p className="price-num text-lg font-bold leading-tight">
                  {formatRupiah(cartSummary.totalPrice)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-daun px-4 py-2 font-extrabold text-sm">
              Lanjut
              <ArrowRight className="w-4 h-4" />
            </span>
          </motion.button>
        </div>
      )}

      {/* Product Detail Bottom Sheet (Screen 2) */}
      <AnimatePresence>
        {detailProduk && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailProduk(null)}
              className="fixed inset-0 bg-tanah/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={{ y: 0, opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 w-full max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setDetailProduk(null)}
                className="absolute top-4 right-4 w-11 h-11 rounded-full bg-krem flex items-center justify-center text-tanah hover:bg-krem-gelap"
                aria-label="Tutup detail produk"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-4">
                <div className="w-28 h-28 rounded-[20px] overflow-hidden bg-krem shrink-0 border border-daun/15 shadow-sm">
                  <ProductPhoto
                    iconKey={detailProduk.iconKey}
                    fotoUrl={detailProduk.fotoUrl}
                    alt={detailProduk.nama}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  {detailProduk.segarPagiIni && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-kunyit px-2.5 py-0.5 text-xs font-extrabold text-tanah mb-1">
                      Segar pagi ini
                    </span>
                  )}
                  <h2 className="text-xl font-extrabold text-tanah">{detailProduk.nama}</h2>
                  <p className="price-num text-xl font-bold text-daun mt-1">
                    {formatRupiah(detailProduk.harga)}{' '}
                    <span className="font-sans text-sm font-medium text-tanah-muda">
                      / {detailProduk.satuan}
                    </span>
                  </p>
                </div>
              </div>

              <p className="mt-4 text-base text-tanah-muda leading-relaxed">
                {detailProduk.deskripsi}
              </p>

              <div className="mt-4">
                <label className="block text-sm font-bold text-tanah mb-1.5">
                  Catatan untuk Lapak Ambil dan Antar (LAA) (opsional)
                </label>
                <input
                  type="text"
                  value={detailNote}
                  onChange={(e) => setDetailNote(e.target.value)}
                  placeholder='Contoh: "Cabai yang merah saja" atau "Pilih yang muda"'
                  className="w-full min-h-[48px] px-4 rounded-[16px] bg-krem border border-daun/20 text-base focus:outline-none focus:ring-2 focus:ring-daun"
                />
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2 bg-daun-muda rounded-full p-1.5">
                  <button
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="w-11 h-11 rounded-full bg-white text-tanah flex items-center justify-center shadow-sm"
                    aria-label="Kurangi jumlah"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="w-10 text-center font-extrabold text-lg">{detailQty}</span>
                  <button
                    onClick={() =>
                      setDetailQty((q) => Math.min(detailProduk.stokHarian, q + 1))
                    }
                    className="w-11 h-11 rounded-full bg-daun text-white flex items-center justify-center shadow-sm"
                    aria-label="Tambah jumlah"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <button
                  onClick={handleSaveDetail}
                  disabled={detailProduk.stokHarian <= 0}
                  className="btn-primary flex-1"
                >
                  Simpan · {formatRupiah(detailProduk.harga * detailQty)}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
