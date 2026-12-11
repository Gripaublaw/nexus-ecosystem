// src/routes/productes.ts
// Rutes API per gestionar els productes (paquets) i les seves relacions
// amb els elements geogràfics.

import { Hono } from "hono";
import type { Context } from "hono";
import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import {
  type NewProducte,
  type NewRelacio,
  productes,
  type Relacio,
  relacions,
} from "../db/schema.ts";
import { elements } from "../db/schema-sig.ts";
import { generateCodiPublic } from "../lib/codi-public.ts";

const app = new Hono();

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const MAX_INT4 = 2_147_483_647;
const MAX_CATEGORIA_LENGTH = 50;

function readField(
  body: Record<string, unknown>,
  ...keys: string[]
): unknown {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(body, key)) {
      return body[key];
    }
  }
  return undefined;
}

function parseId(value: string): number | null {
  if (value.trim() === "") return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= MAX_INT4 ? id : null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

const WKT_HEADER =
  /^(?:SRID=\d+;\s*)?(?:POINT|LINESTRING|POLYGON|MULTIPOINT|MULTILINESTRING|MULTIPOLYGON|GEOMETRYCOLLECTION)\s*(?:Z|M|ZM)?\s*\(/i;

function isValidWkt(value: string): boolean {
  return WKT_HEADER.test(value) && value.trimEnd().endsWith(")");
}

function requiredText(value: unknown): string | null {
  return isNonEmptyString(value) ? value.trim() : null;
}

function isPgErrorCode(err: unknown, code: string): boolean {
  return typeof err === "object" && err !== null && "code" in err &&
    (err as { code?: unknown }).code === code;
}

function isForeignKeyViolation(err: unknown): boolean {
  return isPgErrorCode(err, "23503") ||
    (err instanceof Error && err.message.includes("violates foreign key"));
}

function isInvalidGeometryError(err: unknown): boolean {
  return err instanceof Error &&
    /invalid geometry|parse error/i.test(err.message);
}

async function readBody(c: Context) {
  const body = (await c.req.json().catch(() => null)) as
    | Record<string, unknown>
    | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }
  return body;
}

function parseOptionalText(
  value: unknown,
): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "string") return { ok: false };
  const trimmed = value.trim();
  return { ok: true, value: trimmed === "" ? null : trimmed };
}

function parseOptionalPrice(
  value: unknown,
): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };

  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return { ok: false };
    return { ok: true, value: value.toFixed(2) };
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return { ok: true, value: null };
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0) return { ok: false };
    return { ok: true, value: trimmed };
  }

  return { ok: false };
}

function parseOptionalInteger(
  value: unknown,
): { ok: true; value: number | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };

  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 && value <= MAX_INT4
      ? { ok: true, value }
      : { ok: false };
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return { ok: true, value: null };
    const parsed = Number(trimmed);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= MAX_INT4
      ? { ok: true, value: parsed }
      : { ok: false };
  }

  return { ok: false };
}

function parseOptionalId(
  value: unknown,
): { ok: true; value: number | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };

  if (typeof value === "number") {
    return Number.isInteger(value) && value > 0 && value <= MAX_INT4
      ? { ok: true, value }
      : { ok: false };
  }

  if (typeof value === "string") {
    const id = parseId(value);
    return id === null ? { ok: false } : { ok: true, value: id };
  }

  return { ok: false };
}

interface RelacioInput {
  elementId: number;
  ordre: number;
  rol: string | null;
}

function parseGeometries(
  value: unknown,
): { ok: true; value: string[] | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: [] };
  if (!Array.isArray(value)) return { ok: false };

  const parsed: string[] = [];
  for (const item of value) {
    if (!isNonEmptyString(item)) return { ok: false };
    const wkt = item.trim();
    if (!isValidWkt(wkt)) return { ok: false };
    parsed.push(wkt);
  }

  return { ok: true, value: parsed };
}

function parseRelacions(
  value: unknown,
): { ok: true; value: RelacioInput[] | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: [] };
  if (!Array.isArray(value)) return { ok: false };

  const parsed: RelacioInput[] = [];
  for (const [index, item] of value.entries()) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false };
    }
    const record = item as Record<string, unknown>;

    const elementId = parseOptionalId(
      readField(record, "elementId", "element_id"),
    );
    if (
      !elementId.ok || elementId.value === undefined || elementId.value === null
    ) {
      return { ok: false };
    }

    const ordre = parseOptionalInteger(readField(record, "ordre"));
    if (!ordre.ok) return { ok: false };

    const rol = parseOptionalText(readField(record, "rol"));
    if (!rol.ok) return { ok: false };

    parsed.push({
      elementId: elementId.value,
      ordre: ordre.value ?? index,
      rol: rol.value ?? null,
    });
  }

  return { ok: true, value: parsed };
}

