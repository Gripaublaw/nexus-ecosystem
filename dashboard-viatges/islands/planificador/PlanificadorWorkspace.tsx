import { useEffect, useRef } from "preact/hooks";
import type { Map as LeafletMap } from "leaflet";
import { ActionButton } from "../../components/ActionButton.tsx";
import { FeedbackBanner } from "../../components/FeedbackBanner.tsx";
import { Field, inputClass } from "../../components/FormField.tsx";
import { Icon } from "../../components/Icon.tsx";
import { type ElementDetail } from "../../lib/api.ts";
import { t, type TranslationKey } from "../../lib/i18n.ts";
import { parseWkt } from "../../lib/wkt.ts";
import { locale } from "../state.ts";

const ALT_EMPORDA_CENTER: [number, number] = [42.3, 2.9];
const ALT_EMPORDA_ZOOM = 10;

type LeafletModule = typeof import("leaflet");

interface CategoryStyle {
  fill: string;
  stroke: string;
  key?: TranslationKey;
}

const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  zona: { fill: "#3b82f6", stroke: "#2563eb", key: "elements.category.zona" },
  patrimoni: {
    fill: "#ef4444",
    stroke: "#dc2626",
    key: "elements.category.patrimoni",
  },
  servei: {
    fill: "#22c55e",
    stroke: "#16a34a",
    key: "elements.category.servei",
  },
  conca: { fill: "#f97316", stroke: "#ea580c", key: "elements.category.conca" },
  municipi: {
    fill: "#06b6d4",
    stroke: "#0891b2",
    key: "elements.category.municipi",
  },
  comarca: {
    fill: "#8b5cf6",
    stroke: "#7c3aed",
    key: "elements.category.comarca",
  },
  provincia: {
    fill: "#eab308",
    stroke: "#ca8a04",
    key: "elements.category.provincia",
  },
  pais: { fill: "#ec4899", stroke: "#db2777", key: "elements.category.pais" },
};

const DEFAULT_CATEGORY_STYLE: CategoryStyle = {
  fill: "#94a3b8",
  stroke: "#64748b",
};

function styleForCategory(category: string): CategoryStyle {
  return CATEGORY_STYLES[category] ?? DEFAULT_CATEGORY_STYLE;
}

function addElementToMap(
  L: LeafletModule,
  map: LeafletMap,
  element: ElementDetail,
) {
  const geometry = parseWkt(element.geometria);
  if (!geometry) return;

  const style = styleForCategory(element.categoria);
  let layer:
    | ReturnType<typeof L.circleMarker>
    | ReturnType<typeof L.polyline>
    | ReturnType<typeof L.polygon>;

  if (geometry.type === "Point") {
    layer = L.circleMarker(geometry.coordinates, {
      radius: 7,
      color: style.stroke,
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 0.85,
    });
  } else if (geometry.type === "LineString") {
    layer = L.polyline(geometry.coordinates, {
      color: style.stroke,
      weight: 3,
      opacity: 0.9,
    });
  } else {
    layer = L.polygon(geometry.coordinates, {
      color: style.stroke,
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 0.28,
      opacity: 0.9,
    });
  }

  const content = document.createElement("div");
  content.className = "min-w-[10rem]";

  const title = document.createElement("p");
  title.className = "font-display text-sm font-semibold text-strong";
  title.textContent = element.nom;

  const code = document.createElement("p");
  code.className = "mt-1 font-mono text-xs text-muted";
  code.textContent = element.codiPublic ?? "—";

  content.append(title, code);
  layer.bindPopup(content, { maxWidth: 280 });
  layer.addTo(map);
}

export interface PlanificadorWorkspaceProps {
  initialElements: ElementDetail[];
  error?: TranslationKey | null;
}

