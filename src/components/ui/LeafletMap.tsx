import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { LatLng, Rute, TitikSerah, Zona } from '../../types/domain';

interface LeafletMapProps {
  center: LatLng;
  zoom?: number;
  heightClass?: string;
  lapakLokasi?: LatLng;
  lapakNama?: string;
  zones?: Zona[];
  titikSerahList?: TitikSerah[];
  selectedTitikSerahId?: string;
  userPin?: LatLng;
  onMapClick?: (latlng: LatLng) => void;
  onSelectTitikSerah?: (ts: TitikSerah) => void;
  route?: Rute;
  draftPolygonPoints?: LatLng[];
}

function makeDivIcon(html: string, size: [number, number] = [34, 34]) {
  return L.divIcon({
    html,
    className: '',
    iconSize: size,
    iconAnchor: [size[0] / 2, size[1] / 2],
  });
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center,
  zoom = 14,
  heightClass = 'h-72',
  lapakLokasi,
  lapakNama = 'Lapak Ambil dan Antar (LAA)',
  zones = [],
  titikSerahList = [],
  selectedTitikSerahId,
  userPin,
  onMapClick,
  onSelectTitikSerah,
  route,
  draftPolygonPoints,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  const onSelectTitikRef = useRef(onSelectTitikSerah);

  onMapClickRef.current = onMapClick;
  onSelectTitikRef.current = onSelectTitikSerah;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onMapClickRef.current) {
        onMapClickRef.current({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    });

    mapRef.current = map;
    layerGroupRef.current = group;

    // Fix tile layout after drawer/tab animations
    const t = window.setTimeout(() => map.invalidateSize(), 250);

    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render markers, polygons, and route layers whenever props change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Zone Polygons
    zones.forEach((z) => {
      if (z.area.length < 3) return;
      const poly = L.polygon(
        z.area.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: z.warna,
          weight: 2.5,
          fillColor: z.warna,
          fillOpacity: 0.14,
          dashArray: '6 4',
        }
      );
      poly.bindTooltip(z.nama, { sticky: true, direction: 'center' });
      poly.addTo(group);
    });

    // 2. Admin Draft Polygon (when drawing new zone)
    if (draftPolygonPoints && draftPolygonPoints.length > 0) {
      draftPolygonPoints.forEach((p, idx) => {
        L.marker([p.lat, p.lng], {
          icon: makeDivIcon(
            `<div style="width:24px;height:24px;border-radius:999px;background:#E0452B;color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3)">${idx + 1}</div>`,
            [24, 24]
          ),
        }).addTo(group);
      });
      if (draftPolygonPoints.length >= 2) {
        L.polygon(
          draftPolygonPoints.map((p) => [p.lat, p.lng] as [number, number]),
          { color: '#E0452B', weight: 3, fillColor: '#E0452B', fillOpacity: 0.2 }
        ).addTo(group);
      }
    }

    // 3. Lapak Marker (Handcrafted LAA emblem)
    if (lapakLokasi) {
      const lapakMarker = L.marker([lapakLokasi.lat, lapakLokasi.lng], {
        icon: makeDivIcon(
          `<div style="width:44px;height:44px;border-radius:999px;overflow:hidden;border:3px solid #2E9E5B;background:#FFF8EC;box-shadow:0 4px 12px rgba(46,158,91,0.45)"><img src="/images/logo-laa.jpg" alt="LAA" style="width:100%;height:100%;object-fit:cover;transform:scale(1.28)" /></div>`,
          [44, 44]
        ),
      });
      lapakMarker.bindPopup(`<strong>${lapakNama}</strong><br/>Titik awal rute & ambil`);
      lapakMarker.addTo(group);
    }

    // 4. Collective Drop-off Points (Titik Serah)
    titikSerahList.forEach((ts) => {
      const isSelected = ts.id === selectedTitikSerahId;
      const m = L.marker([ts.lokasi.lat, ts.lokasi.lng], {
        icon: makeDivIcon(
          `<div style="width:${isSelected ? 38 : 30}px;height:${isSelected ? 38 : 30}px;border-radius:999px;background:${isSelected ? '#F5B700' : '#FFF8EC'};color:#3B2F2A;font-size:${isSelected ? 17 : 14}px;display:flex;align-items:center;justify-content:center;border:3px solid ${isSelected ? '#3B2F2A' : '#2E9E5B'};box-shadow:0 3px 10px rgba(0,0,0,0.2)">📍</div>`,
          [isSelected ? 38 : 30, isSelected ? 38 : 30]
        ),
      });
      m.bindPopup(
        `<strong>${ts.nama}</strong><br/><span style="color:#2E9E5B;font-weight:700">Diskon ongkir 30%</span><br/>${ts.keterangan}`
      );
      if (onSelectTitikRef.current) {
        m.on('click', () => onSelectTitikRef.current?.(ts));
      }
      m.addTo(group);
    });

    // 5. Buyer Selected Pin
    if (userPin) {
      const pinMarker = L.marker([userPin.lat, userPin.lng], {
        draggable: Boolean(onMapClickRef.current),
        icon: makeDivIcon(
          `<div style="width:38px;height:38px;border-radius:999px;background:#FF8A3D;color:#fff;font-size:18px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 14px rgba(255,138,61,0.5)">🏠</div>`,
          [38, 38]
        ),
      });
      pinMarker.bindPopup('<strong>Pin Lokasi Antar Anda</strong><br/>Klik peta atau geser pin untuk ubah');
      pinMarker.on('dragend', () => {
        const pos = pinMarker.getLatLng();
        onMapClickRef.current?.({
          lat: Number(pos.lat.toFixed(5)),
          lng: Number(pos.lng.toFixed(5)),
        });
      });
      pinMarker.addTo(group);
      if (!route) {
        map.panTo([userPin.lat, userPin.lng], { animate: true });
      }
    }

    // 6. Active Route Polyline + Numbered Stops + Courier Scooter Position
    if (route && route.stops.length > 0) {
      const coords: [number, number][] = [];
      if (lapakLokasi) coords.push([lapakLokasi.lat, lapakLokasi.lng]);
      route.stops.forEach((st) => coords.push([st.lokasi.lat, st.lokasi.lng]));

      L.polyline(coords, {
        color: '#FF8A3D',
        weight: 4.5,
        opacity: 0.9,
        dashArray: '8 6',
      }).addTo(group);

      route.stops.forEach((st, idx) => {
        const done = Boolean(st.diserahkanAt);
        const isCurrent =
          route.status === 'DALAM_PERJALANAN' && idx === route.currentStopIndex && !done;
        const bg = done ? '#2E9E5B' : isCurrent ? '#E0452B' : '#3B2F2A';
        const marker = L.marker([st.lokasi.lat, st.lokasi.lng], {
          icon: makeDivIcon(
            `<div style="width:32px;height:32px;border-radius:999px;background:${bg};color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3)">${done ? '✓' : st.urutan}</div>`,
            [32, 32]
          ),
        });
        marker.bindPopup(
          `<strong>Stop #${st.urutan}</strong> · ETA ${st.eta}<br/>${st.labelLokasi}${done ? '<br/><span style="color:#2E9E5B;font-weight:700">✓ Sudah diterima</span>' : ''}`
        );
        marker.addTo(group);
      });

      // Courier scooter position interpolated slightly toward current active stop
      if (route.status === 'DALAM_PERJALANAN' || route.status === 'DIJEMPUT') {
        const activeStop = route.stops[route.currentStopIndex];
        const prevLoc =
          route.currentStopIndex === 0
            ? lapakLokasi ?? activeStop.lokasi
            : route.stops[route.currentStopIndex - 1].lokasi;
        const scooterLat = prevLoc.lat + (activeStop.lokasi.lat - prevLoc.lat) * 0.6;
        const scooterLng = prevLoc.lng + (activeStop.lokasi.lng - prevLoc.lng) * 0.6;

        const courierMarker = L.marker([scooterLat, scooterLng], {
          icon: makeDivIcon(
            `<div style="width:42px;height:42px;border-radius:999px;background:#FF8A3D;color:#fff;font-size:20px;display:flex;align-items:center;justify-content:center;border:3px solid #FFF8EC;box-shadow:0 6px 16px rgba(255,138,61,0.55)">🛵</div>`,
            [42, 42]
          ),
          zIndexOffset: 500,
        });
        courierMarker.bindPopup(
          `<strong>Kurir ${route.kurirNama}</strong><br/>Menuju Stop #${activeStop.urutan} (${activeStop.eta})`
        );
        courierMarker.addTo(group);
      }

      if (coords.length >= 2) {
        map.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 15 });
      }
    }
  }, [
    zones,
    lapakLokasi,
    lapakNama,
    titikSerahList,
    selectedTitikSerahId,
    userPin,
    route,
    draftPolygonPoints,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-[18px] overflow-hidden border border-daun/15 bg-daun-muda/40`}
      aria-label="Peta interaktif OpenStreetMap"
    />
  );
};
