// src/routes/fonts-dades.ts
// Rutes API per gestionar el registre de fonts de dades externes.

import { Hono } from "hono";
import type { Context } from "hono";
import { asc, eq } from "drizzle-orm";
import { db } from "../db/client.ts";
import { fontsDades, type NewFontDada } from "../db/schema.ts";

const app = new Hono();

const MAX_INT4 = 2_147_483_647;
const DEFAULT_PRIORITY = "Mitjana";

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

function requiredText(value: unknown): string | null {
  return isNonEmptyString(value) ? value.trim() : null;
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

function parsePriority(value: unknown): string | null {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_PRIORITY;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? DEFAULT_PRIORITY : trimmed;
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

// GET /api/fonts-dades — Llista totes les fonts de dades
app.get("/", async (c) => {
  const rows = await db.select().from(fontsDades).orderBy(asc(fontsDades.id));
  return c.json(rows);
});

// GET /api/fonts-dades/:id — Obté una font concreta
app.get("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [row] = await db.select().from(fontsDades).where(
    eq(fontsDades.id, id),
  );
  if (!row) {
    return c.json({ error: "Font de dades no trobada" }, 404);
  }

  return c.json(row);
});

// POST /api/fonts-dades — Crea una font de dades nova
app.post("/", async (c) => {
  const body = await readBody(c);
  if (!body) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const nom = requiredText(readField(body, "nom"));
  const url = requiredText(readField(body, "url"));
  const tipusDades = requiredText(
    readField(body, "tipusDades", "tipus_dades"),
  );
  const territori = requiredText(readField(body, "territori"));

  if (!nom || !url || !tipusDades || !territori) {
    return c.json({
      error:
        "Els camps 'nom', 'url', 'tipusDades' i 'territori' són obligatoris",
    }, 400);
  }

  const llicencia = parseOptionalText(readField(body, "llicencia"));
  if (!llicencia.ok) {
    return c.json({ error: "El camp 'llicencia' ha de ser text o null" }, 400);
  }

  const notes = parseOptionalText(readField(body, "notes"));
  if (!notes.ok) {
    return c.json({ error: "El camp 'notes' ha de ser text o null" }, 400);
  }

  const prioritat = parsePriority(readField(body, "prioritat"));
  if (prioritat === null) {
    return c.json({ error: "El camp 'prioritat' ha de ser text" }, 400);
  }

  const values: NewFontDada = {
    nom,
    url,
    tipusDades,
    territori,
    prioritat,
  };
  if (llicencia.value !== undefined) values.llicencia = llicencia.value;
  if (notes.value !== undefined) values.notes = notes.value;

  const [created] = await db.insert(fontsDades).values(values).returning();
  return c.json(created, 201);
});

// PATCH /api/fonts-dades/:id — Actualitza una font existent
app.patch("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const body = await readBody(c);
  if (!body) {
    return c.json({ error: "Cos de la petició invàlid" }, 400);
  }

  const updates: Partial<NewFontDada> = { updatedAt: new Date() };

  const requiredFields = [
    ["nom", readField(body, "nom")],
    ["url", readField(body, "url")],
    ["tipusDades", readField(body, "tipusDades", "tipus_dades")],
    ["territori", readField(body, "territori")],
  ] as const;

  for (const [field, value] of requiredFields) {
    if (value === undefined) continue;
    const text = requiredText(value);
    if (!text) {
      return c.json({
        error: `El camp '${field}' ha de ser un text no buit`,
      }, 400);
    }
    updates[field] = text;
  }

  const llicencia = parseOptionalText(readField(body, "llicencia"));
  if (!llicencia.ok) {
    return c.json({ error: "El camp 'llicencia' ha de ser text o null" }, 400);
  }
  if (llicencia.value !== undefined) updates.llicencia = llicencia.value;

  const notes = parseOptionalText(readField(body, "notes"));
  if (!notes.ok) {
    return c.json({ error: "El camp 'notes' ha de ser text o null" }, 400);
  }
  if (notes.value !== undefined) updates.notes = notes.value;

  const prioritatValue = readField(body, "prioritat");
  if (prioritatValue !== undefined) {
    const prioritat = parsePriority(prioritatValue);
    if (prioritat === null) {
      return c.json({ error: "El camp 'prioritat' ha de ser text" }, 400);
    }
    updates.prioritat = prioritat;
  }

  const [updated] = await db
    .update(fontsDades)
    .set(updates)
    .where(eq(fontsDades.id, id))
    .returning();

  if (!updated) {
    return c.json({ error: "Font de dades no trobada" }, 404);
  }

  return c.json(updated);
});

// DELETE /api/fonts-dades/:id — Esborra una font de dades
app.delete("/:id", async (c) => {
  const id = parseId(c.req.param("id"));
  if (id === null) {
    return c.json({ error: "ID invàlid" }, 400);
  }

  const [deleted] = await db
    .delete(fontsDades)
    .where(eq(fontsDades.id, id))
    .returning();

  if (!deleted) {
    return c.json({ error: "Font de dades no trobada" }, 404);
  }

  return c.json({ message: "Font de dades esborrada", font: deleted });
});

export default app;
