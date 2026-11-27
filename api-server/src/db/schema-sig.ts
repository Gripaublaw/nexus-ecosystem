// src/db/schema-sig.ts
// Definició de les taules del SIG (Sistema d'Informació Geogràfica).
// Aquest fitxer és la "font de veritat" de l'estructura de les dades geogràfiques.

import {
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

// El tipus `geometry` de Drizzle (0.36) només admet punts i ignora el tipus
// i el SRID indicats a la configuració. Definim tipus personalitzats per
// generar correctament columnes PostGIS amb SRID 4326.
// Important: el nom del subtipus ha de coincidir exactament amb el que retorna
// `format_type()` de PostgreSQL ("Geometry"/"Polygon", sense espai). Si es
// canvia a minúscules, drizzle-kit detecta un fals canvi de tipus i proposa
// truncar la taula.
const geometryPolygon = customType<{ data: string; driverData: string }>({
  dataType() {
    return "geometry(Polygon,4326)";
  },
});

const geometryGeneric = customType<{ data: string; driverData: string }>({
  dataType() {
    return "geometry(Geometry,4326)";
  },
});

/**
 * Taula `regions`: el catàleg global de regions (les "caixes" de dades).
 * Cada regió té una bounding box i apunta a la base de dades on viuen les seves dades.
 */
export const regions = pgTable("regions", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  descripcio: text("descripcio"),
  databaseName: text("database_name").notNull(),
  bbox: geometryPolygon("bbox").notNull(),
  estat: text("estat").notNull().default("planificada"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Taula `capes`: defineix cada capa del mapa.
 * Cada capa té un nom, un tipus, un nivell de jerarquia i un color per pintar-la.
 */
export const capes = pgTable("capes", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  descripcio: text("descripcio"),
  tipus: text("tipus").notNull(), // "natural", "historic", "administratiu", "cultural", "col·laboratiu"
  nivell: integer("nivell").notNull().default(1), // 1 = fonamental, 2 = derivat, 3 = polític, 4 = cultural
  color: text("color"),
  ordre: integer("ordre").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/**
 * Taula `elements`: conté els elements geogràfics (punts, línies, polígons).
 * Model fractal: cada element pot tenir un pare (`pare_id`) i una categoria,
 * i pot pertànyer o no a una capa (`capa_id` opcional).
 */
export const elements = pgTable(
  "elements",
  {
    id: serial("id").primaryKey(),
    capaId: integer("capa_id").references(() => capes.id),
    nom: text("nom").notNull(),
    descripcio: text("descripcio"),
    geometria: geometryGeneric("geometria").notNull(),
    propietats: jsonb("propietats").notNull().default({}),
    estat: text("estat").notNull().default("oficial"), // "oficial", "pendent", "aprovat", "rebutjat"
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    codiPublic: varchar("codi_public", { length: 8 }),
    pareId: integer("pare_id").references((): AnyPgColumn => elements.id, {
      onDelete: "set null",
    }),
    categoria: varchar("categoria", { length: 50 }).notNull(),
    article: text("article"),
    imatgePrincipalUrl: text("imatge_principal_url"),
  },
  (table) => {
    return {
      capaIdIdx: index("elements_capa_id_idx").on(table.capaId),
      idxElementsCategoria: index("idx_elements_categoria").on(table.categoria),
      idxElementsCodiPublic: index("idx_elements_codi_public").on(
        table.codiPublic,
      ),
      idxElementsPareId: index("idx_elements_pare_id").on(table.pareId),
      idxElementsPropietats: index("idx_elements_propietats").using(
        "gin",
        table.propietats,
      ),
      elementsCodiPublicKey: unique("elements_codi_public_key").on(
        table.codiPublic,
      ),
    };
  },
);

// Tipus TypeScript derivats de l'esquema (per tenir autocompletat al codi)
export type Regio = typeof regions.$inferSelect;
export type NewRegio = typeof regions.$inferInsert;
export type Capa = typeof capes.$inferSelect;
export type NewCapa = typeof capes.$inferInsert;
export type Element = typeof elements.$inferSelect;
export type NewElement = typeof elements.$inferInsert;
