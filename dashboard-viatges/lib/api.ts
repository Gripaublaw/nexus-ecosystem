/**
 * lib/api.ts — frontera única entre el dashboard de Viatges i l'API Hono.
 *
 * Totes les crides apunten al servidor compartit de Nexus a localhost:8000.
 */

const API_BASE = "http://localhost:8000";

export const ENDPOINTS = {
  elements: `${API_BASE}/api/sig/elements`,
  fontsDades: `${API_BASE}/api/fonts-dades`,
  productes: `${API_BASE}/api/productes`,
} as const;

/** Error de xarxa o HTTP, segur de mostrar en un bàner. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      headers: { "content-type": "application/json" },
      ...init,
    });
  } catch {
    throw new ApiError("NETWORK", 0);
  }
  if (!res.ok) {
    let message = `HTTP_${res.status}`;
    try {
      const body = await res.json();
      if (
        body && typeof body === "object" &&
        typeof (body as { error?: unknown }).error === "string"
      ) {
        message = (body as { error: string }).error;
      }
    } catch {
      message = `HTTP_${res.status}`;
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

/* ---------------------------------------------------------------- elements */

export const ELEMENTS_PAGE_SIZE = 50;

export interface ElementRow {
  id: number;
  nom: string;
  categoria: string;
  codiPublic: string | null;
  pareId: number | null;
  descripcio: string | null;
  article: string | null;
  imatgePrincipalUrl: string | null;
  propietats?: Record<string, unknown>;
}

export interface ElementDetail extends ElementRow {
  geometria: string;
}

export interface ElementInput {
  nom: string;
  categoria: string;
  codiPublic: string | null;
  pareId: number | null;
  geometria: string;
}

interface ApiElement {
  id: number;
  nom: string;
  categoria: string;
  codiPublic: string | null;
  pareId: number | null;
  descripcio: string | null;
  article: string | null;
  imatgePrincipalUrl: string | null;
  propietats?: Record<string, unknown> | null;
}

interface ApiElementDetail extends ApiElement {
  geometria: string;
}

function adaptElement(raw: ApiElement): ElementRow {
  return {
    id: raw.id,
    nom: raw.nom,
    categoria: raw.categoria,
    codiPublic: raw.codiPublic ?? null,
    pareId: raw.pareId ?? null,
    descripcio: raw.descripcio ?? null,
    article: raw.article ?? null,
    imatgePrincipalUrl: raw.imatgePrincipalUrl ?? null,
    propietats: raw.propietats ?? {},
  };
}

function adaptElementDetail(raw: ApiElementDetail): ElementDetail {
  return {
    ...adaptElement(raw),
    geometria: raw.geometria,
  };
}

export interface ElementListResult {
  rows: ElementRow[];
  hasMore: boolean;
}

export async function listElements(
  options: { page?: number; pageSize?: number; categoria?: string } = {},
): Promise<ElementListResult> {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(
    Math.max(1, Math.trunc(options.pageSize ?? ELEMENTS_PAGE_SIZE)),
    200,
  );

  const params = new URLSearchParams({
    limit: String(Math.min(pageSize + 1, 200)),
    offset: String((page - 1) * pageSize),
    incloure_geometria: "false",
  });
  if (options.categoria) params.set("categoria", options.categoria);

  const raw = await request<ApiElement[]>(
    `${ENDPOINTS.elements}?${params.toString()}`,
  );
  return {
    rows: raw.slice(0, pageSize).map(adaptElement),
    hasMore: raw.length > pageSize,
  };
}

export async function listElementsWithGeometry(
  limit = 200,
): Promise<ElementDetail[]> {
  const params = new URLSearchParams({
    limit: String(limit),
    incloure_geometria: "true",
  });
  const raw = await request<ApiElementDetail[]>(
    `${ENDPOINTS.elements}?${params.toString()}`,
  );
  return raw.map(adaptElementDetail);
}

export async function listAllElements(): Promise<ElementRow[]> {
  const pageSize = 200;
  const rows: ElementRow[] = [];
  for (let offset = 0;; offset += pageSize) {
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: String(offset),
      incloure_geometria: "false",
    });
    const raw = await request<ApiElement[]>(
      `${ENDPOINTS.elements}?${params.toString()}`,
    );
    rows.push(...raw.map(adaptElement));
    if (raw.length < pageSize) break;
  }
  return rows;
}

export async function getElement(id: number): Promise<ElementDetail> {
  const raw = await request<ApiElementDetail>(`${ENDPOINTS.elements}/${id}`);
  return adaptElementDetail(raw);
}

export async function getElementWithGeometry(
  id: number,
): Promise<ElementDetail> {
  const params = new URLSearchParams({ incloure_geometria: "true" });
  const raw = await request<ApiElementDetail>(
    `${ENDPOINTS.elements}/${id}?${params.toString()}`,
  );
  return adaptElementDetail(raw);
}

