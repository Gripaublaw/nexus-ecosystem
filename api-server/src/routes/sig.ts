// src/routes/sig.ts
// Rutes API per gestionar les dades del SIG (taules `capes` i `elements`).

import { Hono } from "hono";
import { and, asc, eq, isNull, type SQL, sql } from "drizzle-orm";
import { db } from "../db/client.ts";
import { capes, elements } from "../db/schema-sig.ts";
import { imatges, productes } from "../db/schema.ts";
import { generateCodiPublic } from "../lib/codi-public.ts";

const app = new Hono();

// Llegeix un camp del cos acceptant tant camelCase com snake_case.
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

const MAX_INT4 = 2_147_483_647;
const MAX_CATEGORIA_LENGTH = 50;
const MAX_CODI_PUBLIC_LENGTH = 8;
const DEFAULT_ELEMENTS_LIMIT = 50;
const MAX_ELEMENTS_LIMIT = 200;

function isValidDbId(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= MAX_INT4;
}

// Converteix un paràmetre de ruta/query a un ID vàlid, o retorna null.
function parseId(value: string): number | null {
  if (value.trim() === "") return null;
  const id = Number(value);
  return isValidDbId(id) ? id : null;
}

// Converteix un valor opcional del cos a un ID enter (o null).
function parseOptionalId(
  value: unknown,
): { ok: true; value: number | null | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (value === null) return { ok: true, value: null };

  if (typeof value === "number") {
    return isValidDbId(value) ? { ok: true, value } : { ok: false };
  }

  if (typeof value === "string") {
    const id = parseId(value);
    return id === null ? { ok: false } : { ok: true, value: id };
  }

  return { ok: false };
}

// Converteix un valor opcional del cos a un booleà.
function parseOptionalBoolean(
  value: unknown,
): { ok: true; value: boolean | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value === "boolean") return { ok: true, value };
  return { ok: false };
}

// Converteix un valor opcional del cos a un enter no negatiu.
function parseOptionalOrdre(
  value: unknown,
): { ok: true; value: number | undefined } | { ok: false } {
  if (value === undefined) return { ok: true, value: undefined };

  const num = typeof value === "string" && value.trim() !== ""
    ? Number(value)
    : value;

  if (
    typeof num === "number" && Number.isInteger(num) && num >= 0 &&
    num <= MAX_INT4
  ) {
    return { ok: true, value: num };
  }

  return { ok: false };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isOptionalText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || typeof value === "string";
}

function parseCodiPublic(
  value: unknown,
): { ok: true; value: string | null | undefined } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, value };
  if (typeof value !== "string") return { ok: false };

  const codi = value.trim() === "" ? null : value;
  if (codi !== null && codi.length > MAX_CODI_PUBLIC_LENGTH) {
    return { ok: false };
  }

  return { ok: true, value: codi };
}

function isPgErrorCode(err: unknown, code: string): boolean {
  return typeof err === "object" && err !== null && "code" in err &&
    (err as { code?: unknown }).code === code;
}

function isUniqueViolation(err: unknown): boolean {
  return isPgErrorCode(err, "23505") ||
    (err instanceof Error && err.message.includes("duplicate key"));
}

function isForeignKeyViolation(err: unknown): boolean {
  return isPgErrorCode(err, "23503") ||
    (err instanceof Error && err.message.includes("violates foreign key"));
}

function isInvalidGeometryError(err: unknown): boolean {
  return err instanceof Error && /invalid geometry|parse error/i.test(
    err.message,
  );
}

type QueryExecutor = Pick<typeof db, "select">;

// Comprova si assignar `pareId` com a pare de `elementId` crearia un cicle.
// Segueix la cadena de pares des del nou pare fins a l'arrel.
async function createsCycle(
  client: QueryExecutor,
  elementId: number,
  pareId: number,
): Promise<boolean> {
  const visited = new Set<number>();
  let current: number | null = pareId;

  while (current !== null) {
    if (current === elementId) return true;
    if (visited.has(current)) return false;
    visited.add(current);

    const [row] = await client
      .select({ pareId: elements.pareId })
      .from(elements)
      .where(eq(elements.id, current));

    if (!row) return false;
    current = row.pareId;
  }

  return false;
}

