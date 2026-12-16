import type {
  LatLng,
  Pesanan,
  PlatformConfig,
  Rute,
  RuteStop,
  TitikSerah,
  Zona,
} from '../types/domain';
import { getPolygonCentroid, roadDistanceKm } from './geo';

export interface OngkirEstimate {
  biayaRuteEstimasi: number;
  jarakEstimasiKm: number;
  jumlahPesananSaatIni: number;
  targetBatchPenuh: number;
  ongkirSaatIni: number;
  ongkirMinimal: number;
  ongkirTitikSerahSaatIni: number;
  ongkirTitikSerahMinimal: number;
  hematVsOjol: number;
}

function roundUpTo100(value: number): number {
  return Math.ceil(value / 100) * 100;
}

/**
 * PRD Section 11.1 Delivery Fee Formula:
 * biaya_rute   = tarif_dasar + (tarif_per_km * jarak_rute_km)
 * ongkir_order = max(ongkir_min, biaya_rute / jumlah_pesanan_di_rute)
 * diskon titik serah kolektif = 30% dari ongkir_order
 */
export function estimateBatchOngkir(
  lapakLoc: LatLng,
  zona: Zona,
  existingOrdersInBatch: number,
  config: PlatformConfig
): OngkirEstimate {
  const centroid = getPolygonCentroid(zona.area);
  const baseTripKm = roadDistanceKm(lapakLoc, centroid) * 2;
  // Additional intra-zone stop hopping distance scales mildly with order count
  const countIfJoined = Math.max(1, existingOrdersInBatch + 1);
  const fullBatchCount = Math.max(countIfJoined, config.targetBatchPenuh);

  const jarakSaatIni = Number((baseTripKm + Math.min(countIfJoined, 8) * 0.42).toFixed(2));
  const jarakPenuh = Number((baseTripKm + Math.min(fullBatchCount, 10) * 0.4).toFixed(2));

  const biayaRuteSaatIni = zona.tarifDasar + zona.tarifPerKm * jarakSaatIni;
  const biayaRutePenuh = zona.tarifDasar + zona.tarifPerKm * jarakPenuh;

  const ongkirSaatIni = Math.max(
    zona.ongkirMin,
    roundUpTo100(biayaRuteSaatIni / countIfJoined)
  );
  const ongkirMinimal = Math.max(
    zona.ongkirMin,
    roundUpTo100(biayaRutePenuh / fullBatchCount)
  );

  const discountFactor = 1 - config.diskonTitikSerahPersen / 100;
  const ongkirTitikSerahSaatIni = roundUpTo100(ongkirSaatIni * discountFactor);
  const ongkirTitikSerahMinimal = roundUpTo100(ongkirMinimal * discountFactor);

  return {
    biayaRuteEstimasi: Math.round(biayaRuteSaatIni),
    jarakEstimasiKm: jarakSaatIni,
    jumlahPesananSaatIni: existingOrdersInBatch,
    targetBatchPenuh: config.targetBatchPenuh,
    ongkirSaatIni,
    ongkirMinimal,
    ongkirTitikSerahSaatIni,
    ongkirTitikSerahMinimal,
    hematVsOjol: Math.max(0, zona.ojolReferensi - ongkirSaatIni),
  };
}

/**
 * Simple K-Means geographic clustering to split oversized batches (PRD Section 16 step 3 & AC-04)
 */