export default function PlanificadorWorkspace(
  { initialElements, error: loadError }: PlanificadorWorkspaceProps,
) {
  const current = locale.value;
  const mapContainer = useRef<HTMLDivElement>(null);
  const elementsRef = useRef(initialElements);
  elementsRef.current = initialElements;

  useEffect(() => {
    const container = mapContainer.current;
    if (!container) return;

    let cancelled = false;
    let map: LeafletMap | null = null;
    let resizeObserver: ResizeObserver | null = null;

    void (async () => {
      const L = await import("leaflet");
      if (cancelled) return;

      map = L.map(container, {
        center: ALT_EMPORDA_CENTER,
        zoom: ALT_EMPORDA_ZOOM,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.control.attribution({ position: "bottomleft", prefix: false })
        .addTo(map);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      for (const element of elementsRef.current) {
        addElementToMap(L, map, element);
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
  }, []);

  function categoryLabel(category: string) {
    const key = styleForCategory(category).key;
    return key ? t(current, key) : category;
  }

  return (
    <div class="flex h-full min-h-0 flex-col lg:flex-row">
      <aside class="flex max-h-[55dvh] w-full shrink-0 flex-col border-b border-line bg-surface lg:max-h-none lg:w-[21rem] lg:border-r lg:border-b-0">
        <form
          class="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => event.preventDefault()}
        >
          <div class="min-h-0 flex-1 overflow-y-auto">
            <div class="border-b border-line px-5 py-4">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="font-display text-lg font-semibold text-strong">
                    {t(current, "planificador.newRoute")}
                  </h2>
                  <p class="mt-1 text-sm text-muted">
                    {t(current, "planificador.intro")}
                  </p>
                </div>
                <span class="inline-flex shrink-0 items-center rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wide text-muted uppercase">
                  {t(current, "planificador.draft")}
                </span>
              </div>
            </div>

            <div class="grid gap-5 p-5">
              <Field
                label={t(current, "planificador.routeName")}
                hint={t(current, "planificador.routeNameHint")}
              >
                <input
                  type="text"
                  name="nom"
                  autocomplete="off"
                  maxLength={200}
                  placeholder={t(
                    current,
                    "planificador.routeNamePlaceholder",
                  )}
                  class={inputClass(false)}
                />
              </Field>

              <section aria-labelledby="route-elements-title">
                <div class="flex items-center justify-between gap-3">
                  <h3
                    id="route-elements-title"
                    class="text-xs font-semibold tracking-[0.06em] text-muted uppercase"
                  >
                    {t(current, "planificador.elements")}
                  </h3>
                  <span class="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">
                    {initialElements.length}
                  </span>
                </div>

                <label class="relative mt-3 block">
                  <span class="sr-only">
                    {t(current, "planificador.searchPlaceholder")}
                  </span>
                  <span class="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-2">
                    <Icon name="search" class="size-4" />
                  </span>
                  <input
                    type="search"
                    name="cerca"
                    autocomplete="off"
                    placeholder={t(
                      current,
                      "planificador.searchPlaceholder",
                    )}
                    class="min-h-10 w-full rounded-md border border-line bg-surface-2 pr-3 pl-9 text-sm text-body placeholder:text-muted-2 focus:border-brand focus:outline-none"
                  />
                </label>

                {loadError
                  ? (
                    <div class="mt-3">
                      <FeedbackBanner
                        tone="danger"
                        message={t(current, loadError)}
                      />
                    </div>
                  )
                  : initialElements.length === 0
                  ? (
                    <div class="mt-3 rounded-lg border border-dashed border-line bg-surface-2/50 px-4 py-7 text-center">
                      <span class="mx-auto grid size-10 place-items-center rounded-full border border-line bg-surface text-muted">
                        <Icon name="map" class="size-5" />
                      </span>
                      <p class="mt-3 font-display text-sm font-semibold text-strong">
                        {t(current, "planificador.emptyList.title")}
                      </p>
                      <p class="mx-auto mt-1 max-w-[17rem] text-xs leading-relaxed text-muted">
                        {t(current, "planificador.emptyList.body")}
                      </p>
                    </div>
                  )
                  : (
                    <ul
                      class="mt-3 grid gap-2"
                      aria-label={t(
                        current,
                        "planificador.elements",
                      )}
                    >
                      {initialElements.map((element) => {
                        const style = styleForCategory(element.categoria);
                        return (
                          <li
                            key={element.id}
                            class="flex items-start gap-2.5 rounded-md border border-line bg-surface-2/60 px-3 py-2.5"
                          >
                            <span
                              class="mt-1.5 size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: style.fill }}
                            />
                            <div class="min-w-0 flex-1">
                              <p
                                class="truncate text-sm font-medium text-strong"
                                title={element.nom}
                              >
                                {element.nom}
                              </p>
                              <div class="mt-1 flex flex-wrap items-center gap-1.5">
                                <span class="rounded border border-line bg-surface px-1.5 py-0.5 text-[0.625rem] font-semibold tracking-wide text-muted uppercase">
                                  {categoryLabel(element.categoria)}
                                </span>
                                {element.codiPublic && (
                                  <span class="font-mono text-[0.6875rem] text-muted-2">
                                    {element.codiPublic}
                                  </span>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
              </section>
            </div>
          </div>

          <div class="shrink-0 border-t border-line bg-surface p-4">
            <ActionButton
              type="submit"
              variant="primary"
              icon="check"
              class="w-full"
            >
              {t(current, "planificador.save")}
            </ActionButton>
            <p class="mt-2 text-center text-[0.6875rem] text-muted-2">
              {t(current, "planificador.saveHint")}
            </p>
          </div>
        </form>
      </aside>

      <section class="relative min-h-0 flex-1 overflow-hidden bg-surface-2">
        <div
          ref={mapContainer}
          role="region"
          aria-label={t(current, "planificador.title")}
          class="absolute inset-0"
        />
        <div class="pointer-events-none absolute top-3 left-3 z-[500] rounded-md border border-line bg-surface/90 px-3 py-2 shadow-card backdrop-blur">
          <p class="text-xs font-semibold text-strong">
            {t(current, "planificador.mapRegion")}
          </p>
          <p class="mt-0.5 font-mono text-[0.6875rem] text-muted">
            {initialElements.length} elements · 42.3000, 2.9000 · zoom{" "}
            {ALT_EMPORDA_ZOOM}
          </p>
        </div>
      </section>
    </div>
  );
}
