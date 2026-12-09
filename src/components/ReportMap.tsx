// FR6 (bagian visual): peta interaktif laporan.
// Dirender dengan MapLibre GL JS, yang menggambar peta vektor dan pin di GPU lewat WebGL.
// Data peta: OpenStreetMap vector tiles dari OpenFreeMap (gratis, tanpa API key).

import { useEffect, useRef } from 'react';
import { Map as MLMap, NavigationControl, Popup, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre v6 memakai web worker terpisah; Vite perlu diberi tahu lokasi file-nya
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { Report } from '../data/reports';
import { MBPJ_CENTER, USER_LOCATION } from '../data/reports';
import { statusColor, STATUSES } from '../theme';

setWorkerUrl(workerUrl);

// Judul laporan diketik warga, jadi di-escape sebelum masuk ke HTML popup
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const FONT = ['Noto Sans Regular'];

// Cadangan kalau internet mati saat presentasi: peta polos, pin tetap tampil
const FALLBACK_STYLE = {
  version: 8 as const,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {},
  layers: [{ id: 'bg', type: 'background' as const, paint: { 'background-color': '#E6EFE9' } }],
};

interface Props {
  reports: Report[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  numbers?: Record<string, number>; // nomor pin yang sama dengan nomor kartu (Nielsen 3.3.6)
  showUser?: boolean;
  zoom?: number;
}

function toGeoJSON(reports: Report[], selectedId?: string | null, numbers?: Record<string, number>) {
  return {
    type: 'FeatureCollection' as const,
    features: reports.map((r) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [r.lng, r.lat] },
      properties: {
        id: r.id,
        title: r.title,
        status: r.status,
        meToo: r.meToo,
        num: numbers?.[r.id] ? String(numbers[r.id]) : '',
        selected: r.id === selectedId ? 1 : 0,
      },
    })),
  };
}

// Ekspresi warna MapLibre: warna pin sesuai status
const colorExpression = [
  'match',
  ['get', 'status'],
  ...STATUSES.flatMap((s) => [s, statusColor[s]]),
  '#6B7280',
] as unknown as never;

export default function ReportMap({ reports, selectedId, onSelect, numbers, showUser, zoom = 12 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const loadedRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const latest = useRef({ reports, selectedId, numbers });
  latest.current = { reports, selectedId, numbers };

  // Buat peta sekali saja
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new MLMap({
      container: containerRef.current,
      style: MAP_STYLE,
      center: showUser ? USER_LOCATION : MBPJ_CENTER,
      zoom,
      attributionControl: { compact: true },
    });
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    // Atribusi OSM tetap ada, tapi dimulai dalam bentuk ikon (i) supaya tidak menutupi peta kecil
    map.once('load', () => containerRef.current?.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'));
    mapRef.current = map;

    // Dipanggil setiap style selesai dimuat (termasuk style cadangan)
    map.on('style.load', () => {
      if (map.getSource('reports')) return;
      const { reports: r, selectedId: s, numbers: n } = latest.current;
      map.addSource('reports', { type: 'geojson', data: toGeoJSON(r, s, n) });

      if (showUser) {
        // Titik biru: posisi GPS warga
        map.addSource('user', {
          type: 'geojson',
          data: { type: 'Feature', geometry: { type: 'Point', coordinates: USER_LOCATION }, properties: {} },
        });
        map.addLayer({ id: 'user-halo', type: 'circle', source: 'user', paint: { 'circle-radius': 14, 'circle-color': '#3B82F6', 'circle-opacity': 0.2 } });
        map.addLayer({ id: 'user-dot', type: 'circle', source: 'user', paint: { 'circle-radius': 6, 'circle-color': '#3B82F6', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      }

      // Lingkaran luar untuk pin yang dipilih
      map.addLayer({
        id: 'reports-halo',
        type: 'circle',
        source: 'reports',
        filter: ['==', ['get', 'selected'], 1],
        paint: { 'circle-radius': 18, 'circle-color': colorExpression, 'circle-opacity': 0.25 },
      });
      // Bayangan lembut di bawah pin
      map.addLayer({
        id: 'reports-shadow',
        type: 'circle',
        source: 'reports',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['get', 'meToo'], 0, 10, 30, 16],
          'circle-color': '#0F1A14',
          'circle-opacity': 0.18,
          'circle-blur': 0.8,
          'circle-translate': [0, 2],
        },
      });
      // Pin: makin banyak Me too, makin besar; warna mengikuti status
      map.addLayer({
        id: 'reports-points',
        type: 'circle',
        source: 'reports',
        paint: {
          'circle-color': colorExpression,
          'circle-radius': ['interpolate', ['linear'], ['get', 'meToo'], 0, 8, 30, 13],
          'circle-stroke-color': '#FFFFFF',
          'circle-stroke-width': 2.5,
        },
      });
      // Nomor di dalam pin
      map.addLayer({
        id: 'reports-numbers',
        type: 'symbol',
        source: 'reports',
        filter: ['!=', ['get', 'num'], ''],
        layout: { 'text-field': ['get', 'num'], 'text-font': FONT, 'text-size': 11, 'text-allow-overlap': true },
        paint: { 'text-color': '#FFFFFF' },
      });
      loadedRef.current = true;
    });

    // Style online gagal dimuat (misalnya offline): pakai style cadangan
    let usedFallback = false;
    map.on('error', () => {
      if (!usedFallback && !map.isStyleLoaded()) {
        usedFallback = true;
        map.setStyle(FALLBACK_STYLE);
      }
    });

    map.on('click', 'reports-points', (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const props = f.properties as { id: string; title: string; status: string; meToo: number };
      const color = statusColor[props.status as keyof typeof statusColor] ?? '#6B7280';
      new Popup({ offset: 14, closeButton: false, className: 'lk-popup' })
        .setLngLat(e.lngLat)
        .setHTML(`<strong>${esc(props.title)}</strong><span class="lk-pop-meta"><i style="background:${color}"></i>${props.status} · ${props.meToo} Me too</span>`)
        .addTo(map);
      onSelectRef.current?.(props.id);
    });
    map.on('mouseenter', 'reports-points', () => (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'reports-points', () => (map.getCanvas().style.cursor = ''));

    return () => {
      map.remove();
      mapRef.current = null;
      loadedRef.current = false;
    };
  }, [showUser, zoom]);

  // Perbarui pin setiap kali data, nomor atau filter berubah
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;
    const src = map.getSource('reports') as GeoJSONSource | undefined;
    src?.setData(toGeoJSON(reports, selectedId, numbers));
  }, [reports, selectedId, numbers]);

  // Terbang ke laporan yang dipilih dari daftar
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const r = latest.current.reports.find((x) => x.id === selectedId);
    if (r) map.easeTo({ center: [r.lng, r.lat], zoom: Math.max(map.getZoom(), 13.5), duration: 600 });
  }, [selectedId]);

  return <div ref={containerRef} className="map" />;
}
