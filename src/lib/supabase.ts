import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Lapak,
  Pesanan,
  PlatformConfig,
  ProduceIconKey,
  ProductCategory,
  Produk,
  Role,
  Rute,
  Slot,
  TitikSerah,
  WaNotification,
  Zona,
} from '../types/domain';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!)
  : null;

export interface RemoteHydrationData {
  lapak?: Lapak;
  config?: PlatformConfig;
  produk: Produk[];
  zones: Zona[];
  titikSerah: TitikSerah[];
  slots: Slot[];
  orders: Pesanan[];
  routes: Rute[];
  waLogs: WaNotification[];
}

export async function fetchAllFromSupabase(): Promise<RemoteHydrationData | null> {
  if (!supabase) return null;

  const [
    lapakRes,
    configRes,
    produkRes,
    zonaRes,
    titikRes,
    slotRes,
    ruteRes,
    pesananRes,
    waRes,
  ] = await Promise.all([
    supabase.from('lapak').select('*').limit(1),
    supabase.from('platform_config').select('*').eq('id', 'default').limit(1),
    supabase.from('produk').select('*').order('created_at', { ascending: true }),
    supabase.from('zona').select('*').order('created_at', { ascending: true }),
    supabase.from('titik_serah').select('*').order('created_at', { ascending: true }),
    supabase.from('slot').select('*').order('jam_mulai', { ascending: true }),
    supabase.from('rute').select('*').order('created_at', { ascending: false }),
    supabase.from('pesanan').select('*').order('created_at', { ascending: false }),
    supabase
      .from('wa_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40),
  ]);

  if (lapakRes.error || produkRes.error || zonaRes.error) {
    console.error('[Supabase] Failed to fetch initial data:', {
      lapak: lapakRes.error,
      produk: produkRes.error,
      zona: zonaRes.error,
    });
    return null;
  }

  const lapakRow = lapakRes.data?.[0];
  const lapak: Lapak | undefined = lapakRow
    ? {
        id: lapakRow.id,
        nama: lapakRow.nama,
        pemilik: lapakRow.pemilik,
        slug: lapakRow.slug,
        alamat: lapakRow.alamat,
        lokasi: { lat: Number(lapakRow.lat), lng: Number(lapakRow.lng) },
        jamBuka: lapakRow.jam_buka,
        jamTutup: lapakRow.jam_tutup,
        deskripsi: lapakRow.deskripsi,
        noHp: lapakRow.no_hp,
      }
    : undefined;

  const cfgRow = configRes.data?.[0];
  const config: PlatformConfig | undefined = cfgRow
    ? {
        biayaLayanan: Number(cfgRow.biaya_layanan),
        komisiPersen: Number(cfgRow.komisi_persen),
        potonganOngkirPersen: Number(cfgRow.potongan_ongkir_persen),
        diskonTitikSerahPersen: Number(cfgRow.diskon_titik_serah_persen),
        kapasitasKurirPesanan: Number(cfgRow.kapasitas_kurir_pesanan),
        kapasitasKurirKg: Number(cfgRow.kapasitas_kurir_kg),
        targetBatchPenuh: Number(cfgRow.target_batch_penuh),
      }
    : undefined;

  const produk: Produk[] = (produkRes.data ?? []).map((r) => ({
    id: r.id,
    lapakId: r.lapak_id,
    nama: r.nama,
    kategori: r.kategori as ProductCategory,
    satuan: r.satuan,
    harga: Number(r.harga),
    stokHarian: Number(r.stok_harian),
    segarPagiIni: Boolean(r.segar_pagi_ini),
    aktif: Boolean(r.aktif),
    deskripsi: r.deskripsi ?? '',
    iconKey: r.icon_key as ProduceIconKey,
    fotoUrl: r.foto_url ?? `/images/produk/${r.icon_key}.jpg`,
    beratKg: Number(r.berat_kg),
  }));

  const zones: Zona[] = (zonaRes.data ?? []).map((r) => ({
    id: r.id,
    nama: r.nama,
    warna: r.warna,
    area: r.area ?? [],
    tarifDasar: Number(r.tarif_dasar),
    tarifPerKm: Number(r.tarif_per_km),
    ongkirMin: Number(r.ongkir_min),
    ojolReferensi: Number(r.ojol_referensi),
  }));

  const titikSerah: TitikSerah[] = (titikRes.data ?? []).map((r) => ({
    id: r.id,
    zonaId: r.zona_id,
    nama: r.nama,
    keterangan: r.keterangan ?? '',
    lokasi: { lat: Number(r.lat), lng: Number(r.lng) },
  }));

  const slots: Slot[] = (slotRes.data ?? []).map((r) => ({
    id: r.id,
    lapakId: r.lapak_id,
    mode: r.mode,
    label: r.label,
    jamMulai: r.jam_mulai,
    jamSelesai: r.jam_selesai,
    kuota: Number(r.kuota),
    terisi: Number(r.terisi),
    cutoffAt: r.cutoff_at ?? undefined,
    cutoffPassed: Boolean(r.cutoff_passed),
  }));

  const routes: Rute[] = (ruteRes.data ?? []).map((r) => ({
    id: r.id,
    kode: r.kode,
    lapakId: r.lapak_id,
    zonaId: r.zona_id,
    slotId: r.slot_id,
    kurirId: r.kurir_id,
    kurirNama: r.kurir_nama,
    jarakKm: Number(r.jarak_km),
    jarakSebelum2OptKm: r.jarak_sebelum_2opt_km ? Number(r.jarak_sebelum_2opt_km) : undefined,
    biayaRute: Number(r.biaya_rute),
    ongkirFinalPerPesanan: Number(r.ongkir_final_per_pesanan),
    pendapatanKurir: Number(r.pendapatan_kurir),
    potonganPlatform: Number(r.potongan_platform),
    status: r.status,
    stops: r.stops ?? [],
    currentStopIndex: Number(r.current_stop_index ?? 0),
    createdAt: r.created_at,
  }));

  const orders: Pesanan[] = (pesananRes.data ?? []).map((r) => ({
    id: r.id,
    kode: r.kode,
    lapakId: r.lapak_id,
    pembeliNama: r.pembeli_nama,
    pembeliHp: r.pembeli_hp,
    slotId: r.slot_id,
    mode: r.mode,
    zonaId: r.zona_id ?? undefined,
    lokasi:
      r.lat !== null && r.lng !== null
        ? { lat: Number(r.lat), lng: Number(r.lng) }
        : undefined,
    alamatCatatan: r.alamat_catatan ?? undefined,
    titikSerahId: r.titik_serah_id ?? undefined,
    items: r.items ?? [],
    subtotal: Number(r.subtotal),
    ongkir: Number(r.ongkir),
    ongkirEstimasiAwal: r.ongkir_estimasi_awal ? Number(r.ongkir_estimasi_awal) : undefined,
    diskonTitikSerah: r.diskon_titik_serah ? Number(r.diskon_titik_serah) : undefined,
    biayaLayanan: Number(r.biaya_layanan),
    total: Number(r.total),
    metodeBayar: r.metode_bayar,
    status: r.status,
    kodeSerah: r.kode_serah,
    ruteId: r.rute_id ?? undefined,
    stopUrutan: r.stop_urutan ?? undefined,
    qrisExpiresAt: r.qris_expires_at ? Number(r.qris_expires_at) : undefined,
    buktiFotoUrl: r.bukti_foto_url ?? undefined,
    salahKodeCount: Number(r.salah_kode_count ?? 0),
    statusLog: r.status_log ?? [],
    createdAt: r.created_at,
  }));

  const waLogs: WaNotification[] = (waRes.data ?? []).map((r) => ({
    id: r.id,
    tujuan: r.tujuan,
    role: r.role as Role,
    pesan: r.pesan,
    waktu: r.waktu,
    dibaca: Boolean(r.dibaca),
  }));

  return { lapak, config, produk, zones, titikSerah, slots, orders, routes, waLogs };
}

function logErr(label: string, err: unknown) {
  if (err) console.warn(`[Supabase sync:${label}]`, err);
}

export async function dbUpsertProduk(items: Produk[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((p) => ({
    id: p.id,
    lapak_id: p.lapakId,
    nama: p.nama,
    kategori: p.kategori,
    satuan: p.satuan,
    harga: p.harga,
    stok_harian: p.stokHarian,
    segar_pagi_ini: p.segarPagiIni,
    aktif: p.aktif,
    deskripsi: p.deskripsi,
    icon_key: p.iconKey,
    foto_url: p.fotoUrl ?? `/images/produk/${p.iconKey}.jpg`,
    berat_kg: p.beratKg,
  }));
  const { error } = await supabase.from('produk').upsert(rows);
  logErr('produk', error);
}

export async function dbDeleteProduk(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from('produk').delete().eq('id', id);
  logErr('deleteProduk', error);
}

export async function dbUpsertSlots(items: Slot[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((s) => ({
    id: s.id,
    lapak_id: s.lapakId,
    mode: s.mode,
    label: s.label,
    jam_mulai: s.jamMulai,
    jam_selesai: s.jamSelesai,
    kuota: s.kuota,
    terisi: s.terisi,
    cutoff_at: s.cutoffAt ?? null,
    cutoff_passed: Boolean(s.cutoffPassed),
  }));
  const { error } = await supabase.from('slot').upsert(rows);
  logErr('slot', error);
}

export async function dbUpsertRoutes(items: Rute[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((r) => ({
    id: r.id,
    kode: r.kode,
    lapak_id: r.lapakId,
    zona_id: r.zonaId,
    slot_id: r.slotId,
    kurir_id: r.kurirId,
    kurir_nama: r.kurirNama,
    jarak_km: r.jarakKm,
    jarak_sebelum_2opt_km: r.jarakSebelum2OptKm ?? null,
    biaya_rute: r.biayaRute,
    ongkir_final_per_pesanan: r.ongkirFinalPerPesanan,
    pendapatan_kurir: r.pendapatanKurir,
    potongan_platform: r.potonganPlatform,
    status: r.status,
    stops: r.stops,
    current_stop_index: r.currentStopIndex,
  }));
  const { error } = await supabase.from('rute').upsert(rows);
  logErr('rute', error);
}

export async function dbUpsertOrders(items: Pesanan[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((o) => ({
    id: o.id,
    kode: o.kode,
    lapak_id: o.lapakId,
    pembeli_nama: o.pembeliNama,
    pembeli_hp: o.pembeliHp,
    slot_id: o.slotId,
    mode: o.mode,
    zona_id: o.zonaId ?? null,
    lat: o.lokasi?.lat ?? null,
    lng: o.lokasi?.lng ?? null,
    alamat_catatan: o.alamatCatatan ?? null,
    titik_serah_id: o.titikSerahId ?? null,
    items: o.items,
    subtotal: o.subtotal,
    ongkir: o.ongkir,
    ongkir_estimasi_awal: o.ongkirEstimasiAwal ?? null,
    diskon_titik_serah: o.diskonTitikSerah ?? null,
    biaya_layanan: o.biayaLayanan,
    total: o.total,
    metode_bayar: o.metodeBayar,
    status: o.status,
    kode_serah: o.kodeSerah,
    rute_id: o.ruteId ?? null,
    stop_urutan: o.stopUrutan ?? null,
    qris_expires_at: o.qrisExpiresAt ?? null,
    bukti_foto_url: o.buktiFotoUrl ?? null,
    salah_kode_count: o.salahKodeCount ?? 0,
    status_log: o.statusLog,
  }));
  const { error } = await supabase.from('pesanan').upsert(rows);
  logErr('pesanan', error);
}

export async function dbUpsertZones(items: Zona[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((z) => ({
    id: z.id,
    nama: z.nama,
    warna: z.warna,
    area: z.area,
    tarif_dasar: z.tarifDasar,
    tarif_per_km: z.tarifPerKm,
    ongkir_min: z.ongkirMin,
    ojol_referensi: z.ojolReferensi,
  }));
  const { error } = await supabase.from('zona').upsert(rows);
  logErr('zona', error);
}

export async function dbDeleteZona(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from('zona').delete().eq('id', id);
  logErr('deleteZona', error);
}

export async function dbUpsertTitikSerah(items: TitikSerah[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.map((t) => ({
    id: t.id,
    zona_id: t.zonaId,
    nama: t.nama,
    keterangan: t.keterangan,
    lat: t.lokasi.lat,
    lng: t.lokasi.lng,
  }));
  const { error } = await supabase.from('titik_serah').upsert(rows);
  logErr('titikSerah', error);
}

export async function dbDeleteTitikSerah(id: string) {
  if (!supabase) return;
  const { error } = await supabase.from('titik_serah').delete().eq('id', id);
  logErr('deleteTitikSerah', error);
}

export async function dbUpsertConfig(cfg: PlatformConfig) {
  if (!supabase) return;
  const { error } = await supabase.from('platform_config').upsert({
    id: 'default',
    biaya_layanan: cfg.biayaLayanan,
    komisi_persen: cfg.komisiPersen,
    potongan_ongkir_persen: cfg.potonganOngkirPersen,
    diskon_titik_serah_persen: cfg.diskonTitikSerahPersen,
    kapasitas_kurir_pesanan: cfg.kapasitasKurirPesanan,
    kapasitas_kurir_kg: cfg.kapasitasKurirKg,
    target_batch_penuh: cfg.targetBatchPenuh,
  });
  logErr('config', error);
}

export async function dbUpsertWa(items: WaNotification[]) {
  if (!supabase || items.length === 0) return;
  const rows = items.slice(0, 6).map((w) => ({
    id: w.id,
    tujuan: w.tujuan,
    role: w.role,
    pesan: w.pesan,
    waktu: w.waktu,
    dibaca: w.dibaca,
  }));
  const { error } = await supabase.from('wa_notifications').upsert(rows);
  logErr('wa', error);
}