function buildRelacions(
  producteId: number,
  input: RelacioInput[],
): NewRelacio[] {
  return input.map((relacio) => ({
    producteId,
    elementId: relacio.elementId,
    ordre: relacio.ordre,
    rol: relacio.rol,
  }));
}

/**
 * Tria una geometria per a l'element `producte` associat a la ruta.
 *
 * Prioritat: geometria solta, primera geometria del JSONB, primera relació.
 * Si la ruta encara no té cap traçat, s'usa `POINT EMPTY` perquè l'element
 * existeixi igualment a la llista d'Elements.
 */
async function resolveProductElementGeometry(
  tx: Tx,
  options: {
    geometria?: string | null;
    geometries?: string[];
    relacions: RelacioInput[];
  },
): Promise<string> {
  if (options.geometria) return options.geometria;
  if (options.geometries && options.geometries.length > 0) {
    return options.geometries[0];
  }

  if (options.relacions.length > 0) {
    const [row] = await tx
      .select({
        geometria: sql<string | null>`ST_AsText(${elements.geometria})`,
      })
      .from(elements)
      .where(eq(elements.id, options.relacions[0].elementId));

    if (row?.geometria) return row.geometria;
  }

  return "POINT EMPTY";
}

async function createProductElement(
  tx: Tx,
  options: {
    nom: string;
    categoriaProducte?: string | null;
    geometria?: string | null;
    geometries?: string[];
    relacions: RelacioInput[];
  },
): Promise<number> {
  const geometria = await resolveProductElementGeometry(tx, options);
  const codiPublic = await generateCodiPublic({
    categoria: "producte",
    categoriaProducte: options.categoriaProducte,
    nom: options.nom,
  }, tx);

  const [element] = await tx
    .insert(elements)
    .values({
      nom: options.nom,
      geometria,
      categoria: "producte",
      codiPublic,
    })
    .returning({ id: elements.id });

  return element.id;
}

async function findProducteWithRelacions(id: number) {
  const [producte] = await db.select().from(productes).where(
    eq(productes.id, id),
  );
  if (!producte) return null;

  const files = await db
    .select()
    .from(relacions)
    .where(eq(relacions.producteId, id))
    .orderBy(asc(relacions.ordre), asc(relacions.id));

  return { ...producte, relacions: files };
}

// GET /api/productes — Llista els productes amb contingut real.
// S'exclouen els noms buits o "Nova Ruta" i els productes sense cap relació
// ni geometria principal, per no mostrar esborranys de proves al Planificador.
app.get("/", async (c) => {
  const zonaIdParam = c.req.query("zona_id");
  let zonaId: number | null = null;
  if (zonaIdParam !== undefined) {
    zonaId = parseId(zonaIdParam);
    if (zonaId === null) {
      return c.json({ error: "Paràmetre 'zona_id' invàlid" }, 400);
    }
  }

  const conditions = [
    sql`trim(${productes.nom}) <> ''`,
    sql`lower(trim(${productes.nom})) <> 'nova ruta'`,
    or(
      isNotNull(productes.geometriaPrincipalId),
      isNotNull(productes.zonaId),
      sql`jsonb_array_length(${productes.geometries}) > 0`,
      sql`exists (
        select 1 from ${relacions}
        where ${relacions.producteId} = ${productes.id}
      )`,
    ),
  ];
  if (zonaId !== null) {
    conditions.push(eq(productes.zonaId, zonaId));
  }

  const rows = await db
    .select()
    .from(productes)
    .where(and(...conditions))
    .orderBy(asc(productes.id));

  return c.json(rows);
});

// GET /api/productes/:id — Obté un producte amb les seves relacions
app.get("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const producte = await findProducteWithRelacions(id);
  if (!producte) {
    return c.json({ error: "Producte no trobat" }, 404);
  }

  return c.json(producte);
});

