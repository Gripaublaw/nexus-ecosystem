import { useEffect, useRef } from "preact/hooks";
import type {
  CircleMarker,
  LeafletMouseEvent,
  Map as LeafletMap,
} from "leaflet";

type LeafletModule = typeof import("leaflet");

const CATALUNYA_CENTER: [number, number] = [42.2, 2.9];
const DEFAULT_ZOOM = 8;

function isValidPosition(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

function parseWktPosition(wkt: string): [number, number] | null {
  const value = wkt.trim();
  if (value === "") return null;

  const point = value.match(
    /POINT(?:\s+Z)?\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/i,
  );
  if (point) {
    const lng = Number(point[1]);
    const lat = Number(point[2]);
    return isValidPosition(lat, lng) ? [lat, lng] : null;
  }

  const pairs = [...value.matchAll(
    /(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,
  )];
  let lat = 0;
  let lng = 0;
  let count = 0;
  for (const pair of pairs) {
    const nextLng = Number(pair[1]);
    const nextLat = Number(pair[2]);
    if (!isValidPosition(nextLat, nextLng)) continue;
    lat += nextLat;
    lng += nextLng;
    count += 1;
  }
  if (count === 0) return null;

  const center: [number, number] = [lat / count, lng / count];
  return isValidPosition(center[0], center[1]) ? center : null;
}

function toWktPoint(lat: number, lng: number) {
  return `POINT(${lng.toFixed(6)} ${lat.toFixed(6)})`;
}

export interface GeometryMapProps {
  value: string;
  onChange: (wkt: string) => void;
}

export function GeometryMap({ value, onChange }: GeometryMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<CircleMarker | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  onChangeRef.current = onChange;
  valueRef.current = value;

  function updateMarker(
    L: LeafletModule,
    map: LeafletMap,
    position: [number, number],
  ) {
    if (markerRef.current) {
      markerRef.current.setLatLng(position);
      return;
    }

    markerRef.current = L.circleMarker(position, {
      radius: 8,
      color: "#c3c1ff",
      weight: 2,
      fillColor: "#8f8cf5",
      fillOpacity: 0.6,
    }).addTo(map);
    map.setView(position, Math.max(map.getZoom(), 10), { animate: false });
  }

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      if (mapRef.current || !containerRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: CATALUNYA_CENTER,
        zoom: DEFAULT_ZOOM,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      leafletRef.current = L;
      mapRef.current = map;

      map.on("click", (event: LeafletMouseEvent) => {
        onChangeRef.current(
          toWktPoint(event.latlng.lat, event.latlng.lng),
        );
      });

      const position = parseWktPosition(valueRef.current);
      if (position) updateMarker(L, map, position);
      requestAnimationFrame(() => map.invalidateSize());
    })();

    return () => {
      cancelled = true;
      leafletRef.current = null;
      markerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    const position = parseWktPosition(value);
    if (!position) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    updateMarker(L, map, position);
  }, [value]);

  return (
    <div
      ref={containerRef}
      aria-label="Mapa per seleccionar la geometria"
      class="h-72 w-full overflow-hidden rounded-md border border-line bg-surface-2"
    />
  );
}
