import { useEffect, useRef } from "preact/hooks";
import type { Layer, Map as LeafletMap } from "leaflet";
import type { ElementDetail } from "../../lib/api.ts";
import { parseWkt } from "../../lib/wkt.ts";

type LeafletModule = typeof import("leaflet");

interface MapStyle {
  fill: string;
  stroke: string;
}

const DEFAULT_STYLE: MapStyle = { fill: "#7c8a6a", stroke: "#526044" };

const CATEGORY_STYLES: Record<string, MapStyle> = {
  zona: { fill: "#64886a", stroke: "#3f6548" },
  patrimoni: { fill: "#b46a4f", stroke: "#8e4e37" },
  servei: { fill: "#c59a4a", stroke: "#9a7330" },
  conca: { fill: "#5f8fa3", stroke: "#3f6d80" },
  municipi: { fill: "#6f8f79", stroke: "#4b6a56" },
  comarca: { fill: "#8c7b5e", stroke: "#685a43" },
  provincia: { fill: "#a8875d", stroke: "#7c6241" },
  pais: { fill: "#8e6b79", stroke: "#684a56" },
};

function styleFor(categoria: string): MapStyle {
  return CATEGORY_STYLES[categoria] ?? DEFAULT_STYLE;
}

function createLayer(
  L: LeafletModule,
  element: ElementDetail,
): Layer | null {
  const geometry = parseWkt(element.geometria);
  if (!geometry) return null;

  const style = styleFor(element.categoria);
  let layer: Layer;

  if (geometry.type === "Point") {
    layer = L.circleMarker(geometry.coordinates, {
      radius: 8,
      color: "#fffaf0",
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 1,
    });
  } else if (
    geometry.type === "LineString" ||
    geometry.type === "MultiLineString"
  ) {
    layer = L.polyline(geometry.coordinates, {
      color: style.stroke,
      weight: 4,
      opacity: 0.95,
    });
  } else {
    layer = L.polygon(geometry.coordinates, {
      color: style.stroke,
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 0.35,
      opacity: 0.95,
    });
  }

  const content = document.createElement("div");
  content.className = "min-w-[9rem]";
  const title = document.createElement("p");
  title.className = "font-display text-sm font-semibold text-strong";
  title.textContent = element.nom;
  const category = document.createElement("p");
  category.className = "mt-1 text-xs text-muted";
  category.textContent = element.categoria;
  content.append(title, category);
  layer.bindPopup(content, { maxWidth: 260 });

  return layer;
}

export interface ProductMapProps {
  elements: ElementDetail[];
}

export default function ProductMap({ elements }: ProductMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const hasGeometry = elements.some((element) => parseWkt(element.geometria));

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasGeometry) return;

    let cancelled = false;
    let map: LeafletMap | null = null;
    let resizeObserver: ResizeObserver | null = null;

    void (async () => {
      const module = await import("leaflet") as LeafletModule & {
        default?: LeafletModule;
      };
      const L = (module.default ?? { ...module }) as LeafletModule;
      if (cancelled) return;

      map = L.map(container, {
        center: [42.2, 2.9],
        zoom: 8,
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.control.attribution({ position: "bottomleft", prefix: false })
        .addTo(map);

      const group = L.featureGroup();
      for (const element of elementsRef.current) {
        const layer = createLayer(L, element);
        if (layer) layer.addTo(group);
      }
      group.addTo(map);

      if (group.getLayers().length > 0) {
        const bounds = group.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
        }
      }

      resizeObserver = new ResizeObserver(() => map?.invalidateSize());
      resizeObserver.observe(container);
      requestAnimationFrame(() => map?.invalidateSize());
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      map?.remove();
      map = null;
    };
  }, [hasGeometry]);

  if (!hasGeometry) {
    return (
      <div class="flex h-[400px] items-center justify-center overflow-hidden rounded-[2rem] border border-line bg-surface-2 p-8 text-center">
        <div>
          <span class="mx-auto grid size-12 place-items-center rounded-full bg-surface text-muted">
            <svg
              viewBox="0 0 24 24"
              class="size-6"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20" />
            </svg>
          </span>
          <p class="mt-4 font-serif text-xl text-strong">
            Mapa en preparació
          </p>
          <p class="mt-1 text-sm text-muted">
            Properament podràs explorar el traçat complet d'aquesta ruta.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Mapa de la ruta"
      class="h-[400px] w-full overflow-hidden rounded-[2rem] border border-line bg-surface-2 shadow-[0_28px_70px_-42px_rgba(45,42,38,0.45)]"
    />
  );
}