// GET /api/sig/capes — Llista totes les capes
app.get("/capes", async (c) => {
  const allCapes = await db.select().from(capes).orderBy(asc(capes.ordre));
  return c.json(allCapes);
});

// GET /api/sig/capes/:id — Obté una capa concreta
app.get("/capes/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [capa] = await db.select().from(capes).where(eq(capes.id, id));
  if (!capa) {
    return c.json({ error: "Capa no trobada" }, 404);
  }

  return c.json(capa);
});

// GET /api/sig/elements — Llista elements amb filtres combinables.
// Paginat per defecte (50 files, màxim 200) i sense geometria tret que
// s'enviï `incloure_geometria=true`.
app.get("/elements", async (c) => {
  const filters: SQL[] = [];

  const capaIdParam = c.req.query("capa_id");
  if (capaIdParam !== undefined) {
    if (capaIdParam.trim().toLowerCase() === "null") {
      filters.push(isNull(elements.capaId));
    } else {
      const capaId = parseId(capaIdParam);
      if (capaId === null) {
        return c.json({ error: "Paràmetre 'capa_id' invàlid" }, 400);
      }
      filters.push(eq(elements.capaId, capaId));
    }
  }

  const pareIdParam = c.req.query("pare_id");
  if (pareIdParam !== undefined) {
    if (pareIdParam.trim().toLowerCase() === "null") {
      filters.push(isNull(elements.pareId));
    } else {
      const pareId = parseId(pareIdParam);
      if (pareId === null) {
        return c.json({ error: "Paràmetre 'pare_id' invàlid" }, 400);
      }
      filters.push(eq(elements.pareId, pareId));
    }
  }

  const categoria = c.req.query("categoria");
  if (categoria !== undefined) {
    filters.push(eq(elements.categoria, categoria));
  }

  const limitParam = c.req.query("limit");
  const limit = limitParam === undefined
    ? DEFAULT_ELEMENTS_LIMIT
    : Number(limitParam);
  if (
    limitParam !== undefined &&
    (limitParam.trim() === "" || !Number.isInteger(limit) || limit < 1 ||
      limit > MAX_ELEMENTS_LIMIT)
  ) {
    return c.json(
      {
        error:
          `Paràmetre 'limit' invàlid (enter entre 1 i ${MAX_ELEMENTS_LIMIT})`,
      },
      400,
    );
  }

  const offsetParam = c.req.query("offset");
  const offset = offsetParam === undefined ? 0 : Number(offsetParam);
  if (
    offsetParam !== undefined &&
    (offsetParam.trim() === "" || !Number.isInteger(offset) || offset < 0)
  ) {
    return c.json(
      { error: "Paràmetre 'offset' invàlid (enter >= 0)" },
      400,
    );
  }

  const incloureGeometriaParam = c.req.query("incloure_geometria");
  let incloureGeometria = false;
  if (incloureGeometriaParam !== undefined) {
    const normalized = incloureGeometriaParam.trim().toLowerCase();
    if (normalized === "true" || normalized === "1") {
      incloureGeometria = true;
    } else if (normalized !== "false" && normalized !== "0") {
      return c.json(
        { error: "Paràmetre 'incloure_geometria' invàlid (true/false)" },
        400,
      );
    }
  }

  const elementColumns = {
    id: elements.id,
    capaId: elements.capaId,
    nom: elements.nom,
    descripcio: elements.descripcio,
    propietats: elements.propietats,
    estat: elements.estat,
    createdAt: elements.createdAt,
    updatedAt: elements.updatedAt,
    codiPublic: elements.codiPublic,
    pareId: elements.pareId,
    categoria: elements.categoria,
    article: elements.article,
    imatgePrincipalUrl: elements.imatgePrincipalUrl,
  };
  const columns = incloureGeometria
    ? {
      ...elementColumns,
      geometria: sql<string>`ST_AsText(${elements.geometria})`,
    }
    : elementColumns;

  const allElements = await db
    .select(columns)
    .from(elements)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(asc(elements.id))
    .limit(limit)
    .offset(offset);

  return c.json(allElements);
});

