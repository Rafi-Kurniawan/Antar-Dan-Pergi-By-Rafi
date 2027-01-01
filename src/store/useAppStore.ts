import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  SEED_CONFIG,
  SEED_LAPAK,
  SEED_ORDERS,
  SEED_PRODUK,
  SEED_ROUTES,
  SEED_SLOTS,
  SEED_TITIK_SERAH,
  SEED_WA_LOGS,
  SEED_ZONES,
} from '../data/seed';
import { buildBatchedRoutes } from '../lib/batching';
import {
  formatRupiah,
  formatTimeShort,
  generateHandoverCode,
  generateOrderCode,
  maskPhone,
  playNotificationChime,
} from '../lib/format';
import { detectZoneForPoint } from '../lib/geo';
import {
  dbDeleteProduk,
  dbDeleteTitikSerah,
  dbDeleteZona,
  dbUpsertConfig,
  dbUpsertOrders,
  dbUpsertProduk,
  dbUpsertRoutes,
  dbUpsertSlots,
  dbUpsertTitikSerah,
  dbUpsertWa,
  dbUpsertZones,
  fetchAllFromSupabase,
} from '../lib/supabase';
import type {
  AccessibilityPrefs,
  CartItem,
  Lapak,
  LatLng,
  OrderMode,
  OrderStatus,
  PaymentMethod,
  Pesanan,
  PlatformConfig,
  Produk,
  Role,
  Rute,
  Slot,
  TimeOfDayMode,
  TitikSerah,
  WaNotification,
  Zona,
} from '../types/domain';

export type BuyerScreen =
  | 'lapak'
  | 'keranjang'
  | 'slot'
  | 'checkout'
  | 'lacak'
  | 'riwayat'
  | 'profil';

export interface CheckoutDraft {
  mode: OrderMode;
  slotId: string;
  lokasi: LatLng;
  alamatCatatan: string;
  titikSerahId?: string;
  zonaId?: string;
  pembeliNama: string;
  pembeliHp: string;
  otpVerified: boolean;
  metodeBayar: PaymentMethod;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'warning' | 'info';
}

interface AppState {
  // Navigation & UI
  activeRole: Role;
  buyerScreen: BuyerScreen;
  activeTrackOrderId: string;
  timeOfDayMode: TimeOfDayMode;
  accessibility: AccessibilityPrefs;
  toast: ToastMessage | null;
  waDrawerOpen: boolean;
  dbConnected: boolean;
  hydrateFromSupabase: () => Promise<void>;

  // Domain Data
  lapak: Lapak;
  config: PlatformConfig;
  produk: Produk[];
  zones: Zona[];
  titikSerah: TitikSerah[];
  slots: Slot[];
  orders: Pesanan[];
  routes: Rute[];
  waLogs: WaNotification[];

  // Buyer local state
  cart: CartItem[];
  draft: CheckoutDraft;
  orderSeq: number;

  // UI Actions
  setActiveRole: (role: Role) => void;
  setBuyerScreen: (screen: BuyerScreen) => void;
  setActiveTrackOrderId: (orderId: string) => void;
  setTimeOfDayMode: (mode: TimeOfDayMode) => void;
  updateAccessibility: (partial: Partial<AccessibilityPrefs>) => void;
  showToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  clearToast: () => void;
  setWaDrawerOpen: (open: boolean) => void;
  markAllWaRead: () => void;

  // Buyer Actions
  addToCart: (produkId: string, qty?: number, catatan?: string) => void;
  updateCartItem: (produkId: string, qty: number, catatan?: string) => void;
  removeFromCart: (produkId: string) => void;
  clearCart: () => void;
  updateDraft: (partial: Partial<CheckoutDraft>) => void;
  placeOrder: (ongkirCalculated: number, diskonTitikSerah?: number) => Pesanan | null;
  confirmQrisPayment: (orderId: string) => void;
  expireQrisOrder: (orderId: string) => void;
  reorderFromHistory: (orderId: string) => void;
  simulateNeighborJoinBatch: (slotId: string, zonaId: string) => void;

  // Merchant Actions
  upsertProduk: (item: Omit<Produk, 'id' | 'lapakId'> & { id?: string }) => void;
  deleteProduk: (produkId: string) => void;
  adjustStock: (produkId: string, delta: number) => void;
  updateSlot: (slotId: string, patch: Partial<Slot>) => void;
  addSlot: (slot: Omit<Slot, 'id' | 'lapakId' | 'terisi'>) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, oleh: string, keterangan?: string) => void;
  runCutoffBatching: (slotId: string) => { routesCreated: number; ordersBatched: number };
  simulateStressBatch12Orders: (slotId: string) => void;

  // Courier Actions
  confirmRoutePickup: (ruteId: string) => void;
  confirmStopHandover: (params: {
    ruteId: string;
    stopId: string;
    kodeInput?: string;
    buktiFotoUrl?: string;
  }) => { ok: boolean; error?: string; forcePhoto?: boolean };

  // Admin Actions
  upsertZona: (zona: Omit<Zona, 'id'> & { id?: string }) => void;
  deleteZona: (zonaId: string) => void;
  addTitikSerah: (ts: Omit<TitikSerah, 'id'>) => void;
  deleteTitikSerah: (id: string) => void;
  updateConfig: (patch: Partial<PlatformConfig>) => void;
  updateLapak: (patch: Partial<Lapak>) => void;

  // Demo Reset
  resetDemoData: () => void;
}

