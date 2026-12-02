// src/lib/codi-public.ts
// Generació del codi públic semàntic dels elements/productes.
//
// Format: 8 caràcters alfanumèrics sense guions.
//   [1]   categoria principal: P (producte), E (element), S (servei),
//         R (regió), C (capa)
//   [2-3] tipus específic en dues lletres (RU, CA, RE, CO...)
//   [4-8] identificador únic de 5 caràcters

import { eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { elements } from "../db/schema-sig.ts";

export interface CodiPublicData {
  categoria?: string | null;
  categoriaProducte?: string | null;
  propietats?: unknown;
  nom?: string | null;
}

const MAX_ATTEMPTS = 50;
const UNIQUE_LENGTH = 5;
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const TYPE_RULES: { pattern: RegExp; code: string }[] = [
  { pattern: /restaurant|restauraci/, code: "RE" },
  { pattern: /hotel|hostal|allotjament|alojamiento/, code: "HO" },
  { pattern: /lloguer|lloguer|apartament|apartamento|alquiler/, code: "LL" },
  { pattern: /castell|castillo/, code: "CA" },
  { pattern: /esglesia|iglesia|ermita|monestir|monasterio/, code: "ES" },
  { pattern: /museu|museo/, code: "MS" },
  { pattern: /ruta/, code: "RU" },
  { pattern: /comarca/, code: "CO" },
  { pattern: /municipi|municipio/, code: "MU" },
  { pattern: /conca|cuenca/, code: "CN" },
  { pattern: /provincia/, code: "PV" },
  { pattern: /pais/, code: "PS" },
  { pattern: /regio|region/, code: "RG" },
  { pattern: /zona/, code: "ZO" },
  { pattern: /capa/, code: "CP" },
  { pattern: /patrimoni|patrimonio|heritage/, code: "PA" },
  { pattern: /servei|servicio|service/, code: "SV" },
  { pattern: /producte|producto|product/, code: "PR" },
  { pattern: /element/, code: "EL" },
];

const PROPERTY_TYPE_KEYS = [
  "tipus",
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
    .toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function candidates(data: CodiPublicData): string[] {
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

function lettersFrom(value: string): string {
  const clean = normalize(value).replace(/[^a-z]/g, "");
  if (clean.length === 0) return "";
  return clean.slice(0, 2).toUpperCase().padEnd(2, "X");
}

export function prefixForCategoria(data: CodiPublicData): string {
  const categoria = normalize(data.categoria ?? "").trim();
  if (categoria === "producte") return "P";
  if (categoria === "servei") return "S";
  if (categoria === "regio") return "R";
  if (categoria === "capa") return "C";
  return "E";
}

export function tipusSpecificForData(data: CodiPublicData): string {
  for (const candidate of candidates(data)) {
    const normalized = normalize(candidate);
    const rule = TYPE_RULES.find(({ pattern }) => pattern.test(normalized));
    if (rule) return rule.code;
  }

  const fallback = lettersFrom(data.categoriaProducte ?? "") ||
    lettersFrom(data.categoria ?? "");
  return fallback || "GE";
}

export function composeCodiPublic(data: CodiPublicData, uniqueId: string): string {
  const prefix = prefixForCategoria(data);
  const tipus = tipusSpecificForData(data);
  const unique = uniqueId.toUpperCase().replace(/[^0-9A-Z]/g, "")
    .padStart(UNIQUE_LENGTH, "0")
    .slice(-UNIQUE_LENGTH);
  return `${prefix}${tipus}${unique}`;
}

function randomUniqueId(): string {
  const bytes = new Uint8Array(UNIQUE_LENGTH);
  crypto.getRandomValues(bytes);
  let id = "";
  for (const byte of bytes) {
    id += ALPHABET[byte % ALPHABET.length];
  }
  return id;
}

async function codiExists(codi: string): Promise<boolean> {
  const [row] = await db
    .select({ id: elements.id })
    .from(elements)
    .where(eq(elements.codiPublic, codi))
    .limit(1);
  return row !== undefined;
}

export async function generateCodiPublic(data: CodiPublicData): Promise<string> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const codi = composeCodiPublic(data, randomUniqueId());
    if (!(await codiExists(codi))) return codi;
  }

  throw new Error("No s'ha pogut generar un codi públic únic");
}