// GET /api/sig/elements/:id — Obté un element concret
app.get("/elements/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [element] = await db
    .select({
      id: elements.id,
      capaId: elements.capaId,
      nom: elements.nom,
      descripcio: elements.descripcio,
      geometria: sql<string>`ST_AsText(${elements.geometria})`,
      propietats: elements.propietats,
      estat: elements.estat,
      createdAt: elements.createdAt,
      updatedAt: elements.updatedAt,
      codiPublic: elements.codiPublic,
      pareId: elements.pareId,
      categoria: elements.categoria,
      article: elements.article,
      imatgePrincipalUrl: elements.imatgePrincipalUrl,
    })
    .from(elements)
    .where(eq(elements.id, id));

  if (!element) {
    return c.json({ error: "Element no trobat" }, 404);
  }

  return c.json(element);
});

// POST /api/sig/elements — Crea un element nou
app.post("/elements", async (c) => {
  const body = (await c.req.json().catch(() => null)) as
    | Record<string, unknown>
    | null;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const nom = readField(body, "nom");
  const geometria = readField(body, "geometria");
  const categoria = readField(body, "categoria");

  if (
    !isNonEmptyString(nom) ||
    !isNonEmptyString(geometria) ||
    !isNonEmptyString(categoria)
  ) {
    return c.json({
      error: "Els camps 'nom', 'geometria' i 'categoria' són obligatoris",
    }, 400);
  }

  if (categoria.length > MAX_CATEGORIA_LENGTH) {
    return c.json({
      error:
        `El camp 'categoria' ha de tenir com a màxim ${MAX_CATEGORIA_LENGTH} caràcters`,
    }, 400);
  }

  const capaIdParsed = parseOptionalId(
    readField(body, "capaId", "capa_id"),
  );
  if (!capaIdParsed.ok) {
    return c.json(
      { error: "El camp 'capaId' ha de ser un ID vàlid o null" },
      400,
    );
  }

  const pareIdParsed = parseOptionalId(
    readField(body, "pareId", "pare_id"),
  );
  if (!pareIdParsed.ok) {
    return c.json(
      { error: "El camp 'pareId' ha de ser un ID vàlid o null" },
      400,
    );
  }

  const codiPublicParsed = parseCodiPublic(
    readField(body, "codiPublic", "codi_public"),
  );
  if (!codiPublicParsed.ok) {
    return c.json({
      error:
        `El camp 'codiPublic' ha de ser un text de màxim ${MAX_CODI_PUBLIC_LENGTH} caràcters`,
    }, 400);
  }

  const values: typeof elements.$inferInsert = {
    nom,
    geometria,
    categoria,
  };

  if (capaIdParsed.value !== undefined) values.capaId = capaIdParsed.value;
  if (pareIdParsed.value !== undefined) values.pareId = pareIdParsed.value;

  const descripcio = readField(body, "descripcio");
  if (!isOptionalText(descripcio)) {
    return c.json({
      error: "El camp 'descripcio' ha de ser un text o null",
    }, 400);
  }
  if (descripcio !== undefined) {
    values.descripcio = descripcio;
  }

  const article = readField(body, "article");
  if (!isOptionalText(article)) {
    return c.json({
      error: "El camp 'article' ha de ser un text o null",
    }, 400);
  }
  if (article !== undefined) {
    values.article = article;
  }

  const imatgePrincipalUrl = readField(
    body,
    "imatgePrincipalUrl",
    "imatge_principal_url",
  );
  if (!isOptionalText(imatgePrincipalUrl)) {
    return c.json({
      error: "El camp 'imatgePrincipalUrl' ha de ser un text o null",
    }, 400);
  }
  if (imatgePrincipalUrl !== undefined) {
    values.imatgePrincipalUrl = imatgePrincipalUrl;
  }

  const propietats = readField(body, "propietats");
  if (propietats !== undefined) {
    if (propietats === null) {
      return c.json({ error: "El camp 'propietats' no pot ser null" }, 400);
    }
    values.propietats = propietats;
  }

  const estat = readField(body, "estat");
  if (estat !== undefined) {
    if (!isNonEmptyString(estat)) {
      return c.json({
        error: "El camp 'estat' ha de ser un text no buit",
      }, 400);
    }
    values.estat = estat;
  }

  try {
    const newElement = await db.transaction(async (tx) => {
      const codiPublic = codiPublicParsed.value
        ? codiPublicParsed.value
        : await generateCodiPublic({
          categoria,
          propietats: values.propietats,
          nom,
        }, tx);

      const [created] = await tx
        .insert(elements)
        .values({ ...values, codiPublic })
        .returning();

      return created;
    });

    return c.json(newElement, 201);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return c.json({
        error: "Ja existeix un element amb aquest codi públic",
      }, 409);
    }
    if (isForeignKeyViolation(err)) {
      return c.json({
        error: "La capa o el pare indicats no existeixen",
      }, 400);
    }
    if (isInvalidGeometryError(err)) {
      return c.json({ error: "La geometria no és vàlida" }, 400);
    }
    throw err;
  }
});