// POST /api/productes — Crea un producte i, opcionalment, les relacions
app.post("/", async (c) => {
  const body = await readBody(c);
  if (!body) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const nom = requiredText(readField(body, "nom"));
  if (!nom) {
    return c.json({ error: "El camp 'nom' és obligatori" }, 400);
  }

  const categoriaProducteValue = parseOptionalText(
    readField(body, "categoriaProducte", "categoria_producte"),
  );
  if (!categoriaProducteValue.ok) {
    return c.json({
      error: "El camp 'categoria_producte' ha de ser text o null",
    }, 400);
  }
  if (
    categoriaProducteValue.value &&
    categoriaProducteValue.value.length > MAX_CATEGORIA_LENGTH
  ) {
    return c.json({
      error:
        `El camp 'categoria_producte' ha de tenir com a màxim ${MAX_CATEGORIA_LENGTH} caràcters`,
    }, 400);
  }

  const descripcio = parseOptionalText(readField(body, "descripcio"));
  if (!descripcio.ok) {
    return c.json({
      error: "El camp 'descripcio' ha de ser text o null",
    }, 400);
  }

  const preu = parseOptionalPrice(readField(body, "preu"));
  if (!preu.ok) {
    return c.json({
      error: "El camp 'preu' ha de ser un número positiu o null",
    }, 400);
  }

  const durada = parseOptionalInteger(readField(body, "durada"));
  if (!durada.ok) {
    return c.json({
      error: "El camp 'durada' ha de ser un enter positiu o null",
    }, 400);
  }

  const geometriaPrincipalId = parseOptionalId(
    readField(body, "geometriaPrincipalId", "geometria_principal_id"),
  );
  if (!geometriaPrincipalId.ok) {
    return c.json({
      error: "El camp 'geometria_principal_id' ha de ser un ID vàlid o null",
    }, 400);
  }

  const zonaId = parseOptionalId(readField(body, "zonaId", "zona_id"));
  if (!zonaId.ok) {
    return c.json({
      error: "El camp 'zona_id' ha de ser un ID vàlid o null",
    }, 400);
  }

  const geometria = parseOptionalText(readField(body, "geometria"));
  if (!geometria.ok) {
    return c.json({
      error: "El camp 'geometria' ha de ser un WKT o null",
    }, 400);
  }

  const geometries = parseGeometries(readField(body, "geometries"));
  if (!geometries.ok) {
    return c.json({
      error: "El camp 'geometries' ha de ser una llista de WKT",
    }, 400);
  }

  const relacionsParsed = parseRelacions(readField(body, "relacions"));
  if (!relacionsParsed.ok) {
    return c.json({
      error: "El camp 'relacions' ha de ser una llista vàlida",
    }, 400);
  }

  const values: NewProducte = { nom };
  if (descripcio.value !== undefined) values.descripcio = descripcio.value;
  if (preu.value !== undefined) values.preu = preu.value;
  if (durada.value !== undefined) values.durada = durada.value;
  if (categoriaProducteValue.value !== undefined) {
    values.categoriaProducte = categoriaProducteValue.value;
  }
  if (geometriaPrincipalId.value !== undefined) {
    values.geometriaPrincipalId = geometriaPrincipalId.value;
  }
  if (zonaId.value !== undefined) {
    values.zonaId = zonaId.value;
  }
  if (geometries.value !== undefined) {
    values.geometries = geometries.value;
  }

  try {
    const created = await db.transaction(async (tx) => {
      const relacionsInput = relacionsParsed.value ?? [];
      let productValues: NewProducte = values;

      if ((productValues.geometriaPrincipalId ?? null) === null) {
        const elementId = await createProductElement(tx, {
          nom,
          categoriaProducte: values.categoriaProducte,
          geometria: geometria.value,
          geometries: geometries.value,
          relacions: relacionsInput,
        });

        productValues = {
          ...values,
          geometriaPrincipalId: elementId,
        };
      }

      const [producte] = await tx
        .insert(productes)
        .values(productValues)
        .returning();

      let files: Relacio[] = [];
      if (relacionsInput.length > 0) {
        files = await tx
          .insert(relacions)
          .values(buildRelacions(producte.id, relacionsInput))
          .returning();
      }

      return { ...producte, relacions: files };
    });

    return c.json(created, 201);
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      return c.json({
        error:
          "La geometria principal o algun dels elements relacionats no existeix",
      }, 400);
    }
    if (isInvalidGeometryError(err)) {
      return c.json({ error: "La geometria no és vàlida" }, 400);
    }
    throw err;
  }
});