export async function createElement(input: ElementInput): Promise<ElementRow> {
  const raw = await request<ApiElement>(ENDPOINTS.elements, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return adaptElement(raw);
}

/** Crea una geometria dibuixada al Planificador (camps en snake_case). */
export interface GeometryElementInput {
  nom: string;
  geometria: string;
  categoria: string;
  codi_public: string | null;
}

export async function createGeometryElement(
  input: GeometryElementInput,
): Promise<ElementRow> {
  const raw = await request<ApiElement>(ENDPOINTS.elements, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return adaptElement(raw);
}

export async function updateElement(
  id: number,
  input: ElementInput,
): Promise<ElementRow> {
  const raw = await request<ApiElement>(`${ENDPOINTS.elements}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return adaptElement(raw);
}

export async function deleteElement(id: number): Promise<void> {
  await request<{ message: string; element: ApiElement }>(
    `${ENDPOINTS.elements}/${id}`,
    { method: "DELETE" },
  );
}

/* ----------------------------------------------------------------- imatges */

export interface ImatgeRow {
  id: number;
  elementId: number;
  url: string;
  titol: string | null;
  esPrincipal: boolean;
  ordre: number;
  creatEl: string;
}

export async function listImatges(elementId: number): Promise<ImatgeRow[]> {
  return await request<ImatgeRow[]>(
    `${ENDPOINTS.elements}/${elementId}/imatges`,
  );
}

/* --------------------------------------------------------------- productes */

export interface ProducteRelacio {
  id: number;
  producteId: number;
  elementId: number;
  ordre: number;
  rol: string | null;
}

export interface ProducteRow {
  id: number;
  nom: string;
  descripcio: string | null;
  article?: string | null;
  preu: string | null;
  durada: number | null;
  categoriaProducte: string | null;
  /** Array de geometries WKT de la ruta (línies, polígons, punts...). */
  geometries: string[];
  geometriaPrincipalId: number | null;
  /** Zona principal (element de categoria `zona`) a la qual pertany. */
  zonaId: number | null;
  createdAt: string;
  updatedAt: string;
  relacions?: ProducteRelacio[];
}

export interface ProducteRelacioInput {
  elementId: number;
  ordre?: number;
  rol?: string | null;
}

export interface ProducteInput {
  nom: string;
  descripcio?: string | null;
  preu?: string | number | null;
  durada?: number | null;
  categoriaProducte?: string | null;
  /** WKT de la geometria principal; l'API el converteix en un element. */
  geometria?: string | null;
  /** Array de geometries WKT de la ruta; substitueix el model d'una sola geometria. */
  geometries?: string[];
  geometriaPrincipalId?: number | null;
  /** Zona principal a la qual pertany el producte. */
  zonaId?: number | null;
  relacions?: ProducteRelacioInput[];
}

export async function listProductes(
  options: { zonaId?: number } = {},
): Promise<ProducteRow[]> {
  const params = new URLSearchParams();
  if (options.zonaId !== undefined) {
    params.set("zona_id", String(options.zonaId));
  }
  const query = params.toString();
  return await request<ProducteRow[]>(
    `${ENDPOINTS.productes}${query ? `?${query}` : ""}`,
  );
}

export async function getProducte(id: number): Promise<ProducteRow> {
  return await request<ProducteRow>(`${ENDPOINTS.productes}/${id}`);
}

export async function createProducte(
  input: ProducteInput,
): Promise<ProducteRow> {
  return await request<ProducteRow>(ENDPOINTS.productes, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateProducte(
  id: number,
  input: Partial<ProducteInput>,
): Promise<ProducteRow> {
  return await request<ProducteRow>(`${ENDPOINTS.productes}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteProducte(id: number): Promise<void> {
  await request<{ message: string; producte: ProducteRow }>(
    `${ENDPOINTS.productes}/${id}`,
    { method: "DELETE" },
  );
}

/* ------------------------------------------------------- fonts de dades */

export interface FontDadaRow {
  id: number;
  nom: string;
  url: string;
  tipusDades: string;
  territori: string;
  llicencia: string | null;
  prioritat: string;
  notes: string | null;
}

export interface FontDadaInput {
  nom: string;
  url: string;
  tipusDades: string;
  territori: string;
  llicencia: string | null;
  prioritat: string;
  notes: string | null;
}

export async function listFontsDades(): Promise<FontDadaRow[]> {
  return await request<FontDadaRow[]>(ENDPOINTS.fontsDades);
}

export async function createFontDada(
  input: FontDadaInput,
): Promise<FontDadaRow> {
  return await request<FontDadaRow>(ENDPOINTS.fontsDades, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateFontDada(
  id: number,
  input: FontDadaInput,
): Promise<FontDadaRow> {
  return await request<FontDadaRow>(`${ENDPOINTS.fontsDades}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteFontDada(id: number): Promise<void> {
  await request<{ message: string; font: FontDadaRow }>(
    `${ENDPOINTS.fontsDades}/${id}`,
    { method: "DELETE" },
  );
}

export function errorKey(err: unknown) {
  if (err instanceof ApiError && err.message === "NETWORK") {
    return "error.network" as const;
  }
  if (err instanceof ApiError) return "error.server" as const;
  return "error.unknown" as const;
}
