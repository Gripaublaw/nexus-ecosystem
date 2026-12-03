// src/db/client.ts
// Connexió a PostgreSQL via Drizzle ORM.
// Aquest fitxer s'importa des de qualsevol altre fitxer del projecte
// que necessiti accedir a la base de dades.

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { config } from "../config.ts";
import * as schema from "./schema.ts";
import * as schemaSig from "./schema-sig.ts";

// Llegeix la URL de connexió des de la configuració centralitzada.
const databaseUrl = config.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Falta la variable DATABASE_URL. Comprova el fitxer .env");
}

// Crea el client de PostgreSQL
const queryClient = postgres(databaseUrl);

// Crea l'objecte Drizzle amb tots els esquemes perquè pugui inferir tipus
// automàticament i habilitar consultes relacionals com `db.query.elements`.
export const db = drizzle(queryClient, {
  schema: { ...schema, ...schemaSig },
});

// Exporta també el client de postgres per si cal tancar la connexió
export { queryClient };