const DEFAULT_DRAFT: CheckoutDraft = {
  mode: 'antar',
  slotId: 'slot-antar-2',
  lokasi: { lat: -7.6664, lng: 109.6535 }, // Inside Zona Melati, Kebumen
  alamatCatatan: 'Jl. Melati Indah No. 7 Kutosari, Kebumen — rumah cat krem',
  zonaId: 'zona-melati',
  pembeliNama: 'Bu Sari',
  pembeliHp: '081234567789',
  otpVerified: false,
  metodeBayar: 'qris',
};

function pushWa(
  logs: WaNotification[],
  tujuan: string,
  role: Role,
  pesan: string
): WaNotification[] {
  const entry: WaNotification = {
    id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    tujuan,
    role,
    pesan,
    waktu: formatTimeShort(),
    dibaca: false,
  };
  return [entry, ...logs].slice(0, 40);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeRole: 'pembeli',
      buyerScreen: 'lapak',
      activeTrackOrderId: 'ord-demo-1',
      timeOfDayMode: 'pagi',
      accessibility: {
        reducedMotion: false,
        highContrast: false,
        largeText: false,
        soundEnabled: true,
      },
      toast: null,
      waDrawerOpen: false,
      dbConnected: false,

      hydrateFromSupabase: async () => {
        const remote = await fetchAllFromSupabase();
        if (!remote) return;
        set((s) => ({
          dbConnected: true,
          lapak: remote.lapak ?? s.lapak,
          config: remote.config ?? s.config,
          produk: remote.produk.length > 0 ? remote.produk : s.produk,
          zones: remote.zones.length > 0 ? remote.zones : s.zones,
          titikSerah: remote.titikSerah.length > 0 ? remote.titikSerah : s.titikSerah,
          slots: remote.slots.length > 0 ? remote.slots : s.slots,
          orders: remote.orders.length > 0 ? remote.orders : s.orders,
          routes: remote.routes.length > 0 ? remote.routes : s.routes,
          waLogs: remote.waLogs.length > 0 ? remote.waLogs : s.waLogs,
        }));
      },

      lapak: SEED_LAPAK,
      config: SEED_CONFIG,
      produk: SEED_PRODUK,
      zones: SEED_ZONES,
      titikSerah: SEED_TITIK_SERAH,
      slots: SEED_SLOTS,
      orders: SEED_ORDERS,
      routes: SEED_ROUTES,
      waLogs: SEED_WA_LOGS,

      cart: [
        { produkId: 'prd-kangkung', qty: 2, catatan: '' },
        { produkId: 'prd-cabai', qty: 1, catatan: 'Cabai yang merah saja' },
      ],
      draft: DEFAULT_DRAFT,
      orderSeq: 25,

      setActiveRole: (role) => set({ activeRole: role }),
      setBuyerScreen: (screen) => set({ buyerScreen: screen }),
      setActiveTrackOrderId: (orderId) =>
        set({ activeTrackOrderId: orderId, buyerScreen: 'lacak', activeRole: 'pembeli' }),
      setTimeOfDayMode: (mode) => set({ timeOfDayMode: mode }),
      updateAccessibility: (partial) =>
        set((s) => ({ accessibility: { ...s.accessibility, ...partial } })),

      showToast: (title, description, variant = 'success') =>
        set({ toast: { id: String(Date.now()), title, description, variant } }),
      clearToast: () => set({ toast: null }),
      setWaDrawerOpen: (open) =>
        set((s) => ({
          waDrawerOpen: open,
          waLogs: open ? s.waLogs.map((w) => ({ ...w, dibaca: true })) : s.waLogs,
        })),
      markAllWaRead: () =>
        set((s) => ({ waLogs: s.waLogs.map((w) => ({ ...w, dibaca: true })) })),

      addToCart: (produkId, qty = 1, catatan) => {
        const state = get();
        const product = state.produk.find((p) => p.id === produkId);
        if (!product || product.stokHarian <= 0) return;

        const existing = state.cart.find((c) => c.produkId === produkId);
        const nextQty = Math.min(product.stokHarian, (existing?.qty ?? 0) + qty);

        const nextCart = existing
          ? state.cart.map((c) =>
              c.produkId === produkId
                ? { ...c, qty: nextQty, catatan: catatan !== undefined ? catatan : c.catatan }
                : c
            )
          : [...state.cart, { produkId, qty: nextQty, catatan: catatan ?? '' }];

        set({ cart: nextCart });
      },

      updateCartItem: (produkId, qty, catatan) => {
        const state = get();
        const product = state.produk.find((p) => p.id === produkId);
        if (qty <= 0) {
          set({ cart: state.cart.filter((c) => c.produkId !== produkId) });
          return;
        }
        const capped = product ? Math.min(product.stokHarian, qty) : qty;
        set({
          cart: state.cart.map((c) =>
            c.produkId === produkId
              ? { ...c, qty: capped, catatan: catatan !== undefined ? catatan : c.catatan }
              : c
          ),
        });
      },

      removeFromCart: (produkId) =>
        set((s) => ({ cart: s.cart.filter((c) => c.produkId !== produkId) })),

      clearCart: () => set({ cart: [] }),

      updateDraft: (partial) =>
        set((s) => {
          const next = { ...s.draft, ...partial };
          if (partial.lokasi && !partial.titikSerahId) {
            const z = detectZoneForPoint(partial.lokasi, s.zones);
            next.zonaId = z?.id;
          }
          if (partial.titikSerahId) {
            const ts = s.titikSerah.find((t) => t.id === partial.titikSerahId);
            if (ts) {
              next.zonaId = ts.zonaId;
              next.lokasi = ts.lokasi;
            }
          }
          return { draft: next };
        }),

      placeOrder: (ongkirCalculated, diskonTitikSerah = 0) => {
        const state = get();
        if (state.cart.length === 0) return null;

        const slot = state.slots.find((sl) => sl.id === state.draft.slotId);
        if (!slot || slot.terisi >= slot.kuota || slot.cutoffPassed) {
          state.showToast(
            'Slot tidak tersedia',
            'Slot sudah penuh atau melewati jam cut-off. Pilih slot lain ya!',
            'warning'
          );
          return null;
        }

        const items = state.cart
          .map((c) => {
            const p = state.produk.find((pr) => pr.id === c.produkId);
            if (!p) return null;
            return {
              produkId: p.id,
              nama: p.nama,
              satuan: p.satuan,
              qty: c.qty,
              harga: p.harga,
              catatan: c.catatan,
              beratKg: p.beratKg,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        const subtotal = items.reduce((sum, i) => sum + i.harga * i.qty, 0);
        const ongkir = state.draft.mode === 'antar' ? ongkirCalculated : 0;
        const biayaLayanan = state.config.biayaLayanan;
        const total = subtotal + ongkir + biayaLayanan;

        const nextSeq = state.orderSeq + 1;
        const kode = generateOrderCode(nextSeq);
        const kodeSerah = generateHandoverCode();
        const isQris = state.draft.metodeBayar === 'qris';
        const initialStatus: OrderStatus = isQris ? 'MENUNGGU_BAYAR' : 'TUNAI';
        const timeNow = formatTimeShort();

        const newOrder: Pesanan = {
          id: `ord-${Date.now()}`,
          kode,
          lapakId: state.lapak.id,
          pembeliNama: state.draft.pembeliNama.trim() || 'Pembeli',
          pembeliHp: state.draft.pembeliHp.trim() || '081200000000',
          slotId: slot.id,
          mode: state.draft.mode,
          zonaId: state.draft.mode === 'antar' ? state.draft.zonaId : undefined,
          lokasi: state.draft.mode === 'antar' ? state.draft.lokasi : undefined,
          alamatCatatan:
            state.draft.mode === 'antar'
              ? state.draft.titikSerahId
                ? state.titikSerah.find((t) => t.id === state.draft.titikSerahId)?.nama
                : state.draft.alamatCatatan
              : undefined,
          titikSerahId: state.draft.mode === 'antar' ? state.draft.titikSerahId : undefined,
          items,
          subtotal,
          ongkir,
          ongkirEstimasiAwal: ongkir,
          diskonTitikSerah,
          biayaLayanan,
          total,
          metodeBayar: state.draft.metodeBayar,
          status: initialStatus,
          kodeSerah,
          createdAt: new Date().toISOString(),
          qrisExpiresAt: isQris ? Date.now() + 15 * 60 * 1000 : undefined,
          statusLog: [
            {
              status: initialStatus,
              waktu: timeNow,
              oleh: isQris ? 'Checkout QRIS' : 'Checkout Tunai/COD',
              keterangan: isQris
                ? 'Menunggu pembayaran QRIS (batas 15 menit)'
                : 'Pesanan Tunai/COD diterima lapak',
            },
          ],
        };

        // Deduct stock and increment slot terisi
        const nextProduk = state.produk.map((p) => {
          const ordered = items.find((i) => i.produkId === p.id);
          if (!ordered) return p;
          return { ...p, stokHarian: Math.max(0, p.stokHarian - ordered.qty) };
        });

        const nextSlots = state.slots.map((sl) =>
          sl.id === slot.id ? { ...sl, terisi: Math.min(sl.kuota, sl.terisi + 1) } : sl
        );

        let nextWa = state.waLogs;
        nextWa = pushWa(
          nextWa,
          `${newOrder.pembeliNama} (${maskPhone(newOrder.pembeliHp)})`,
          'pembeli',
          isQris
            ? `🧾 Pesanan ${kode} (${formatRupiah(total)}) menunggu pembayaran QRIS selama 15 menit.`
            : `✅ Pesanan ${kode} (Tunai ${formatRupiah(total)}) diterima Lapak Ambil dan Antar (LAA)! Kode serah Anda: ${kodeSerah}.`
        );
        nextWa = pushWa(
          nextWa,
          'Lapak Ambil dan Antar (LAA) (Pedagang)',
          'pedagang',
          `🔔 Pesanan baru ${kode} dari ${newOrder.pembeliNama} (${newOrder.mode === 'ambil' ? 'Ambil' : 'Antar'} ${slot.jamMulai}–${slot.jamSelesai}) · ${formatRupiah(total)}`
        );

        if (state.accessibility.soundEnabled) {
          playNotificationChime();
        }

        set({
          orders: [newOrder, ...state.orders],
          produk: nextProduk,
          slots: nextSlots,
          cart: [],
          orderSeq: nextSeq,
          activeTrackOrderId: newOrder.id,
          waLogs: nextWa,
        });

        void dbUpsertOrders([newOrder]);
        void dbUpsertProduk(nextProduk.filter((p) => items.some((i) => i.produkId === p.id)));
        void dbUpsertSlots(nextSlots.filter((sl) => sl.id === slot.id));
        void dbUpsertWa(nextWa);

        return newOrder;
      },

      confirmQrisPayment: (orderId) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order || order.status !== 'MENUNGGU_BAYAR') return;

        const waktu = formatTimeShort();
        const nextOrders = state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'DIBAYAR' as OrderStatus,
                qrisExpiresAt: undefined,
                statusLog: [
                  ...o.statusLog,
                  {
                    status: 'DIBAYAR' as OrderStatus,
                    waktu,
                    oleh: 'Webhook QRIS',
                    keterangan: 'Pembayaran QRIS berhasil diverifikasi',
                  },
                ],
              }
            : o
        );

        const nextWa = pushWa(
          state.waLogs,
          `${order.pembeliNama} (${maskPhone(order.pembeliHp)})`,
          'pembeli',
          `💚 Pembayaran QRIS pesanan ${order.kode} (${formatRupiah(order.total)}) LUNAS! Simpan kode serah: ${order.kodeSerah}.`
        );

        if (state.accessibility.soundEnabled) playNotificationChime();

        set({
          orders: nextOrders,
          waLogs: nextWa,
          buyerScreen: 'lacak',
          activeTrackOrderId: orderId,
        });
        const paidOrder = nextOrders.find((o) => o.id === orderId);
        if (paidOrder) void dbUpsertOrders([paidOrder]);
        void dbUpsertWa(nextWa);
        state.showToast('Pembayaran QRIS Berhasil!', `Pesanan ${order.kode} diteruskan ke Lapak Ambil dan Antar (LAA).`);
      },

      expireQrisOrder: (orderId) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order || order.status !== 'MENUNGGU_BAYAR') return;

        // AC-03: Restore stock and release slot quota!
        const nextProduk = state.produk.map((p) => {
          const ordered = order.items.find((i) => i.produkId === p.id);
          if (!ordered) return p;
          return { ...p, stokHarian: p.stokHarian + ordered.qty };
        });

        const nextSlots = state.slots.map((sl) =>
          sl.id === order.slotId ? { ...sl, terisi: Math.max(0, sl.terisi - 1) } : sl
        );

        const nextOrders = state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'DIBATALKAN' as OrderStatus,
                qrisExpiresAt: undefined,
                statusLog: [
                  ...o.statusLog,
                  {
                    status: 'DIBATALKAN' as OrderStatus,
                    waktu: formatTimeShort(),
                    oleh: 'Auto-Batal Sistem (15m)',
                    keterangan: 'QRIS tidak dibayar dalam 15 menit · Stok dikembalikan',
                  },
                ],
              }
            : o
        );

        const nextWa = pushWa(
          state.waLogs,
          `${order.pembeliNama} (${maskPhone(order.pembeliHp)})`,
          'pembeli',
          `⏰ Pesanan ${order.kode} dibatalkan otomatis karena batas bayar QRIS 15 menit habis. Stok lapak dikembalikan.`
        );

        set({
          orders: nextOrders,
          produk: nextProduk,
          slots: nextSlots,
          waLogs: nextWa,
        });
        const expiredOrder = nextOrders.find((o) => o.id === orderId);
        if (expiredOrder) void dbUpsertOrders([expiredOrder]);
        void dbUpsertProduk(nextProduk.filter((p) => order.items.some((i) => i.produkId === p.id)));
        void dbUpsertSlots(nextSlots.filter((sl) => sl.id === order.slotId));
        void dbUpsertWa(nextWa);
        state.showToast(
          'Pesanan QRIS Dibatalkan Otomatis',
          `Stok ${order.items.length} produk & kuota slot berhasil dikembalikan (AC-03).`,
          'warning'
        );
      },

      reorderFromHistory: (orderId) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;

        const nextCart: CartItem[] = [];
        for (const item of order.items) {
          const p = state.produk.find((pr) => pr.id === item.produkId && pr.aktif && pr.stokHarian > 0);
          if (p) {
            nextCart.push({
              produkId: p.id,
              qty: Math.min(p.stokHarian, item.qty),
              catatan: item.catatan,
            });
          }
        }

        set({ cart: nextCart, buyerScreen: 'keranjang' });
        state.showToast(
          'Keranjang diisi ulang!',
          `${nextCart.length} item dari pesanan ${order.kode} siap dipesan lagi.`
        );
      },

      simulateNeighborJoinBatch: (slotId, zonaId) => {
        const state = get();
        const zona = state.zones.find((z) => z.id === zonaId);
        const slot = state.slots.find((s) => s.id === slotId);
        if (!zona || !slot || slot.terisi >= slot.kuota) return;

        const names = ['Bu Rini', 'Pak Eko', 'Mbak Dewi', 'Bu Lilik', 'Pak Slamet', 'Mbak Nita'];
        const nextSeq = state.orderSeq + 1;
        const nama = names[nextSeq % names.length];

        // Random point inside zone bounding box
        const lats = zona.area.map((p) => p.lat);
        const lngs = zona.area.map((p) => p.lng);
        const lat =
          Math.min(...lats) +
          (0.2 + Math.random() * 0.6) * (Math.max(...lats) - Math.min(...lats));
        const lng =
          Math.min(...lngs) +
          (0.2 + Math.random() * 0.6) * (Math.max(...lngs) - Math.min(...lngs));

        const neighborOrder: Pesanan = {
          id: `ord-nbr-${Date.now()}`,
          kode: generateOrderCode(nextSeq),
          lapakId: state.lapak.id,
          pembeliNama: nama,
          pembeliHp: `0812${Math.floor(10000000 + Math.random() * 89999999)}`,
          slotId,
          mode: 'antar',
          zonaId,
          lokasi: { lat, lng },
          alamatCatatan: `Rumah ${nama}, ${zona.nama}`,
          items: [
            {
              produkId: 'prd-bayam',
              nama: 'Bayam Hijau Petik Pagi',
              satuan: 'ikat',
              qty: 2,
              harga: 3500,
              catatan: '',
              beratKg: 0.25,
            },
            {
              produkId: 'prd-tempe',
              nama: 'Tempe Daun Pisang',
              satuan: 'papan',
              qty: 1,
              harga: 4500,
              catatan: '',
              beratKg: 0.35,
            },
          ],
          subtotal: 11500,
          ongkir: 3000,
          biayaLayanan: state.config.biayaLayanan,
          total: 15500,
          metodeBayar: 'qris',
          status: 'DIBAYAR',
          kodeSerah: generateHandoverCode(),
          createdAt: new Date().toISOString(),
          statusLog: [{ status: 'DIBAYAR', waktu: formatTimeShort(), oleh: 'Tetangga 1 Zona' }],
        };

        const nextSlots = state.slots.map((s) =>
          s.id === slotId ? { ...s, terisi: Math.min(s.kuota, s.terisi + 1) } : s
        );
        set({
          orders: [neighborOrder, ...state.orders],
          slots: nextSlots,
          orderSeq: nextSeq,
        });
        void dbUpsertOrders([neighborOrder]);
        void dbUpsertSlots(nextSlots.filter((s) => s.id === slotId));
        state.showToast(
          `${nama} ikut batch ${zona.nama}!`,
          'Ongkir patungan makin murah karena dibagi lebih banyak pesanan.'
        );
      },

      upsertProduk: (item) => {
        const state = get();
        if (item.id) {
          const updatedList = state.produk.map((p) => (p.id === item.id ? { ...p, ...item } : p));
          set({ produk: updatedList });
          const updated = updatedList.find((p) => p.id === item.id);
          if (updated) void dbUpsertProduk([updated]);
          state.showToast('Produk diperbarui', item.nama);
        } else {
          const created: Produk = {
            ...item,
            id: `prd-${Date.now()}`,
            lapakId: state.lapak.id,
          };
          set({ produk: [created, ...state.produk] });
          void dbUpsertProduk([created]);
          state.showToast('Produk ditambahkan', created.nama);
        }
      },

      deleteProduk: (produkId) => {
        set((s) => ({ produk: s.produk.filter((p) => p.id !== produkId) }));
        void dbDeleteProduk(produkId);
      },

      adjustStock: (produkId, delta) => {
        set((s) => ({
          produk: s.produk.map((p) =>
            p.id === produkId ? { ...p, stokHarian: Math.max(0, p.stokHarian + delta) } : p
          ),
        }));
        const updated = get().produk.find((p) => p.id === produkId);
        if (updated) void dbUpsertProduk([updated]);
      },

      updateSlot: (slotId, patch) => {
        set((s) => ({
          slots: s.slots.map((sl) => (sl.id === slotId ? { ...sl, ...patch } : sl)),
        }));
        const updated = get().slots.find((sl) => sl.id === slotId);
        if (updated) void dbUpsertSlots([updated]);
      },

      addSlot: (slot) => {
        const created: Slot = {
          ...slot,
          id: `slot-${Date.now()}`,
          lapakId: get().lapak.id,
          terisi: 0,
        };
        set((s) => ({ slots: [...s.slots, created] }));
        void dbUpsertSlots([created]);
      },

      updateOrderStatus: (orderId, status, oleh, keterangan) => {
        const state = get();
        const target = state.orders.find((o) => o.id === orderId);
        if (!target) return;

        const waktu = formatTimeShort();
        const nextOrders = state.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status,
                statusLog: [...o.statusLog, { status, waktu, oleh, keterangan }],
              }
            : o
        );

        const waMsgMap: Partial<Record<OrderStatus, string>> = {
          DIKEMAS: `🥬 Pesanan ${target.kode} sedang dipilih & dikemas segar oleh Lapak Ambil dan Antar (LAA).`,
          SIAP_AMBIL: `🛍️ Pesanan ${target.kode} SUDAH SIAP AMBIL di Lapak Ambil dan Antar (LAA)! Tunjukkan kode: ${target.kodeSerah}.`,
          SELESAI: `🎉 Pesanan ${target.kode} selesai diterima! Selamat masak hari ini bersama Lapak Ambil dan Antar (LAA).`,
          DIBATALKAN: `⚠️ Pesanan ${target.kode} dibatalkan (${keterangan ?? 'oleh lapak'}).`,
        };

        let nextWa = state.waLogs;
        const msg = waMsgMap[status];
        if (msg) {
          nextWa = pushWa(
            nextWa,
            `${target.pembeliNama} (${maskPhone(target.pembeliHp)})`,
            'pembeli',
            msg
          );
        }

        set({ orders: nextOrders, waLogs: nextWa });
        const updOrder = nextOrders.find((o) => o.id === orderId);
        if (updOrder) void dbUpsertOrders([updOrder]);
        void dbUpsertWa(nextWa);
        state.showToast(`Status ${target.kode} → ${status.replace('_', ' ')}`, 'Notifikasi WhatsApp terkirim < 3 detik.');
      },

      runCutoffBatching: (slotId) => {
        const state = get();
        const slot = state.slots.find((s) => s.id === slotId);
        if (!slot || slot.mode !== 'antar') return { routesCreated: 0, ordersBatched: 0 };

        const eligibleOrders = state.orders.filter(
          (o) =>
            o.slotId === slotId &&
            o.mode === 'antar' &&
            !o.ruteId &&
            (o.status === 'DIBAYAR' || o.status === 'TUNAI' || o.status === 'DIKEMAS')
        );

        if (eligibleOrders.length === 0) {
          state.showToast(
            'Tidak ada pesanan antar baru di slot ini',
            'Tambahkan pesanan antar terlebih dahulu atau gunakan tombol simulasi 12 pesanan.',
            'info'
          );
          return { routesCreated: 0, ordersBatched: 0 };
        }

        const { newRoutes, updatedOrderMap } = buildBatchedRoutes({
          lapakId: state.lapak.id,
          lapakLokasi: state.lapak.lokasi,
          slotId,
          slotJamMulai: slot.jamMulai,
          orders: eligibleOrders,
          zones: state.zones,
          titikSerahList: state.titikSerah,
          config: state.config,
          existingRouteCount: state.routes.length,
        });

        const waktu = formatTimeShort();
        const nextOrders = state.orders.map((o) => {
          const upd = updatedOrderMap.get(o.id);
          if (!upd) return o;
          const totalBaru = o.subtotal + upd.ongkirFinal + o.biayaLayanan;
          const rute = newRoutes.find((r) => r.id === upd.ruteId);
          return {
            ...o,
            ruteId: upd.ruteId,
            stopUrutan: upd.stopUrutan,
            ongkir: upd.ongkirFinal,
            total: totalBaru,
            status: 'MASUK_RUTE' as OrderStatus,
            statusLog: [
              ...o.statusLog,
              {
                status: 'MASUK_RUTE' as OrderStatus,
                waktu,
                oleh: 'Mesin Batching & 2-Opt',
                keterangan: `${rute?.kode ?? ''} · Stop #${upd.stopUrutan} · Ongkir final ${formatRupiah(upd.ongkirFinal)}`,
              },
            ],
          };
        });

        let nextWa = state.waLogs;
        for (const rute of newRoutes) {
          const zona = state.zones.find((z) => z.id === rute.zonaId);
          nextWa = pushWa(
            nextWa,
            `${rute.kurirNama} (Kurir)`,
            'kurir',
            `🗺️ Rute baru ${rute.kode} (${zona?.nama ?? ''}): ${rute.stops.length} stop, ${rute.jarakKm} km (hemat 2-opt dari ${rute.jarakSebelum2OptKm} km). Estimasi pendapatan ${formatRupiah(rute.pendapatanKurir)}.`
          );
        }
        nextWa = pushWa(
          nextWa,
          'Lapak Ambil dan Antar (LAA) (Pedagang)',
          'pedagang',
          `📦 Cut-off ${slot.label} selesai! ${newRoutes.length} rute terbentuk untuk ${updatedOrderMap.size} pesanan. Daftar kemas per rute sudah siap dicetak.`
        );

        const nextSlots = state.slots.map((sl) =>
          sl.id === slotId ? { ...sl, cutoffPassed: true } : sl
        );

        if (state.accessibility.soundEnabled) playNotificationChime();

        set({
          routes: [...newRoutes, ...state.routes],
          orders: nextOrders,
          slots: nextSlots,
          waLogs: nextWa,
        });

        void dbUpsertRoutes(newRoutes).then(() =>
          dbUpsertOrders(nextOrders.filter((o) => updatedOrderMap.has(o.id)))
        );
        void dbUpsertSlots(nextSlots.filter((sl) => sl.id === slotId));
        void dbUpsertWa(nextWa);

        state.showToast(
          `Batching Selesai: ${newRoutes.length} Rute Terbentuk!`,
          `${updatedOrderMap.size} pesanan dikelompokkan per zona & diurutkan dengan Nearest-Neighbor + 2-Opt.`
        );

        return { routesCreated: newRoutes.length, ordersBatched: updatedOrderMap.size };
      },

      simulateStressBatch12Orders: (slotId) => {
        const state = get();
        const zona = state.zones[0]; // Zona Melati
        if (!zona) return;

        const lats = zona.area.map((p) => p.lat);
        const lngs = zona.area.map((p) => p.lng);
        const minLat = Math.min(...lats);
        const maxLat = Math.max(...lats);
        const minLng = Math.min(...lngs);
        const maxLng = Math.max(...lngs);

        const sampleNames = [
          'Bu Endang', 'Pak Agus', 'Mbak Fitri', 'Bu Lastri',
          'Pak Sugeng', 'Bu Sri', 'Mbak Ani', 'Pak Budi',
          'Bu Tutik', 'Mbak Lia', 'Pak Eko', 'Bu Murni',
        ];

        const generated: Pesanan[] = [];
        let seq = state.orderSeq;

        for (let i = 0; i < 12; i++) {
          seq++;
          const lat = minLat + (0.12 + ((i * 37) % 76) / 100) * (maxLat - minLat);
          const lng = minLng + (0.12 + ((i * 53) % 76) / 100) * (maxLng - minLng);
          const nama = sampleNames[i % sampleNames.length];
          const isTitik = i % 4 === 0;
          const ts = isTitik ? state.titikSerah.find((t) => t.zonaId === zona.id) : undefined;
          const metode: PaymentMethod = i % 3 === 0 ? 'tunai' : 'qris';

          generated.push({
            id: `ord-sim12-${Date.now()}-${i}`,
            kode: generateOrderCode(seq),
            lapakId: state.lapak.id,
            pembeliNama: nama,
            pembeliHp: `0813${String(40000000 + i * 123456)}`,
            slotId,
            mode: 'antar',
            zonaId: zona.id,
            titikSerahId: ts?.id,
            lokasi: ts ? ts.lokasi : { lat, lng },
            alamatCatatan: ts ? ts.nama : `Gang Melati ${i + 1}, rumah ${nama}`,
            items: [
              {
                produkId: 'prd-kangkung',
                nama: 'Kangkung Akar Segar',
                satuan: 'ikat',
                qty: 2,
                harga: 3000,
                catatan: '',
                beratKg: 0.25,
              },
              {
                produkId: 'prd-wortel',
                nama: 'Wortel Brastagi Manis',
                satuan: '500 gr',
                qty: 1,
                harga: 7500,
                catatan: '',
                beratKg: 0.5,
              },
            ],
            subtotal: 13500,
            ongkir: 2500,
            biayaLayanan: state.config.biayaLayanan,
            total: 17000,
            metodeBayar: metode,
            status: metode === 'qris' ? 'DIBAYAR' : 'TUNAI',
            kodeSerah: generateHandoverCode(),
            createdAt: new Date().toISOString(),
            statusLog: [
              {
                status: metode === 'qris' ? 'DIBAYAR' : 'TUNAI',
                waktu: formatTimeShort(),
                oleh: 'Simulasi Uji AC-04',
              },
            ],
          });
        }

        // Open slot capacity & un-cutoff so batching runs cleanly
        set({
          orders: [...generated, ...state.orders],
          orderSeq: seq,
          slots: state.slots.map((sl) =>
            sl.id === slotId
              ? { ...sl, kuota: Math.max(sl.kuota, 20), terisi: Math.min(20, sl.terisi + 12), cutoffPassed: false }
              : sl
          ),
        });

        // Immediately execute batching to prove AC-04 (12 orders > capacity 10 => 2 routes!)
        get().runCutoffBatching(slotId);
      },

      confirmRoutePickup: (ruteId) => {
        const state = get();
        const rute = state.routes.find((r) => r.id === ruteId);
        if (!rute) return;

        const waktu = formatTimeShort();
        const stopOrderIds = new Set(rute.stops.map((st) => st.pesananId));

        const nextRoutes = state.routes.map((r) =>
          r.id === ruteId ? { ...r, status: 'DALAM_PERJALANAN' as const } : r
        );

        const nextOrders = state.orders.map((o) => {
          if (!stopOrderIds.has(o.id)) return o;
          return {
            ...o,
            status: 'DALAM_PERJALANAN' as OrderStatus,
            statusLog: [
              ...o.statusLog,
              { status: 'DIJEMPUT_KURIR' as OrderStatus, waktu, oleh: rute.kurirNama },
              {
                status: 'DALAM_PERJALANAN' as OrderStatus,
                waktu,
                oleh: rute.kurirNama,
                keterangan: `Kurir berangkat membawa ${rute.stops.length} kantong`,
              },
            ],
          };
        });

        let nextWa = state.waLogs;
        for (const st of rute.stops) {
          const ord = state.orders.find((o) => o.id === st.pesananId);
          if (ord) {
            nextWa = pushWa(
              nextWa,
              `${ord.pembeliNama} (${maskPhone(ord.pembeliHp)})`,
              'pembeli',
              `🛵 Pesanan ${ord.kode} sudah dijemput Kurir ${rute.kurirNama} (Stop #${st.urutan}, ETA ${st.eta}). Kode serah: ${ord.kodeSerah}.`
            );
          }
        }

        set({ routes: nextRoutes, orders: nextOrders, waLogs: nextWa });
        const updRute = nextRoutes.find((r) => r.id === ruteId);
        if (updRute) void dbUpsertRoutes([updRute]);
        void dbUpsertOrders(nextOrders.filter((o) => stopOrderIds.has(o.id)));
        void dbUpsertWa(nextWa);
        state.showToast(
          `${rute.kode} Dalam Perjalanan!`,
          `Semua ${rute.stops.length} kantong dikonfirmasi dijemput & WA pembeli terkirim.`
        );
      },

      confirmStopHandover: ({ ruteId, stopId, kodeInput, buktiFotoUrl }) => {
        const state = get();
        const rute = state.routes.find((r) => r.id === ruteId);
        if (!rute) return { ok: false, error: 'Rute tidak ditemukan' };
        const stop = rute.stops.find((s) => s.id === stopId);
        if (!stop) return { ok: false, error: 'Stop tidak ditemukan' };
        const order = state.orders.find((o) => o.id === stop.pesananId);
        if (!order) return { ok: false, error: 'Pesanan tidak ditemukan' };

        const wrongAttempts = order.salahKodeCount ?? 0;

        // AC-06: Validate 4-digit code unless photo proof provided
        if (!buktiFotoUrl) {
          if (wrongAttempts >= 3) {
            return {
              ok: false,
              error: 'Sudah 3x salah kode serah. Wajib unggah foto bukti serah!',
              forcePhoto: true,
            };
          }
          if ((kodeInput ?? '').trim() !== order.kodeSerah) {
            const nextWrong = wrongAttempts + 1;
            set({
              orders: state.orders.map((o) =>
                o.id === order.id ? { ...o, salahKodeCount: nextWrong } : o
              ),
            });
            return {
              ok: false,
              error:
                nextWrong >= 3
                  ? `Kode serah salah (${nextWrong}/3). Wajib gunakan foto bukti serah!`
                  : `Kode serah tidak cocok! Percobaan ${nextWrong} dari 3.`,
              forcePhoto: nextWrong >= 3,
            };
          }
        }

        const waktu = formatTimeShort();
        const tunaiDiterima = order.metodeBayar === 'tunai' ? order.total : 0;

        const nextStops = rute.stops.map((st) =>
          st.id === stopId
            ? {
                ...st,
                diserahkanAt: waktu,
                buktiUrl: buktiFotoUrl,
                tunaiDiterima,
              }
            : st
        );

        const nextIncompleteIdx = nextStops.findIndex((st) => !st.diserahkanAt);
        const allDone = nextIncompleteIdx === -1;

        const nextRoutes = state.routes.map((r) =>
          r.id === ruteId
            ? {
                ...r,
                stops: nextStops,
                currentStopIndex: allDone ? nextStops.length - 1 : nextIncompleteIdx,
                status: allDone ? ('SELESAI' as const) : ('DALAM_PERJALANAN' as const),
              }
            : r
        );

        const nextOrders = state.orders.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'SELESAI' as OrderStatus,
                buktiFotoUrl: buktiFotoUrl ?? o.buktiFotoUrl,
                statusLog: [
                  ...o.statusLog,
                  {
                    status: 'SELESAI' as OrderStatus,
                    waktu,
                    oleh: rute.kurirNama,
                    keterangan: buktiFotoUrl
                      ? 'Diterima dengan foto bukti serah'
                      : `Kode serah ${order.kodeSerah} cocok${tunaiDiterima > 0 ? ` · Tunai ${formatRupiah(tunaiDiterima)}` : ''}`,
                  },
                ],
              }
            : o
        );

        const nextWa = pushWa(
          state.waLogs,
          `${order.pembeliNama} (${maskPhone(order.pembeliHp)})`,
          'pembeli',
          `🌿 Pesanan ${order.kode} telah diterima! Terima kasih belanja di Lapak Ambil dan Antar (LAA). Selamat masak!`
        );

        if (state.accessibility.soundEnabled) playNotificationChime();

        set({ routes: nextRoutes, orders: nextOrders, waLogs: nextWa });
        const updRute = nextRoutes.find((r) => r.id === ruteId);
        const updOrd = nextOrders.find((o) => o.id === order.id);
        if (updRute) void dbUpsertRoutes([updRute]);
        if (updOrd) void dbUpsertOrders([updOrd]);
        void dbUpsertWa(nextWa);
        state.showToast(
          `Stop #${stop.urutan} (${order.kode}) Selesai!`,
          allDone
            ? `Semua stop di ${rute.kode} selesai! Pendapatan ${formatRupiah(rute.pendapatanKurir)} tercatat.`
            : `Lanjut ke Stop #${nextIncompleteIdx + 1}.`
        );

        return { ok: true };
      },

      upsertZona: (zona) => {
        const state = get();
        if (zona.id) {
          const next = state.zones.map((z) => (z.id === zona.id ? { ...z, ...zona } : z));
          set({ zones: next });
          const upd = next.find((z) => z.id === zona.id);
          if (upd) void dbUpsertZones([upd]);
          state.showToast('Zona diperbarui', zona.nama);
        } else {
          const created: Zona = { ...zona, id: `zona-${Date.now()}` };
          set({ zones: [...state.zones, created] });
          void dbUpsertZones([created]);
          state.showToast('Zona baru ditambahkan', zona.nama);
        }
      },

      deleteZona: (zonaId) => {
        set((s) => ({
          zones: s.zones.filter((z) => z.id !== zonaId),
          titikSerah: s.titikSerah.filter((t) => t.zonaId !== zonaId),
        }));
        void dbDeleteZona(zonaId);
      },

      addTitikSerah: (ts) => {
        const state = get();
        const created: TitikSerah = { ...ts, id: `ts-${Date.now()}` };
        set({ titikSerah: [...state.titikSerah, created] });
        void dbUpsertTitikSerah([created]);
        state.showToast('Titik serah kolektif ditambahkan', ts.nama);
      },

      deleteTitikSerah: (id) => {
        set((s) => ({ titikSerah: s.titikSerah.filter((t) => t.id !== id) }));
        void dbDeleteTitikSerah(id);
      },

      updateConfig: (patch) => {
        set((s) => ({ config: { ...s.config, ...patch } }));
        void dbUpsertConfig(get().config);
        get().showToast('Pengaturan platform disimpan');
      },

      updateLapak: (patch) => {
        set((s) => ({ lapak: { ...s.lapak, ...patch } }));
        get().showToast('Profil lapak diperbarui');
      },

      resetDemoData: () => {
        set({
          lapak: SEED_LAPAK,
          config: SEED_CONFIG,
          produk: SEED_PRODUK,
          zones: SEED_ZONES,
          titikSerah: SEED_TITIK_SERAH,
          slots: SEED_SLOTS,
          orders: SEED_ORDERS,
          routes: SEED_ROUTES,
          waLogs: SEED_WA_LOGS,
          cart: [
            { produkId: 'prd-kangkung', qty: 2, catatan: '' },
            { produkId: 'prd-cabai', qty: 1, catatan: 'Cabai yang merah saja' },
          ],
          draft: DEFAULT_DRAFT,
          activeTrackOrderId: 'ord-demo-1',
          buyerScreen: 'lapak',
          orderSeq: 25,
        });
        get().showToast('Data demo direset ke kondisi awal', 'Semua pesanan, stok, dan rute kembali segar.');
      },
    }),
    {
      name: 'laa-mvp-v3',
      partialize: (state) => ({
        lapak: state.lapak,
        config: state.config,
        produk: state.produk,
        zones: state.zones,
        titikSerah: state.titikSerah,
        slots: state.slots,
        orders: state.orders,
        routes: state.routes,
        waLogs: state.waLogs,
        cart: state.cart,
        draft: state.draft,
        orderSeq: state.orderSeq,
        accessibility: state.accessibility,
      }),
    }
  )
);
