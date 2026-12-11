import { useEffect, useRef } from "preact/hooks";
import { useSignal } from "@preact/signals";
import type {
  DrawEvents,
  LatLng as LeafletLatLng,
  Layer as LeafletLayer,
  Map as LeafletMap,
  Marker as LeafletMarker,
  Polygon as LeafletPolygon,
  Polyline as LeafletPolyline,
} from "leaflet";
import { ActionButton } from "../../components/ActionButton.tsx";
import { FeedbackBanner } from "../../components/FeedbackBanner.tsx";
import { Field, inputClass } from "../../components/FormField.tsx";
import { Icon } from "../../components/Icon.tsx";
import {
  createProducte,
  type ElementDetail,
  type ElementRow,
  errorKey,
  getElementWithGeometry,
  getProducte,
  type ProducteRow,
  updateProducte,
} from "../../lib/api.ts";
import { t, type TranslationKey } from "../../lib/i18n.ts";
import {
  type LatLng,
  parseWkt,
  toWkt,
  type WktGeometry,
} from "../../lib/wkt.ts";
import { locale } from "../state.ts";

const ALT_EMPORDA_CENTER: [number, number] = [42.3, 2.9];
const ALT_EMPORDA_ZOOM = 10;

type LeafletModule = typeof import("leaflet");

interface PlanificadorMapApi {
  addSelected: (element: ElementDetail) => void;
  removeSelected: (id: number) => void;
  clearSelected: () => void;
  clearDrawing: () => void;
  addDrawnGeometry: (geometry: WktGeometry) => void;
  redrawGeometries: (geometries: WktGeometry[]) => void;
  clearPreview: () => void;
  focusElements: (elements: ElementDetail[]) => void;
  fitSelected: () => void;
  fitContent: () => void;
  resetView: () => void;
}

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