export function splitBatchByCapacity(
  orders: Pesanan[],
  maxOrdersPerRoute: number
): Pesanan[][] {
  if (orders.length <= maxOrdersPerRoute) return [orders];

  const k = Math.ceil(orders.length / maxOrdersPerRoute);
  const getLoc = (o: Pesanan): LatLng => o.lokasi ?? { lat: -7.6716, lng: 109.6544 };

  // Sort deterministically by lng+lat and pick spaced initial centroids
  const sorted = [...orders].sort(
    (a, b) => getLoc(a).lat + getLoc(a).lng - (getLoc(b).lat + getLoc(b).lng)
  );
  let centroids: LatLng[] = Array.from({ length: k }, (_, i) => {
    const idx = Math.floor(((i + 0.5) * sorted.length) / k);
    return { ...getLoc(sorted[idx]) };
  });

  let clusters: Pesanan[][] = Array.from({ length: k }, () => []);

  for (let iter = 0; iter < 8; iter++) {
    clusters = Array.from({ length: k }, () => []);

    for (const order of orders) {
      const loc = getLoc(order);
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = roadDistanceKm(loc, centroids[c]);
        // Slight load-balancing penalty if cluster is near capacity
        const penalty = clusters[c].length >= maxOrdersPerRoute ? 50 : 0;
        if (d + penalty < bestDist) {
          bestDist = d + penalty;
          bestIdx = c;
        }
      }
      clusters[bestIdx].push(order);
    }

    // Recompute centroids
    centroids = clusters.map((cluster, idx) => {
      if (cluster.length === 0) return centroids[idx];
      const sum = cluster.reduce(
        (acc, o) => {
          const l = getLoc(o);
          return { lat: acc.lat + l.lat, lng: acc.lng + l.lng };
        },
        { lat: 0, lng: 0 }
      );
      return { lat: sum.lat / cluster.length, lng: sum.lng / cluster.length };
    });
  }

  return clusters.filter((c) => c.length > 0);
}

function computeRouteDistance(origin: LatLng, ordered: { lokasi: LatLng }[]): number {
  if (ordered.length === 0) return 0;
  let total = roadDistanceKm(origin, ordered[0].lokasi);
  for (let i = 0; i < ordered.length - 1; i++) {
    total += roadDistanceKm(ordered[i].lokasi, ordered[i + 1].lokasi);
  }
  // Return to lapak or open-end slight buffer
  total += roadDistanceKm(ordered[ordered.length - 1].lokasi, origin) * 0.5;
  return total;
}

/**
 * Nearest-Neighbor + 2-Opt route ordering (PRD Section 16 step 4 & F-S5)
 */
export function optimizeStopOrder<T extends { lokasi: LatLng }>(
  origin: LatLng,
  items: T[]
): { ordered: T[]; distanceKm: number; distanceBefore2OptKm: number } {
  if (items.length <= 1) {
    const d = computeRouteDistance(origin, items);
    return {
      ordered: [...items],
      distanceKm: Number(d.toFixed(2)),
      distanceBefore2OptKm: Number(d.toFixed(2)),
    };
  }

  // Step 1: Nearest-Neighbor from origin
  const remaining = [...items];
  const route: T[] = [];
  let current = origin;

  while (remaining.length > 0) {
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = roadDistanceKm(current, remaining[i].lokasi);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    const next = remaining.splice(nearestIdx, 1)[0];
    route.push(next);
    current = next.lokasi;
  }

  const distBefore2Opt = computeRouteDistance(origin, route);

  // Step 2: 2-Opt local search improvement
  let improved = true;
  let guard = 0;
  while (improved && guard < 40) {
    improved = false;
    guard++;
    const currentDist = computeRouteDistance(origin, route);

    for (let i = 0; i < route.length - 1; i++) {
      for (let j = i + 1; j < route.length; j++) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, j + 1).reverse(),
          ...route.slice(j + 1),
        ];
        const candidateDist = computeRouteDistance(origin, candidate);
        if (candidateDist + 0.01 < currentDist) {
          route.splice(0, route.length, ...candidate);
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }

  const finalDist = computeRouteDistance(origin, route);
  return {
    ordered: route,
    distanceKm: Number(finalDist.toFixed(2)),
    distanceBefore2OptKm: Number(distBefore2Opt.toFixed(2)),
  };
}

