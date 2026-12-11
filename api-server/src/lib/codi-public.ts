// src/lib/codi-public.ts
// Generació del codi públic semàntic dels elements/productes.
//
// Format: 8 dígits.
//   [1]   categoria: 1 Zona, 2 Patrimoni, 3 Servei, 4 Producte
//   [2-3] subtipus (01 Castell, 02 Comarca, ...)
//   [4-8] comptador seqüencial dins de la categoria (00001...)
//
// Exemples: 20100001 (primer castell), 10200001 (primera comarca).

import { sql, type SQL } from "drizzle-orm";
import { elements } from "../db/schema-sig.ts";

export interface CodiPublicData {
  categoria?: string | null;
  categoriaProducte?: string | null;
  propietats?: unknown;
  nom?: string | null;
}

type CategoryKey = "zona" | "patrimoni" | "servei" | "producte";

interface SubtypeRule {
  pattern: RegExp;
  code: string;
}

interface CategoryConfig {
  prefix: string;
  defaultSubtype: string;
  subtypes: SubtypeRule[];
}

interface SqlExecutor {
  execute: (query: SQL) => unknown;
}

const CATEGORY_CONFIG: Record<CategoryKey, CategoryConfig> = {
  zona: {
    prefix: "1",
    defaultSubtype: "01",
    subtypes: [
      { pattern: /comarca/, code: "02" },
      { pattern: /municipi|municipio/, code: "03" },
      { pattern: /provincia/, code: "04" },
      { pattern: /pais|paisos/, code: "05" },
      { pattern: /conca|cuenca/, code: "06" },
      { pattern: /regio|region/, code: "07" },
      { pattern: /parc|natural/, code: "08" },
      { pattern: /zona|territori/, code: "01" },
    ],
  },
  patrimoni: {
    prefix: "2",
    defaultSubtype: "01",
    subtypes: [
      { pattern: /castell|castillo/, code: "01" },
      { pattern: /cala|cove/, code: "02" },
      { pattern: /esglesia|iglesia|ermita|monestir|monasterio/, code: "03" },
      { pattern: /museu|museo/, code: "04" },
      { pattern: /jaciment|yacimiento/, code: "05" },
      { pattern: /monument/, code: "06" },
      { pattern: /torre/, code: "07" },
      { pattern: /pont|puente/, code: "08" },
    ],
  },
  servei: {
    prefix: "3",
    defaultSubtype: "01",
    subtypes: [
      { pattern: /restaurant|restauracio/, code: "01" },
      { pattern: /hotel|hostal|allotjament|alojamiento/, code: "02" },
      { pattern: /lloguer|apartament|alquiler/, code: "03" },
      { pattern: /activitat|experiencia/, code: "04" },
      { pattern: /transport/, code: "05" },
      { pattern: /servei|servicio/, code: "01" },
    ],
  },
  producte: {
    prefix: "4",
    defaultSubtype: "01",
    subtypes: [
      { pattern: /ruta/, code: "01" },
      { pattern: /experiencia/, code: "02" },
      { pattern: /paquet/, code: "03" },
      { pattern: /producte|producto/, code: "01" },
    ],
  },
};

const PROPERTY_TYPE_KEYS = [
  "tipus",
  "tipus_zona",
  "tipusZona",
  "tipus_servei",
  "tipusServei",
  "subtipus",
  "tipus_element",
  "tipusElement",
  "categoria",
  "type",
  "kind",
];

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function resolveCategoryKey(categoria: string | null | undefined): CategoryKey {
  const value = normalize(categoria ?? "");
  if (value === "patrimoni" || value === "patrimonio") return "patrimoni";
  if (value === "servei" || value === "servicio") return "servei";
  if (value === "producte" || value === "producto") return "producte";
  return "zona";
}

function candidateValues(data: CodiPublicData): string[] {
  const values: string[] = [];
  if (isRecord(data.propietats)) {
    for (const key of PROPERTY_TYPE_KEYS) {
      const value = data.propietats[key];
      if (typeof value === "string" && value.trim() !== "") values.push(value);
    }
  }
  if (data.categoriaProducte) values.push(data.categoriaProducte);
  if (data.nom) values.push(data.nom);
  if (data.categoria) values.push(data.categoria);
  return values;
}

function resolveSubtype(category: CategoryKey, data: CodiPublicData): string {
  const config = CATEGORY_CONFIG[category];
  for (const candidate of candidateValues(data)) {
    const value = normalize(candidate);
    const rule = config.subtypes.find(({ pattern }) => pattern.test(value));
    if (rule) return rule.code;
  }
  return config.defaultSubtype;
}

export function composeCodiPublic(
  data: CodiPublicData,
  counter: number,
): string {
  if (!Number.isInteger(counter) || counter < 1 || counter > 99999) {
    throw new Error("El comptador del codi públic ha d'estar entre 1 i 99999");
  }

  const category = resolveCategoryKey(data.categoria);
  const config = CATEGORY_CONFIG[category];
  const subtype = resolveSubtype(category, data);
  const suffix = String(counter).padStart(5, "0");

  return `${config.prefix}${subtype}${suffix}`;
}

function rowCounter(result: unknown): number {
  const rows = result as Array<{ max_counter?: number | string | null }>;
  return Number(rows[0]?.max_counter ?? 0);
}

/**
 * Genera el següent codi públic dins de la categoria.
 *
 * S'ha de cridar dins d'una transacció: el lock d'assessor evita que dues
 * peticions concurrents calculin el mateix comptador.
 */
export async function generateCodiPublic(
  data: CodiPublicData,
  executor: SqlExecutor,
): Promise<string> {
  await executor.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext('elements_codi_public'))`,
  );

  const category = resolveCategoryKey(data.categoria);
  const prefix = CATEGORY_CONFIG[category].prefix;
  const pattern = `^${prefix}[0-9]{7}$`;

  const result = await executor.execute(
    sql`SELECT COALESCE(MAX(SUBSTRING(${elements.codiPublic} FROM 4 FOR 5)::int), 0) AS max_counter
        FROM ${elements}
        WHERE ${elements.codiPublic} ~ ${pattern}`,
  );

  const nextCounter = rowCounter(await result) + 1;
  return composeCodiPublic(data, nextCounter);
}