// PATCH /api/sig/elements/:id — Actualitza un element existent
app.patch("/elements/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const body = (await c.req.json().catch(() => null)) as
    | Record<string, unknown>
    | null;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const capaIdParsed = parseOptionalId(
    readField(body, "capaId", "capa_id"),
  );
  if (!capaIdParsed.ok) {
    return c.json(
      { error: "El camp 'capaId' ha de ser un ID vàlid o null" },
      400,
    );
  }

  const pareIdParsed = parseOptionalId(
    readField(body, "pareId", "pare_id"),
  );
  if (!pareIdParsed.ok) {
    return c.json(
      { error: "El camp 'pareId' ha de ser un ID vàlid o null" },
      400,
    );
  }

  const codiPublicParsed = parseCodiPublic(
    readField(body, "codiPublic", "codi_public"),
  );
  if (!codiPublicParsed.ok) {
    return c.json({
      error:
        `El camp 'codiPublic' ha de ser un text de màxim ${MAX_CODI_PUBLIC_LENGTH} caràcters`,
    }, 400);
  }

  const updates: Partial<typeof elements.$inferInsert> = {
    updatedAt: new Date(),
  };

  const nom = readField(body, "nom");
  if (nom !== undefined) {
    if (!isNonEmptyString(nom)) {
      return c.json({ error: "El camp 'nom' ha de ser un text no buit" }, 400);
    }
    updates.nom = nom;
  }

  const geometria = readField(body, "geometria");
  if (geometria !== undefined) {
    if (!isNonEmptyString(geometria)) {
      return c.json({
        error: "El camp 'geometria' ha de ser un text no buit",
      }, 400);
    }
    updates.geometria = geometria;
  }

  const categoria = readField(body, "categoria");
  if (categoria !== undefined) {
    if (!isNonEmptyString(categoria)) {
      return c.json({
        error: "El camp 'categoria' ha de ser un text no buit",
      }, 400);
    }
    if (categoria.length > MAX_CATEGORIA_LENGTH) {
      return c.json({
        error:
          `El camp 'categoria' ha de tenir com a màxim ${MAX_CATEGORIA_LENGTH} caràcters`,
      }, 400);
    }
    updates.categoria = categoria;
  }

  const descripcio = readField(body, "descripcio");
  if (descripcio !== undefined) {
    if (!isOptionalText(descripcio)) {
      return c.json({
        error: "El camp 'descripcio' ha de ser un text o null",
      }, 400);
    }
    updates.descripcio = descripcio;
  }

  const article = readField(body, "article");
  if (article !== undefined) {
    if (!isOptionalText(article)) {
      return c.json({
        error: "El camp 'article' ha de ser un text o null",
      }, 400);
    }
    updates.article = article;
  }

  const imatgePrincipalUrl = readField(
    body,
    "imatgePrincipalUrl",
    "imatge_principal_url",
  );
  if (imatgePrincipalUrl !== undefined) {
    if (!isOptionalText(imatgePrincipalUrl)) {
      return c.json({
        error: "El camp 'imatgePrincipalUrl' ha de ser un text o null",
      }, 400);
    }
    updates.imatgePrincipalUrl = imatgePrincipalUrl;
  }

  const propietats = readField(body, "propietats");
  if (propietats !== undefined) {
    if (propietats === null) {
      return c.json({ error: "El camp 'propietats' no pot ser null" }, 400);
    }
    updates.propietats = propietats;
  }

  const estat = readField(body, "estat");
  if (estat !== undefined) {
    if (!isNonEmptyString(estat)) {
      return c.json(
        { error: "El camp 'estat' ha de ser un text no buit" },
        400,
      );
    }
    updates.estat = estat;
  }

  if (capaIdParsed.value !== undefined) updates.capaId = capaIdParsed.value;
  if (pareIdParsed.value !== undefined) updates.pareId = pareIdParsed.value;

  try {
    // El lock evita que dues peticions concurrents creïn un cicle entre elles.
    const result = await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext('sig_elements_hierarchy'))`,
      );

      const [existing] = await tx
        .select({ id: elements.id, codiPublic: elements.codiPublic })
        .from(elements)
        .where(eq(elements.id, id));

      if (!existing) return { type: "not-found" } as const;

      // Un codi públic ja assignat no es pot sobreescriure.
      if (!existing.codiPublic && codiPublicParsed.value) {
        updates.codiPublic = codiPublicParsed.value;
      }

      if (pareIdParsed.value !== undefined && pareIdParsed.value !== null) {
        if (pareIdParsed.value === id) {
          return { type: "self-parent" } as const;
        }

        if (await createsCycle(tx, id, pareIdParsed.value)) {
          return { type: "cycle" } as const;
        }
      }

      const [updated] = await tx
        .update(elements)
        .set(updates)
        .where(eq(elements.id, id))
        .returning();

      if (!updated) return { type: "not-found" } as const;

      return { type: "ok", updated } as const;
    });

    if (result.type === "not-found") {
      return c.json({ error: "Element no trobat" }, 404);
    }
    if (result.type === "self-parent") {
      return c.json({
        error: "Un element no pot ser pare d'ell mateix",
      }, 400);
    }
    if (result.type === "cycle") {
      return c.json({
        error: "No es pot crear un cicle a la jerarquia d'elements",
      }, 400);
    }

    return c.json(result.updated);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return c.json({
        error: "Ja existeix un element amb aquest codi públic",
      }, 409);
    }
    if (isForeignKeyViolation(err)) {
      return c.json({
        error: "La capa o el pare indicats no existeixen",
      }, 400);
    }
    if (isInvalidGeometryError(err)) {
      return c.json({ error: "La geometria no és vàlida" }, 400);
    }
    throw err;
  }
});

// DELETE /api/sig/elements/:id — Esborra un element
// Els fills queden orfes (pare_id = NULL) gràcies a ON DELETE SET NULL.
// Si l'element és la geometria principal d'algun producte, els productes
// associats s'esborren també per evitar rutes òrfenes al Planificador.
app.delete("/elements/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  try {
    const result = await db.transaction(async (tx) => {
      const productesAssociats = await tx
        .select({ id: productes.id })
        .from(productes)
        .where(eq(productes.geometriaPrincipalId, id));

      if (productesAssociats.length > 0) {
        await tx
          .delete(productes)
          .where(eq(productes.geometriaPrincipalId, id));
      }

      const [deleted] = await tx
        .delete(elements)
        .where(eq(elements.id, id))
        .returning();

      return { deleted, productesEsborrats: productesAssociats.length };
    });

    if (!result.deleted) {
      return c.json({ error: "Element no trobat" }, 404);
    }

    return c.json({
      message: "Element esborrat",
      element: result.deleted,
      productesEsborrats: result.productesEsborrats,
    });
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      return c.json({
        error: "No es pot esborrar l'element perquè té referències",
      }, 409);
    }
    throw err;
  }
});

// GET /api/sig/elements/:id/imatges — Llista la galeria d'un element
app.get("/elements/:id/imatges", async (c) => {
  const elementId = parseId(c.req.param("id"));
  if (elementId === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [element] = await db
    .select({ id: elements.id })
    .from(elements)
    .where(eq(elements.id, elementId));
  if (!element) {
    return c.json({ error: "Element no trobat" }, 404);
  }

  const galeria = await db
    .select()
    .from(imatges)
    .where(eq(imatges.elementId, elementId))
    .orderBy(asc(imatges.ordre), asc(imatges.id));

  return c.json(galeria);
});

// POST /api/sig/elements/:id/imatges — Afegeix una imatge a la galeria
app.post("/elements/:id/imatges", async (c) => {
  const elementId = parseId(c.req.param("id"));
  if (elementId === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const body = (await c.req.json().catch(() => null)) as
    | Record<string, unknown>
    | null;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const url = readField(body, "url");
  if (!isNonEmptyString(url)) {
    return c.json({ error: "El camp 'url' és obligatori" }, 400);
  }

  const titol = readField(body, "titol");
  if (!isOptionalText(titol)) {
    return c.json({
      error: "El camp 'titol' ha de ser un text o null",
    }, 400);
  }

  const esPrincipalParsed = parseOptionalBoolean(
    readField(body, "esPrincipal", "es_principal"),
  );
  if (!esPrincipalParsed.ok) {
    return c.json({ error: "El camp 'esPrincipal' ha de ser un booleà" }, 400);
  }

  const ordreParsed = parseOptionalOrdre(readField(body, "ordre"));
  if (!ordreParsed.ok) {
    return c.json({
      error: "El camp 'ordre' ha de ser un enter no negatiu",
    }, 400);
  }

  const values: typeof imatges.$inferInsert = {
    elementId,
    url,
    esPrincipal: esPrincipalParsed.value ?? false,
    ordre: ordreParsed.value ?? 0,
  };
  if (titol !== undefined) values.titol = titol;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: elements.id })
        .from(elements)
        .where(eq(elements.id, elementId));
      if (!existing) return { type: "not-found" } as const;

      if (values.esPrincipal) {
        await tx
          .update(imatges)
          .set({ esPrincipal: false })
          .where(eq(imatges.elementId, elementId));
        await tx
          .update(elements)
          .set({ imatgePrincipalUrl: url, updatedAt: new Date() })
          .where(eq(elements.id, elementId));
      }

      const [imatge] = await tx.insert(imatges).values(values).returning();
      return { type: "ok", imatge } as const;
    });

    if (result.type === "not-found") {
      return c.json({ error: "Element no trobat" }, 404);
    }

    return c.json(result.imatge, 201);
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      return c.json({ error: "L'element indicat no existeix" }, 400);
    }
    throw err;
  }
});

// DELETE /api/sig/imatges/:id — Esborra una imatge de la galeria
app.delete("/imatges/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [imatge] = await tx
        .select()
        .from(imatges)
        .where(eq(imatges.id, id));
      if (!imatge) return { type: "not-found" } as const;

      await tx.delete(imatges).where(eq(imatges.id, id));

      const [element] = await tx
        .select({ imatgePrincipalUrl: elements.imatgePrincipalUrl })
        .from(elements)
        .where(eq(elements.id, imatge.elementId));

      if (element?.imatgePrincipalUrl === imatge.url) {
        const [next] = await tx
          .select({ url: imatges.url })
          .from(imatges)
          .where(eq(imatges.elementId, imatge.elementId))
          .orderBy(asc(imatges.ordre), asc(imatges.id))
          .limit(1);

        await tx
          .update(elements)
          .set({
            imatgePrincipalUrl: next?.url ?? null,
            updatedAt: new Date(),
          })
          .where(eq(elements.id, imatge.elementId));
      }

      return { type: "ok", imatge } as const;
    });

    if (result.type === "not-found") {
      return c.json({ error: "Imatge no trobada" }, 404);
    }

    return c.json({ message: "Imatge esborrada", imatge: result.imatge });
  } catch (err) {
    if (isForeignKeyViolation(err)) {
      return c.json({
        error: "No es pot esborrar la imatge perquè té referències",
      }, 409);
    }
    throw err;
  }
});

export default app;