function addMinutesToTime(baseHHMM: string, addMin: number): string {
  const [hStr, mStr] = baseHHMM.split(':');
  const total = Number(hStr) * 60 + Number(mStr) + addMin;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const COURIERS = [
  { id: 'kurir-1', nama: 'Rian Pratama' },
  { id: 'kurir-2', nama: 'Bagas Saputra' },
  { id: 'kurir-3', nama: 'Hendra Wijaya' },
];

export function buildBatchedRoutes(params: {
  lapakId: string;
  lapakLokasi: LatLng;
  slotId: string;
  slotJamMulai: string;
  orders: Pesanan[];
  zones: Zona[];
  titikSerahList: TitikSerah[];
  config: PlatformConfig;
  existingRouteCount: number;
}): {
  newRoutes: Rute[];
  updatedOrderMap: Map<
    string,
    { ruteId: string; stopUrutan: number; ongkirFinal: number }
  >;
} {
  const {
    lapakId,
    lapakLokasi,
    slotId,
    slotJamMulai,
    orders,
    zones,
    titikSerahList,
    config,
    existingRouteCount,
  } = params;

  const zoneMap = new Map(zones.map((z) => [z.id, z]));
  const titikMap = new Map(titikSerahList.map((t) => [t.id, t]));

  // Group eligible delivery orders by zonaId
  const byZone = new Map<string, Pesanan[]>();
  for (const order of orders) {
    if (order.mode !== 'antar' || !order.zonaId) continue;
    if (order.status !== 'DIBAYAR' && order.status !== 'TUNAI' && order.status !== 'DIKEMAS') {
      continue;
    }
    const list = byZone.get(order.zonaId) ?? [];
    list.push(order);
    byZone.set(order.zonaId, list);
  }

  const newRoutes: Rute[] = [];
  const updatedOrderMap = new Map<
    string,
    { ruteId: string; stopUrutan: number; ongkirFinal: number }
  >();

  let routeCounter = existingRouteCount;

  byZone.forEach((zoneOrders, zonaId) => {
    const zona = zoneMap.get(zonaId);
    if (!zona) return;

    const clusters = splitBatchByCapacity(zoneOrders, config.kapasitasKurirPesanan);
    const zoneShort = zona.nama.replace(/^Zona\s+/i, '').slice(0, 3).toUpperCase();

    clusters.forEach((clusterOrders, clusterIdx) => {
      routeCounter++;
      const ruteId = `rute-${Date.now()}-${routeCounter}`;
      const kode = `RUTE-${zoneShort}-${clusterIdx + 1}`;
      const courier = COURIERS[(routeCounter - 1) % COURIERS.length];

      const stopInputs = clusterOrders.map((order) => {
        const titik = order.titikSerahId ? titikMap.get(order.titikSerahId) : undefined;
        return {
          order,
          lokasi: titik ? titik.lokasi : order.lokasi ?? lapakLokasi,
          labelLokasi: titik
            ? `${titik.nama} (Titik Serah)`
            : order.alamatCatatan || `Rumah ${order.pembeliNama}`,
          isTitikSerah: Boolean(titik),
        };
      });

      const { ordered, distanceKm, distanceBefore2OptKm } = optimizeStopOrder(
        lapakLokasi,
        stopInputs
      );

      const biayaRute = Math.round(zona.tarifDasar + zona.tarifPerKm * distanceKm);
      const baseOngkirFinal = Math.max(
        zona.ongkirMin,
        roundUpTo100(biayaRute / ordered.length)
      );

      const potonganPlatform = Math.round(
        (biayaRute * config.potonganOngkirPersen) / 100
      );
      const pendapatanKurir = biayaRute - potonganPlatform;

      const stops: RuteStop[] = ordered.map((item, idx) => {
        const discountFactor = item.isTitikSerah
          ? 1 - config.diskonTitikSerahPersen / 100
          : 1;
        const ongkirFinal = roundUpTo100(baseOngkirFinal * discountFactor);
        updatedOrderMap.set(item.order.id, {
          ruteId,
          stopUrutan: idx + 1,
          ongkirFinal,
        });

        return {
          id: `stop-${ruteId}-${idx + 1}`,
          ruteId,
          pesananId: item.order.id,
          urutan: idx + 1,
          eta: addMinutesToTime(slotJamMulai, 8 + idx * 7),
          lokasi: item.lokasi,
          labelLokasi: item.labelLokasi,
          isTitikSerah: item.isTitikSerah,
        };
      });

      newRoutes.push({
        id: ruteId,
        kode,
        lapakId,
        zonaId,
        slotId,
        kurirId: courier.id,
        kurirNama: courier.nama,
        jarakKm: distanceKm,
        jarakSebelum2OptKm: distanceBefore2OptKm,
        biayaRute,
        ongkirFinalPerPesanan: baseOngkirFinal,
        pendapatanKurir,
        potonganPlatform,
        status: 'SIAP_JEMPUT',
        stops,
        currentStopIndex: 0,
        createdAt: new Date().toISOString(),
      });
    });
  });

  return { newRoutes, updatedOrderMap };
}