// PATCH /api/productes/:id — Actualitza un producte i les seves relacions
app.patch("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const body = await readBody(c);
  if (!body) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const updates: Partial<NewProducte> = { updatedAt: new Date() };

  const nomValue = readField(body, "nom");
  if (nomValue !== undefined) {
    const nom = requiredText(nomValue);
    if (!nom) {
      return c.json({ error: "El camp 'nom' ha de ser un text no buit" }, 400);
    }
    updates.nom = nom;
  }

  const categoriaProducteValue = parseOptionalText(
    readField(body, "categoriaProducte", "categoria_producte"),
  );
  if (!categoriaProducteValue.ok) {
    return c.json({
      error: "El camp 'categoria_producte' ha de ser text o null",
    }, 400);
  }
  if (
    categoriaProducteValue.value &&
    categoriaProducteValue.value.length > MAX_CATEGORIA_LENGTH
  ) {
    return c.json({
      error:
        `El camp 'categoria_producte' ha de tenir com a màxim ${MAX_CATEGORIA_LENGTH} caràcters`,
    }, 400);
  }
  if (categoriaProducteValue.value !== undefined) {
    updates.categoriaProducte = categoriaProducteValue.value;
  }

  const descripcio = parseOptionalText(readField(body, "descripcio"));
  if (!descripcio.ok) {
    return c.json({
      error: "El camp 'descripcio' ha de ser text o null",
    }, 400);
  }
  if (descripcio.value !== undefined) updates.descripcio = descripcio.value;

  const preu = parseOptionalPrice(readField(body, "preu"));
  if (!preu.ok) {
    return c.json({
      error: "El camp 'preu' ha de ser un número positiu o null",
    }, 400);
  }
  if (preu.value !== undefined) updates.preu = preu.value;

  const durada = parseOptionalInteger(readField(body, "durada"));
  if (!durada.ok) {
    return c.json({
      error: "El camp 'durada' ha de ser un enter positiu o null",
    }, 400);
  }
  if (durada.value !== undefined) updates.durada = durada.value;

  const geometriaPrincipalId = parseOptionalId(
    readField(body, "geometriaPrincipalId", "geometria_principal_id"),
  );
  if (!geometriaPrincipalId.ok) {
    return c.json({
      error: "El camp 'geometria_principal_id' ha de ser un ID vàlid o null",
    }, 400);
  }
  if (geometriaPrincipalId.value !== undefined) {
    updates.geometriaPrincipalId = geometriaPrincipalId.value;
  }

  const zonaId = parseOptionalId(readField(body, "zonaId", "zona_id"));
  if (!zonaId.ok) {
    return c.json({
      error: "El camp 'zona_id' ha de ser un ID vàlid o null",
    }, 400);
  }
  if (zonaId.value !== undefined) {
    updates.zonaId = zonaId.value;
  }

  const geometries = parseGeometries(readField(body, "geometries"));
  if (!geometries.ok) {
    return c.json({
      error: "El camp 'geometries' ha de ser una llista de WKT",
    }, 400);
  }
  if (geometries.value !== undefined) {
    updates.geometries = geometries.value;
  }

  const relacionsParsed = parseRelacions(readField(body, "relacions"));
  if (!relacionsParsed.ok) {
    return c.json({
      error: "El camp 'relacions' ha de ser una llista vàlida",
    }, 400);
  }

  try {
    const updated = await db.transaction(async (tx) => {
      let [producte] = await tx
        .update(productes)
        .set(updates)
        .where(eq(productes.id, id))
        .returning();

      if (!producte) return null;

      const finalGeometries = geometries.value !== undefined
        ? geometries.value
        : producte.geometries ?? [];

      if (producte.geometriaPrincipalId === null) {
        let geometryRelacions = relacionsParsed.value;
        if (geometryRelacions === undefined) {
          const existing = await tx
            .select()
            .from(relacions)
            .where(eq(relacions.producteId, id))
            .orderBy(asc(relacions.ordre), asc(relacions.id));
          geometryRelacions = existing.map((relacio) => ({
            elementId: relacio.elementId,
            ordre: relacio.ordre,
            rol: relacio.rol,
          }));
        }

        const elementId = await createProductElement(tx, {
          nom: producte.nom,
          categoriaProducte: producte.categoriaProducte,
          geometries: finalGeometries,
          relacions: geometryRelacions,
        });

        producte = (await tx
          .update(productes)
          .set({ geometriaPrincipalId: elementId })
          .where(eq(productes.id, id))
          .returning())[0];
      }

      let files: Relacio[];
      if (relacionsParsed.value !== undefined) {
        await tx.delete(relacions).where(eq(relacions.producteId, id));
        files = relacionsParsed.value.length > 0
          ? await tx
            .insert(relacions)
            .values(buildRelacions(id, relacionsParsed.value))
            .returning()
          : [];
      } else {
        files = await tx
          .select()
          .from(relacions)
          .where(eq(relacions.producteId, id))
          .orderBy(asc(relacions.ordre), asc(relacions.id));
      }

      return { ...producte, relacions: files };
    });

    if (!updated) {
      return c.json({ error: "Producte no trobat" }, 404);
    }

    return c.json(updated);
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      return c.json({
        error:
          "La geometria principal o algun dels elements relacionats no existeix",
      }, 400);
    }
    throw err;
  }
});

// DELETE /api/productes/:id — Esborra un producte i les seves relacions
app.delete("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [deleted] = await db
    .delete(productes)
    .where(eq(productes.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: "Producte no trobat" }, 404);
  }

  return c.json({ message: "Producte esborrat", producte: deleted });
});

export default app;
