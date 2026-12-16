export type Role = 'pembeli' | 'pedagang' | 'kurir' | 'admin';

export type OrderMode = 'ambil' | 'antar';

export type PaymentMethod = 'qris' | 'tunai';

export type OrderStatus =
  | 'MENUNGGU_BAYAR'
  | 'DIBAYAR'
  | 'TUNAI'
  | 'DIKEMAS'
  | 'SIAP_AMBIL'
  | 'MASUK_RUTE'
  | 'DIJEMPUT_KURIR'
  | 'DALAM_PERJALANAN'
  | 'SELESAI'
  | 'DIBATALKAN';

export type ProductCategory = 'sayur' | 'bumbu' | 'buah' | 'lauk';

export type ProduceIconKey =
  | 'kangkung'
  | 'bayam'
  | 'sawi'
  | 'wortel'
  | 'tomat'
  | 'cabai'
  | 'bawang_merah'
  | 'bawang_putih'
  | 'kunyit'
  | 'jahe'
  | 'pisang'
  | 'pepaya'
  | 'jeruk'
  | 'tempe'
  | 'tahu'
  | 'telur';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Lapak {
  id: string;
  nama: string;
  pemilik: string;
  slug: string;
  alamat: string;
  lokasi: LatLng;
  jamBuka: string;
  jamTutup: string;
  deskripsi: string;
  noHp: string;
}

export interface Produk {
  id: string;
  lapakId: string;
  nama: string;
  kategori: ProductCategory;
  satuan: string;
  harga: number;
  stokHarian: number;
  segarPagiIni: boolean;
  aktif: boolean;
  deskripsi: string;
  iconKey: ProduceIconKey;
  fotoUrl?: string;
  beratKg: number;
}

export interface Zona {
  id: string;
  nama: string;
  warna: string;
  area: LatLng[]; // polygon vertices
  tarifDasar: number;
  tarifPerKm: number;
  ongkirMin: number;
  ojolReferensi: number;
}

export interface TitikSerah {
  id: string;
  zonaId: string;
  nama: string;
  keterangan: string;
  lokasi: LatLng;
}

export interface Slot {
  id: string;
  lapakId: string;
  mode: OrderMode;
  label: string;
  jamMulai: string; // "06:30"
  jamSelesai: string; // "07:30"
  kuota: number;
  terisi: number;
  cutoffAt?: string; // "05:00" for delivery slots
  cutoffPassed?: boolean;
}

export interface CartItem {
  produkId: string;
  qty: number;
  catatan: string;
}

export interface PesananItem {
  produkId: string;
  nama: string;
  satuan: string;
  qty: number;
  harga: number;
  catatan: string;
  beratKg: number;
}

export interface StatusLogEntry {
  status: OrderStatus;
  waktu: string;
  oleh: string;
  keterangan?: string;
}

export interface Pesanan {
  id: string;
  kode: string; // e.g., AP-B12
  lapakId: string;
  pembeliNama: string;
  pembeliHp: string;
  slotId: string;
  mode: OrderMode;
  zonaId?: string;
  lokasi?: LatLng;
  alamatCatatan?: string;
  titikSerahId?: string;
  items: PesananItem[];
  subtotal: number;
  ongkir: number;
  ongkirEstimasiAwal?: number;
  diskonTitikSerah?: number;
  biayaLayanan: number;
  total: number;
  metodeBayar: PaymentMethod;
  status: OrderStatus;
  kodeSerah: string; // 4-digit handover code
  ruteId?: string;
  stopUrutan?: number;
  createdAt: string;
  qrisExpiresAt?: number;
  buktiFotoUrl?: string;
  salahKodeCount?: number;
  statusLog: StatusLogEntry[];
}

export interface RuteStop {
  id: string;
  ruteId: string;
  pesananId: string;
  urutan: number;
  eta: string;
  lokasi: LatLng;
  labelLokasi: string;
  isTitikSerah: boolean;
  diserahkanAt?: string;
  buktiUrl?: string;
  tunaiDiterima?: number;
}

export interface Rute {
  id: string;
  kode: string; // e.g. RUTE-MLT-1
  lapakId: string;
  zonaId: string;
  slotId: string;
  kurirId: string;
  kurirNama: string;
  jarakKm: number;
  jarakSebelum2OptKm?: number;
  biayaRute: number;
  ongkirFinalPerPesanan: number;
  pendapatanKurir: number;
  potonganPlatform: number;
  status: 'SIAP_JEMPUT' | 'DIJEMPUT' | 'DALAM_PERJALANAN' | 'SELESAI';
  stops: RuteStop[];
  currentStopIndex: number; // 0-based index of active stop while delivering
  createdAt: string;
}

export interface WaNotification {
  id: string;
  tujuan: string;
  role: Role;
  pesan: string;
  waktu: string;
  dibaca: boolean;
}

export interface PlatformConfig {
  biayaLayanan: number; // Rp1.000
  komisiPersen: number; // 4%
  potonganOngkirPersen: number; // 15% (85% to courier)
  diskonTitikSerahPersen: number; // 30%
  kapasitasKurirPesanan: number; // 10 orders per route
  kapasitasKurirKg: number; // 25 kg
  targetBatchPenuh: number; // 8 orders for batch meter
}

export type TimeOfDayMode = 'auto' | 'subuh' | 'pagi' | 'sore';

export interface AccessibilityPrefs {
  reducedMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  soundEnabled: boolean;
}