function createElementLayer(
  L: LeafletModule,
  element: ElementDetail,
): LeafletLayer | null {
  const geometry = parseWkt(element.geometria);
  if (!geometry) return null;

  const style = styleForCategory(element.categoria);
  let layer: LeafletLayer;

  if (geometry.type === "Point") {
    layer = L.circleMarker(geometry.coordinates, {
      radius: 7,
      color: style.stroke,
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 0.85,
    });
  } else if (
    geometry.type === "LineString" ||
    geometry.type === "MultiLineString"
  ) {
    layer = L.polyline(geometry.coordinates, {
      color: style.stroke,
      weight: 3,
      opacity: 0.9,
    });
  } else if (
    geometry.type === "Polygon" ||
    geometry.type === "MultiPolygon"
  ) {
    layer = L.polygon(geometry.coordinates, {
      color: style.stroke,
      weight: 2,
      fillColor: style.fill,
      fillOpacity: 0.28,
      opacity: 0.9,
    });
  } else {
    return null;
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
  return layer;
}

function createDrawnLayer(
  L: LeafletModule,
  geometry: WktGeometry,
): LeafletLayer | null {
  if (geometry.type === "Point") {
    return L.circleMarker(geometry.coordinates, {
      radius: 7,
      color: "#1d4ed8",
      weight: 2,
      fillColor: "#2563eb",
      fillOpacity: 0.85,
    });
  }

  if (
    geometry.type === "LineString" ||
    geometry.type === "MultiLineString"
  ) {
    return L.polyline(geometry.coordinates, {
      color: "#1d4ed8",
      weight: 3,
      opacity: 0.9,
    });
  }

  if (geometry.type === "Polygon" || geometry.type === "MultiPolygon") {
    return L.polygon(geometry.coordinates, {
      color: "#1d4ed8",
      weight: 2,
      fillColor: "#2563eb",
      fillOpacity: 0.28,
      opacity: 0.9,
    });
  }

  return null;
}

function layerToGeometry(
  layer: DrawEvents.Created["layer"],
  layerType: string,
): WktGeometry | null {
  if (layerType === "marker") {
    const { lat, lng } = (layer as LeafletMarker).getLatLng();
    return { type: "Point", coordinates: [lat, lng] };
  }

  if (layerType === "polyline") {
    const points = (layer as LeafletPolyline).getLatLngs() as LeafletLatLng[];
    const coordinates = points.map((point) => [point.lat, point.lng] as LatLng);
    return coordinates.length >= 2 ? { type: "LineString", coordinates } : null;
  }

  if (layerType === "polygon") {
    const rings = (layer as LeafletPolygon).getLatLngs() as LeafletLatLng[][];
    const coordinates = rings
      .map((ring) => ring.map((point) => [point.lat, point.lng] as LatLng))
      .filter((ring) => ring.length >= 3);
    return coordinates.length > 0 ? { type: "Polygon", coordinates } : null;
  }

  return null;
}

export interface PlanificadorWorkspaceProps {
  initialElements: ElementDetail[];
  initialZones?: ElementRow[];
  initialProductes: ProducteRow[];
  focusElementId?: number | null;
  error?: TranslationKey | null;
  productesError?: TranslationKey | null;
}

interface EditSnapshot {
  nom: string;
  zonaId: number | null;
  elements: ElementDetail[];
  geometries: WktGeometry[];
}

export default function PlanificadorWorkspace(
  {
    initialElements,
    initialZones,
    initialProductes,
    focusElementId = null,
    error: loadError,
    productesError: loadProductesError,
  }: PlanificadorWorkspaceProps,
) {
  const current = locale.value;
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapApiRef = useRef<PlanificadorMapApi | null>(null);
  const drawnGeometries = useSignal<WktGeometry[]>([]);
  const editSnapshot = useSignal<EditSnapshot | null>(null);
  const selectedElements = useSignal<ElementDetail[]>([]);
  const productes = useSignal<ProducteRow[]>(initialProductes);
  const searchQuery = useSignal("");
  const routeName = useSignal("");
  const zonaId = useSignal<number | null>(null);
  const creating = useSignal(false);
  const editingRouteId = useSignal<number | null>(null);
  const saving = useSignal(false);
  const saveNotice = useSignal<string | null>(null);
  const saveError = useSignal<string | null>(null);
  const routesError = useSignal<string | null>(
    loadProductesError ? t(current, loadProductesError) : null,
  );
  const loadingRouteId = useSignal<number | null>(null);
  const activeRouteId = useSignal<number | null>(null);
  const activeElementId = useSignal<number | null>(null);
  const sidebarCollapsed = useSignal(false);

  const zones = (initialZones ?? initialElements)
    .filter((element) => element.categoria === "zona")
    .slice()
    .sort((a, b) => a.nom.localeCompare(b.nom));

  useEffect(() => {
    const container = mapContainer.current;
    if (!container) return;

    let cancelled = false;
    let map: LeafletMap | null = null;
    let resizeObserver: ResizeObserver | null = null;

    void (async () => {
      const leafletModule = await import("leaflet") as LeafletModule & {
        default?: LeafletModule;
      };
      const L = (leafletModule.default ?? {
        ...leafletModule,
      }) as LeafletModule;
      (globalThis as Record<string, unknown>).L = L;
      await import("leaflet-draw");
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

      const selectedItems = new L.FeatureGroup();
      selectedItems.addTo(map);
      const selectedLayers = new Map<number, LeafletLayer>();

      const previewItems = new L.FeatureGroup();
      previewItems.addTo(map);

      const drawnItems = new L.FeatureGroup();
      drawnItems.addTo(map);

      mapApiRef.current = {
        addSelected: (element) => {
          const layer = createElementLayer(L, element);
          if (!layer) return;
          selectedLayers.set(element.id, layer);
          layer.addTo(selectedItems);
        },
        removeSelected: (id) => {
          const layer = selectedLayers.get(id);
          if (!layer) return;
          selectedItems.removeLayer(layer);
          selectedLayers.delete(id);
        },
        clearSelected: () => {
          selectedItems.clearLayers();
          selectedLayers.clear();
        },
        clearDrawing: () => drawnItems.clearLayers(),
        addDrawnGeometry: (geometry) => {
          const layer = createDrawnLayer(L, geometry);
          if (layer) layer.addTo(drawnItems);
        },
        redrawGeometries: (geometries) => {
          drawnItems.clearLayers();
          for (const geometry of geometries) {
            const layer = createDrawnLayer(L, geometry);
            if (layer) layer.addTo(drawnItems);
          }
        },
        clearPreview: () => previewItems.clearLayers(),
        fitSelected: () => {
          if (selectedItems.getLayers().length === 0) return;
          const bounds = selectedItems.getBounds();
          if (bounds.isValid()) {
            map?.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
          }
        },
        fitContent: () => {
          const layers = [
            ...selectedItems.getLayers(),
            ...drawnItems.getLayers(),
            ...previewItems.getLayers(),
          ];
          if (layers.length === 0) return;
          const bounds = L.featureGroup(layers as LeafletLayer[]).getBounds();
          if (bounds.isValid()) {
            map?.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
          }
        },
        focusElements: (elements) => {
          previewItems.clearLayers();
          for (const element of elements) {
            const layer = createElementLayer(L, element);
            if (layer) layer.addTo(previewItems);
          }
          if (elements.length === 0) return;

          const bounds = previewItems.getBounds();
          if (bounds.isValid()) {
            map?.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
          }
        },
        resetView: () => {
          previewItems.clearLayers();
          map?.setView(ALT_EMPORDA_CENTER, ALT_EMPORDA_ZOOM);
        },
      };

      for (const element of selectedElements.value) {
        mapApiRef.current.addSelected(element);
      }

      if (focusElementId !== null) {
        const producte = productes.value.find((row) =>
          row.geometriaPrincipalId === focusElementId
        );

        if (producte) {
          void openSavedRoute(producte);
        } else {
          const focused = initialElements.find((element) =>
            element.id === focusElementId
          );
          if (focused) {
            activeElementId.value = focused.id;
            mapApiRef.current.focusElements([focused]);
          }
        }
      }

      new L.Control.Draw({
        position: "topright",
        draw: {
          polyline: {},
          polygon: {},
          marker: {},
          rectangle: false,
          circle: false,
          circlemarker: false,
        },
      }).addTo(map);

      map.on(L.Draw.Event.CREATED, (event) => {
        const { layer, layerType } = event as DrawEvents.Created;
        const geometry = layerToGeometry(layer, layerType);
        if (!geometry) return;

        drawnItems.addLayer(layer);
        drawnGeometries.value = [...drawnGeometries.value, geometry];

        console.log("[Planificador] Geometria dibuixada:", geometry);
      });

      resizeObserver = new ResizeObserver(() => map?.invalidateSize());
      resizeObserver.observe(container);
      requestAnimationFrame(() => map?.invalidateSize());
    })();

    return () => {
      cancelled = true;
      mapApiRef.current = null;
      resizeObserver?.disconnect();
      map?.remove();
      map = null;
    };
  }, []);

  function isSelected(id: number) {
    return selectedElements.value.some((element) => element.id === id);
  }

  function addElement(element: ElementDetail) {
    if (isSelected(element.id)) return;
    selectedElements.value = [...selectedElements.value, element];
    mapApiRef.current?.addSelected(element);
  }

  function removeElement(id: number) {
    selectedElements.value = selectedElements.value.filter((element) =>
      element.id !== id
    );
    mapApiRef.current?.removeSelected(id);
  }

  function moveElement(id: number, direction: -1 | 1) {
    const list = [...selectedElements.value];
    const index = list.findIndex((element) => element.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= list.length) return;

    [list[index], list[target]] = [list[target], list[index]];
    selectedElements.value = list;
  }

  function removeDrawnGeometry(index: number) {
    const next = drawnGeometries.value.filter((_, itemIndex) =>
      itemIndex !== index
    );
    drawnGeometries.value = next;
    mapApiRef.current?.redrawGeometries(next);
  }

  function restoreSnapshot(snapshot: EditSnapshot) {
    selectedElements.value = snapshot.elements;
    drawnGeometries.value = snapshot.geometries;
    routeName.value = snapshot.nom;
    zonaId.value = snapshot.zonaId;
    saveNotice.value = null;
    saveError.value = null;
    editingRouteId.value = null;

    mapApiRef.current?.clearSelected();
    mapApiRef.current?.clearDrawing();
    mapApiRef.current?.clearPreview();
    for (const element of snapshot.elements) {
      mapApiRef.current?.addSelected(element);
    }
    mapApiRef.current?.redrawGeometries(snapshot.geometries);
    mapApiRef.current?.fitContent();
  }

  async function handleSave(event: Event) {
    event.preventDefault();
    if (saving.value) return;

    const form = event.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    const nom = routeName.value.trim() ||
      String(formData.get("nom") ?? "").trim() || "Nova Ruta";

    const relacions = selectedElements.value.map((element, index) => ({
      elementId: element.id,
      ordre: index,
      rol: null,
    }));

    const geometries = drawnGeometries.value
      .map(toWkt)
      .filter((wkt): wkt is string => wkt !== null);

    saving.value = true;
    saveNotice.value = null;
    saveError.value = null;

    try {
      if (editingRouteId.value !== null) {
        const updated = await updateProducte(editingRouteId.value, {
          nom,
          categoriaProducte: "ruta",
          geometries,
          zonaId: zonaId.value,
          relacions,
        });

        saveNotice.value = t(current, "planificador.routeUpdated");
        productes.value = productes.value.map((producte) =>
          producte.id === updated.id ? updated : producte
        );
        activeRouteId.value = updated.id;
        routeName.value = updated.nom;
        zonaId.value = updated.zonaId;
        editingRouteId.value = null;
        editSnapshot.value = null;
        creating.value = false;
      } else {
        const created = await createProducte({
          nom,
          geometries,
          preu: 0,
          durada: 60,
          categoriaProducte: "ruta",
          zonaId: zonaId.value,
          relacions,
        });

        saveNotice.value = t(current, "planificador.productSaved");
        productes.value = [created, ...productes.value];
        activeRouteId.value = created.id;
        routeName.value = created.nom;
        zonaId.value = created.zonaId;
        editSnapshot.value = null;
        creating.value = false;
      }
    } catch (err) {
      saveError.value = t(current, errorKey(err));
    } finally {
      saving.value = false;
    }
  }

  function handleReset() {
    const form = document.getElementById(
      "planificador-form",
    ) as HTMLFormElement | null;
    form?.reset();

    selectedElements.value = [];
    searchQuery.value = "";
    routeName.value = "";
    zonaId.value = null;
    drawnGeometries.value = [];
    editSnapshot.value = null;
    saveNotice.value = null;
    saveError.value = null;
    editingRouteId.value = null;
    activeRouteId.value = null;
    activeElementId.value = null;

    mapApiRef.current?.clearSelected();
    mapApiRef.current?.clearDrawing();
    mapApiRef.current?.clearPreview();
    mapApiRef.current?.resetView();
  }

  function startCreation() {
    handleReset();
    creating.value = true;
  }

  function cancelCreation() {
    const snapshot = editSnapshot.value;
    if (snapshot) {
      restoreSnapshot(snapshot);
      editSnapshot.value = null;
    } else {
      handleReset();
    }
    creating.value = false;
  }

  function handleFormKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    const target = event.target as HTMLInputElement | null;
    if (target?.tagName !== "INPUT") return;

    event.preventDefault();

    if (target.name === "nom") {
      const form = event.currentTarget as HTMLFormElement;
      form.querySelector<HTMLInputElement>('input[name="cerca"]')?.focus();
    }
  }

  function viewElementOnMap(element: ElementDetail) {
    activeRouteId.value = null;
    activeElementId.value = element.id;
    routeName.value = "";
    mapApiRef.current?.focusElements([element]);
  }

  async function fetchElementsWithGeometry(
    ids: number[],
  ): Promise<ElementDetail[]> {
    const elements = await Promise.all(
      ids.map(async (elementId) => {
        try {
          return await getElementWithGeometry(elementId);
        } catch {
          return null;
        }
      }),
    );

    return elements.filter(
      (element): element is ElementDetail => element !== null,
    );
  }

  async function loadRouteElements(
    detail: ProducteRow,
  ): Promise<ElementDetail[]> {
    const orderedIds = (detail.relacions ?? [])
      .slice()
      .sort((a, b) => a.ordre - b.ordre)
      .map((relacio) => relacio.elementId);

    if (
      detail.geometriaPrincipalId !== null &&
      !orderedIds.includes(detail.geometriaPrincipalId)
    ) {
      orderedIds.push(detail.geometriaPrincipalId);
    }

    return await fetchElementsWithGeometry(orderedIds);
  }

  async function openSavedRoute(producte: ProducteRow) {
    activeElementId.value = null;
    activeRouteId.value = producte.id;
    editingRouteId.value = null;
    editSnapshot.value = null;
    routeName.value = producte.nom;
    routesError.value = null;
    loadingRouteId.value = producte.id;

    try {
      const detail = producte.relacions
        ? producte
        : await getProducte(producte.id);

      const elements = await loadRouteElements(detail);
      const geometries = (detail.geometries ?? [])
        .map((wkt) => parseWkt(wkt))
        .filter((geometry): geometry is WktGeometry => geometry !== null);

      mapApiRef.current?.clearSelected();
      mapApiRef.current?.clearDrawing();
      mapApiRef.current?.clearPreview();
      selectedElements.value = [];
      drawnGeometries.value = geometries;

      mapApiRef.current?.focusElements(elements);
      for (const geometry of geometries) {
        mapApiRef.current?.addDrawnGeometry(geometry);
      }
      mapApiRef.current?.fitContent();
    } catch (err) {
      routesError.value = t(current, errorKey(err));
    } finally {
      loadingRouteId.value = null;
    }
  }

  async function startEditingActiveRoute() {
    const routeId = activeRouteId.value;
    if (routeId === null) return;

    routesError.value = null;
    loadingRouteId.value = routeId;

    try {
      const detail = await getProducte(routeId);
      const elementIds = (detail.relacions ?? [])
        .slice()
        .sort((a, b) => a.ordre - b.ordre)
        .map((relacio) => relacio.elementId);

      if (
        detail.geometriaPrincipalId !== null &&
        !elementIds.includes(detail.geometriaPrincipalId)
      ) {
        elementIds.push(detail.geometriaPrincipalId);
      }

      const elements = await fetchElementsWithGeometry(elementIds);
      const geometries = (detail.geometries ?? [])
        .map((wkt) => parseWkt(wkt))
        .filter((geometry): geometry is WktGeometry => geometry !== null);

      const snapshot: EditSnapshot = {
        nom: detail.nom,
        zonaId: detail.zonaId,
        elements,
        geometries,
      };

      handleReset();
      editSnapshot.value = snapshot;
      creating.value = true;
      editingRouteId.value = routeId;
      activeRouteId.value = routeId;
      routeName.value = detail.nom;
      zonaId.value = detail.zonaId;
      selectedElements.value = elements;
      drawnGeometries.value = geometries;

      for (const element of elements) {
        mapApiRef.current?.addSelected(element);
      }
      for (const geometry of geometries) {
        mapApiRef.current?.addDrawnGeometry(geometry);
      }
      mapApiRef.current?.fitContent();
    } catch (err) {
      routesError.value = t(current, errorKey(err));
    } finally {
      loadingRouteId.value = null;
    }
  }

  function categoryLabel(category: string) {
    const key = styleForCategory(category).key;
    return key ? t(current, key) : category;
  }

  const routeTitle = routeName.value.trim() ||
    (creating.value
      ? t(current, "planificador.newRoute")
      : t(current, "planificador.title"));
  const normalizedQuery = searchQuery.value.trim().toLowerCase();
  const availableElements = normalizedQuery === ""
    ? initialElements
    : initialElements.filter((element) =>
      element.nom.toLowerCase().includes(normalizedQuery) ||
      (element.codiPublic ?? "").toLowerCase().includes(normalizedQuery) ||
      element.categoria.toLowerCase().includes(normalizedQuery) ||
      categoryLabel(element.categoria).toLowerCase().includes(normalizedQuery)
    );

  return (
    <div class="flex h-full min-h-0 flex-col lg:flex-row">
      <aside
        class={`flex shrink-0 flex-col overflow-hidden border-line bg-surface transition-all duration-300 ease-in-out ${
          sidebarCollapsed.value
            ? "max-h-0 w-full border-b-0 lg:max-h-none lg:w-0 lg:border-r-0"
            : "max-h-[55dvh] w-full border-b lg:max-h-none lg:w-[21rem] lg:border-r lg:border-b-0"
        }`}
      >
        <form
          id="planificador-form"
          class="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSave}
          onKeyDown={handleFormKeyDown}
        >
          <div class="min-h-0 flex-1 overflow-y-auto">
            <div class="border-b border-line px-5 py-4">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h2
                    class="truncate font-display text-lg font-semibold text-strong"
                    title={routeTitle}
                  >
                    {routeTitle}
                  </h2>
                  <p class="mt-1 text-sm text-muted">
                    {creating.value
                      ? t(current, "planificador.intro")
                      : t(current, "planificador.viewModeHint")}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <span class="inline-flex items-center rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wide text-muted uppercase">
                    {editingRouteId.value !== null
                      ? t(current, "planificador.editing")
                      : creating.value
                      ? t(current, "planificador.draft")
                      : t(current, "planificador.viewMode")}
                  </span>
                  <button
                    type="button"
                    onClick={() => (sidebarCollapsed.value = true)}
                    title={t(current, "planificador.collapseSidebar")}
                    aria-label={t(current, "planificador.collapseSidebar")}
                    class="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-muted transition-colors hover:border-brand/40 hover:text-body"
                  >
                    <Icon name="arrow-up" class="-rotate-90 size-4" />
                  </button>
                </div>
              </div>
            </div>

            {(saveError.value || saveNotice.value) && (
              <div class="grid gap-2 border-b border-line px-5 py-4">
                {saveError.value && (
                  <FeedbackBanner
                    tone="danger"
                    message={saveError.value}
                    onDismiss={() => (saveError.value = null)}
                    dismissLabel={t(current, "action.dismiss")}
                  />
                )}
                {saveNotice.value && (
                  <FeedbackBanner
                    tone="success"
                    message={saveNotice.value}
                    onDismiss={() => (saveNotice.value = null)}
                    dismissLabel={t(current, "action.dismiss")}
                  />
                )}
              </div>
            )}

            <div class="grid gap-5 p-5">
              {creating.value && (
                <Field
                  label={t(current, "planificador.routeName")}
                  hint={t(current, "planificador.routeNameHint")}
                >
                  <input
                    type="text"
                    name="nom"
                    autocomplete="off"
                    maxLength={200}
                    value={routeName.value}
                    placeholder={t(
                      current,
                      "planificador.routeNamePlaceholder",
                    )}
                    onInput={(event) =>
                      routeName.value = event.currentTarget.value}
                    class={inputClass(false)}
                  />
                </Field>
              )}

              {creating.value && (
                <Field
                  label={t(current, "planificador.zona")}
                  hint={t(current, "planificador.zonaHint")}
                >
                  <select
                    name="zona_id"
                    value={zonaId.value ?? ""}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      zonaId.value = value ? Number(value) : null;
                    }}
                    class={inputClass(false)}
                  >
                    <option value="">
                      {t(current, "planificador.zonaNone")}
                    </option>
                    {zones.map((zona) => (
                      <option key={zona.id} value={zona.id}>
                        {zona.nom}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {creating.value && (
                <section aria-labelledby="route-elements-title">
                  <div class="flex items-center justify-between gap-3">
                    <h3
                      id="route-elements-title"
                      class="text-xs font-semibold tracking-[0.06em] text-muted uppercase"
                    >
                      {t(current, "planificador.elements")}
                    </h3>
                    <span class="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">
                      {selectedElements.value.length}
                    </span>
                  </div>

                  {selectedElements.value.length === 0
                    ? (
                      <div class="mt-3 rounded-lg border border-dashed border-line bg-surface-2/50 px-4 py-5 text-center">
                        <p class="font-display text-sm font-semibold text-strong">
                          {t(current, "planificador.selectedEmpty.title")}
                        </p>
                        <p class="mx-auto mt-1 max-w-[17rem] text-xs leading-relaxed text-muted">
                          {t(current, "planificador.selectedEmpty.body")}
                        </p>
                      </div>
                    )
                    : (
                      <ol class="mt-3 grid gap-2">
                        {selectedElements.value.map((element, index) => {
                          const style = styleForCategory(element.categoria);
                          const last = selectedElements.value.length - 1;
                          return (
                            <li
                              key={element.id}
                              class="flex items-center gap-2 rounded-md border border-line bg-surface-2/60 px-2.5 py-2"
                            >
                              <span class="w-4 shrink-0 text-center font-mono text-[0.6875rem] text-muted-2">
                                {index + 1}
                              </span>
                              <span
                                class="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: style.fill }}
                              />
                              <p
                                class="min-w-0 flex-1 truncate text-sm font-medium text-strong"
                                title={element.nom}
                              >
                                {element.nom}
                              </p>
                              <div class="flex shrink-0 items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => moveElement(element.id, -1)}
                                  disabled={index === 0}
                                  aria-label={`${
                                    t(current, "planificador.moveUp")
                                  }: ${element.nom}`}
                                  class="grid size-7 place-items-center rounded text-muted transition-colors hover:bg-surface hover:text-body disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                  <Icon name="arrow-up" class="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveElement(element.id, 1)}
                                  disabled={index === last}
                                  aria-label={`${
                                    t(current, "planificador.moveDown")
                                  }: ${element.nom}`}
                                  class="grid size-7 place-items-center rounded text-muted transition-colors hover:bg-surface hover:text-body disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                  <Icon name="arrow-down" class="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeElement(element.id)}
                                  aria-label={`${
                                    t(current, "planificador.remove")
                                  }: ${element.nom}`}
                                  class="grid size-7 place-items-center rounded text-danger transition-colors hover:bg-danger-soft"
                                >
                                  <Icon name="trash" class="size-3.5" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                </section>
              )}

              {creating.value && (
                <section aria-labelledby="route-geometries-title">
                  <div class="flex items-center justify-between gap-3">
                    <h3
                      id="route-geometries-title"
                      class="text-xs font-semibold tracking-[0.06em] text-muted uppercase"
                    >
                      {t(current, "planificador.geometries")}
                    </h3>
                    <span class="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">
                      {drawnGeometries.value.length}
                    </span>
                  </div>

                  {drawnGeometries.value.length === 0
                    ? (
                      <p class="mt-3 rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                        {t(current, "planificador.geometriesEmpty")}
                      </p>
                    )
                    : (
                      <ol class="mt-3 grid gap-2">
                        {drawnGeometries.value.map((geometry, index) => (
                          <li
                            key={`${geometry.type}-${index}`}
                            class="flex items-center gap-2 rounded-md border border-line bg-surface-2/60 px-2.5 py-2"
                          >
                            <span class="w-4 shrink-0 text-center font-mono text-[0.6875rem] text-muted-2">
                              {index + 1}
                            </span>
                            <Icon
                              name="map"
                              class="size-3.5 shrink-0 text-muted"
                            />
                            <p class="min-w-0 flex-1 truncate text-sm font-medium text-strong">
                              {geometry.type}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeDrawnGeometry(index)}
                              aria-label={`${
                                t(current, "planificador.removeGeometry")
                              }: ${geometry.type}`}
                              class="grid size-7 shrink-0 place-items-center rounded text-danger transition-colors hover:bg-danger-soft"
                            >
                              <Icon name="trash" class="size-3.5" />
                            </button>
                          </li>
                        ))}
                      </ol>
                    )}
                </section>
              )}

              {creating.value && (
                <section aria-labelledby="available-elements-title">
                  <div class="flex items-center justify-between gap-3">
                    <h3
                      id="available-elements-title"
                      class="text-xs font-semibold tracking-[0.06em] text-muted uppercase"
                    >
                      {t(current, "planificador.availableElements")}
                    </h3>
                    <span class="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">
                      {availableElements.length}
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
                      onInput={(event) =>
                        searchQuery.value = event.currentTarget.value}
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
                    : availableElements.length === 0
                    ? (
                      <p class="mt-3 rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                        {t(current, "planificador.noResults")}
                      </p>
                    )
                    : (
                      <ul
                        class="mt-3 grid gap-2"
                        aria-label={t(
                          current,
                          "planificador.availableElements",
                        )}
                      >
                        {availableElements.map((element) => {
                          const style = styleForCategory(element.categoria);
                          const selected = isSelected(element.id);
                          const viewing = activeElementId.value === element.id;
                          return (
                            <li
                              key={element.id}
                              class="flex items-stretch gap-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => addElement(element)}
                                disabled={selected}
                                aria-label={`${
                                  selected
                                    ? t(current, "planificador.added")
                                    : t(current, "planificador.add")
                                }: ${element.nom}`}
                                class={`flex min-w-0 flex-1 items-start gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors ${
                                  selected
                                    ? "cursor-default border-line bg-surface-2/40 opacity-60"
                                    : "border-line bg-surface-2/60 hover:border-brand/40 hover:bg-surface-2"
                                }`}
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
                                <span class="mt-0.5 shrink-0 text-muted-2">
                                  <Icon
                                    name={selected ? "check" : "plus"}
                                    class="size-4"
                                  />
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => viewElementOnMap(element)}
                                aria-label={`${
                                  t(
                                    current,
                                    "planificador.viewOnMap",
                                  )
                                }: ${element.nom}`}
                                title={t(current, "planificador.viewOnMap")}
                                class={`grid w-10 shrink-0 place-items-center rounded-md border transition-colors ${
                                  viewing
                                    ? "border-brand/50 bg-brand-soft text-brand-ink"
                                    : "border-line bg-surface-2/60 text-muted hover:border-brand/40 hover:bg-surface-2 hover:text-brand-ink"
                                }`}
                              >
                                <Icon name="eye" class="size-4" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                </section>
              )}

              {!creating.value && (
                <>
                  <section class="rounded-lg border border-brand/30 bg-brand-soft/50 p-4">
                    <p class="text-xs leading-relaxed text-muted">
                      {t(current, "planificador.startRouteHint")}
                    </p>
                    <ActionButton
                      type="button"
                      variant="primary"
                      icon="plus"
                      onClick={startCreation}
                      class="mt-3 w-full"
                    >
                      {t(current, "planificador.newRoute")}
                    </ActionButton>
                  </section>

                  <section
                    aria-labelledby="saved-routes-title"
                    class="shrink-0 border-t border-line pt-4"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <h2
                        id="saved-routes-title"
                        class="text-xs font-semibold tracking-wide text-muted uppercase"
                      >
                        {t(current, "planificador.savedRoutes")}
                      </h2>
                      {productes.value.length > 0 && (
                        <span class="text-[0.6875rem] text-muted-2">
                          {productes.value.length}
                        </span>
                      )}
                    </div>

                    {routesError.value && (
                      <p class="mt-2 rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                        {routesError.value}
                      </p>
                    )}

                    {productes.value.length === 0
                      ? (
                        <p class="mt-3 rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-muted">
                          {t(current, "planificador.savedRoutesEmpty")}
                        </p>
                      )
                      : (
                        <ul class="mt-3 grid gap-2">
                          {productes.value.map((producte) => {
                            const active = activeRouteId.value === producte.id;
                            const busy = loadingRouteId.value === producte.id;
                            return (
                              <li key={producte.id}>
                                <div class="flex items-stretch gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openSavedRoute(producte)}
                                    disabled={busy}
                                    class={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors disabled:cursor-wait disabled:opacity-60 ${
                                      active
                                        ? "border-brand/50 bg-brand-soft text-brand-ink"
                                        : "border-line bg-surface-2/60 hover:border-brand/40 hover:bg-surface-2"
                                    }`}
                                  >
                                    <span class="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-surface text-muted">
                                      <Icon name="map" class="size-3.5" />
                                    </span>
                                    <span class="min-w-0 flex-1">
                                      <span
                                        class="block truncate text-sm font-medium text-strong"
                                        title={producte.nom}
                                      >
                                        {producte.nom}
                                      </span>
                                      <span class="mt-0.5 block text-[0.6875rem] text-muted-2">
                                        {producte.categoriaProducte ?? "ruta"}
                                      </span>
                                    </span>
                                  </button>
                                  <a
                                    href={`/producte/${producte.id}`}
                                    title={t(
                                      current,
                                      "planificador.viewPublicPage",
                                    )}
                                    aria-label={t(
                                      current,
                                      "planificador.viewPublicPage",
                                    )}
                                    class="grid w-10 shrink-0 place-items-center rounded-md border border-line bg-surface-2/60 text-muted transition-colors hover:border-brand/40 hover:bg-surface-2 hover:text-brand-ink"
                                  >
                                    <Icon name="external" class="size-4" />
                                  </a>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                  </section>

                  {activeRouteId.value !== null && (
                    <ActionButton
                      type="button"
                      variant="primary"
                      icon="edit"
                      onClick={() => void startEditingActiveRoute()}
                      loading={loadingRouteId.value === activeRouteId.value}
                      class="w-full"
                    >
                      {t(current, "planificador.editRoute")}
                    </ActionButton>
                  )}
                </>
              )}
            </div>
          </div>

          {creating.value && (
            <div class="shrink-0 border-t border-line bg-surface p-4">
              <div class="grid grid-cols-2 gap-2">
                <ActionButton
                  type="button"
                  variant="secondary"
                  onClick={cancelCreation}
                  class="w-full"
                >
                  {t(current, "action.cancel")}
                </ActionButton>
                <ActionButton
                  type="submit"
                  variant="primary"
                  icon="check"
                  loading={saving.value}
                  class="w-full"
                >
                  {editingRouteId.value !== null
                    ? t(current, "planificador.saveChanges")
                    : t(current, "planificador.save")}
                </ActionButton>
              </div>
              <p class="mt-2 text-center text-[0.6875rem] text-muted-2">
                {t(current, "planificador.saveHint")}
              </p>
            </div>
          )}
        </form>
      </aside>

      <section class="relative min-h-0 flex-1 overflow-hidden bg-surface-2">
        {sidebarCollapsed.value && (
          <button
            type="button"
            onClick={() => (sidebarCollapsed.value = false)}
            title={t(current, "planificador.expandSidebar")}
            aria-label={t(current, "planificador.expandSidebar")}
            class="absolute top-3 right-3 z-[600] inline-flex items-center gap-2 rounded-md border border-brand bg-brand px-3 py-2 text-sm font-semibold text-brand-contrast shadow-card transition-colors hover:bg-brand-strong"
          >
            <Icon name="arrow-up" class="size-4 rotate-90" />
            <span class="hidden sm:inline">
              {t(current, "planificador.expandSidebar")}
            </span>
          </button>
        )}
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
          {drawnGeometries.value.length > 0 && (
            <p class="mt-0.5 font-mono text-[0.6875rem] text-muted">
              {drawnGeometries.value.length} geometries ·{" "}
              {drawnGeometries.value.map((geometry) => geometry.type).join(", ")}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
