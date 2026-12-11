// src/db/schema.ts
// Definició de les taules de PostgreSQL mitjançant Drizzle ORM.
// Aquest fitxer és la "font de veritat" de l'estructura de la base de dades.

import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { elements } from "./schema-sig.ts";

/**
 * Taula `apps`: les aplicacions que el dashboard gestiona.
 *
 * Camps:
 * - id:         identificador únic, autoincremental
 * - name:       nom de l'aplicació (per exemple "Facturació")
 * - slug:       identificador curt per URL (per exemple "facturacio.nexus.cat")
 * - status:     estat actual (active, pending, inactive, degraded)
 * - type:       tipus d'app (internal, client, api)
 * - createdAt:  data de creació (s'omple automàticament)
 * - updatedAt:  data de l'última modificació (s'omple automàticament)
 */
export const apps = pgTable("apps", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  type: varchar("type", { length: 50 }).notNull().default("internal"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Taula `usuaris`: els usuaris que tenen accés al dashboard.
 *
 * Camps:
 * - id:         identificador únic, autoincremental
 * - name:       nom complet de l'usuari
 * - email:      adreça de correu (única)
 * - role:       rol dins l'ecosistema (admin, editor, viewer, auditor)
 * - status:     estat del compte (active, invited, suspended)
 * - createdAt:  data de creació (s'omple automàticament)
 * - updatedAt:  data de l'última modificació (s'omple automàticament)
 */
export const usuaris = pgTable("usuaris", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  role: varchar("role", { length: 50 }).notNull().default("viewer"),
  status: varchar("status", { length: 50 }).notNull().default("invited"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Taula `fonts_dades`: registre de les fonts de dades externes que utilitza
 * l'ecosistema (SIG, web de viatges, recerca, etc.).
 *
 * Camps:
 * - id:          identificador únic, autoincremental
 * - nom:         nom de la font (per exemple "OpenStreetMap (OSM)")
 * - url:         adreça web principal de la font
 * - tipus_dades: tipus de dades que ofereix (hidrografia, límits, etc.)
 * - territori:   àmbit territorial cobert
 * - llicencia:   condicions d'ús o llicència
 * - prioritat:   preferència d'ús (Alta, Mitjana, Baixa)
 * - notes:       observacions addicionals
 * - createdAt:   data de creació (s'omple automàticament)
 * - updatedAt:   data de l'última modificació (s'omple automàticament)
 */
export const fontsDades = pgTable("fonts_dades", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  url: text("url").notNull(),
  tipusDades: text("tipus_dades").notNull(),
  territori: text("territori").notNull(),
  llicencia: text("llicencia"),
  prioritat: text("prioritat").notNull().default("Mitjana"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * Taula `productes`: els "paquets" de la Web de Viatges.
 *
 * A diferència dels elements geogràfics, són entitats de negoci amb preu,
 * durada i categoria pròpia. Poden apuntar a un element geogràfic principal.
 */
export const productes = pgTable(
  "productes",
  {
    id: serial("id").primaryKey(),
    nom: text("nom").notNull(),
    descripcio: text("descripcio"),
    preu: numeric("preu", { precision: 10, scale: 2 }),
    durada: integer("durada"),
    categoriaProducte: varchar("categoria_producte", { length: 50 }),
    /**
     * Geometries de la ruta en WKT. Permet múltiples traçats (una línia per
     * al camí, un polígon per a una zona, un punt per a una parada...).
     * `geometriaPrincipalId` es manté per compatibilitat amb dades antigues.
     */
    geometries: jsonb("geometries").notNull().default([]).$type<string[]>(),
    geometriaPrincipalId: integer("geometria_principal_id").references(
      () => elements.id,
      { onDelete: "set null" },
    ),
    /**
     * Zona principal a la qual pertany el producte. És un element de
     * categoria `zona`; s'usa per agrupar les rutes a la web pública.
     */
    zonaId: integer("zona_id").references(() => elements.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => {
    return {
      geometriaPrincipalIdIdx: index(
        "productes_geometria_principal_id_idx",
      ).on(table.geometriaPrincipalId),
      zonaIdIdx: index("productes_zona_id_idx").on(table.zonaId),
      categoriaProducteIdx: index("productes_categoria_producte_idx").on(
        table.categoriaProducte,
      ),
    };
  },
);

/**
 * Taula `relacions`: associació ordenada entre un producte i els elements
 * geogràfics que en formen part, amb un rol descriptiu opcional.
 */
export const relacions = pgTable(
  "relacions",
  {
    id: serial("id").primaryKey(),
    producteId: integer("producte_id").notNull().references(
      () => productes.id,
      { onDelete: "cascade" },
    ),
    elementId: integer("element_id").notNull().references(() => elements.id, {
      onDelete: "cascade",
    }),
    ordre: integer("ordre").notNull().default(0),
    rol: text("rol"),
  },
  (table) => {
    return {
      producteIdIdx: index("relacions_producte_id_idx").on(table.producteId),
      elementIdIdx: index("relacions_element_id_idx").on(table.elementId),
    };
  },
);

/**
 * Taula `imatges`: galeria d'imatges associada a un element.
 *
 * Cada element pot tenir diverses imatges. La imatge principal de l'element
 * es guarda també a `elements.imatge_principal_url` per poder mostrar-la
 * ràpidament als llistats, mentre que `es_principal` indica quina imatge de
 * la galeria actua com a portada.
 */
export const imatges = pgTable(
  "imatges",
  {
    id: serial("id").primaryKey(),
    elementId: integer("element_id").notNull().references(() => elements.id, {
      onDelete: "cascade",
    }),
    url: text("url").notNull(),
    titol: text("titol"),
    esPrincipal: boolean("es_principal").notNull().default(false),
    ordre: integer("ordre").notNull().default(0),
    creatEl: timestamp("creat_el").notNull().defaultNow(),
  },
  (table) => {
    return {
      elementIdIdx: index("imatges_element_id_idx").on(table.elementId),
    };
  },
);

/**
 * Taula `disponibilitats`: calendari de places i preus per producte.
 *
 * Cada fila representa un dia concret d'un producte amb el nombre de places
 * que queden lliures i, opcionalment, un preu especial per a aquell dia.
 */
export const disponibilitats = pgTable(
  "disponibilitats",
  {
    id: serial("id").primaryKey(),
    producteId: integer("producte_id").notNull().references(
      () => productes.id,
      { onDelete: "cascade" },
    ),
    data: date("data").notNull(),
    placesDisponibles: integer("places_disponibles").notNull().default(0),
    preuEspecial: numeric("preu_especial", { precision: 10, scale: 2 }),
  },
  (table) => {
    return {
      producteIdIdx: index("disponibilitats_producte_id_idx").on(
        table.producteId,
      ),
    };
  },
);

// Tipus TypeScript derivats de l'esquema (per tenir autocompletat al codi)
export type App = typeof apps.$inferSelect;
export type NewApp = typeof apps.$inferInsert;
export type Usuari = typeof usuaris.$inferSelect;
export type NewUsuari = typeof usuaris.$inferInsert;
export type FontDada = typeof fontsDades.$inferSelect;
export type NewFontDada = typeof fontsDades.$inferInsert;
export type Producte = typeof productes.$inferSelect;
export type NewProducte = typeof productes.$inferInsert;
export type Relacio = typeof relacions.$inferSelect;
export type NewRelacio = typeof relacions.$inferInsert;
export type Imatge = typeof imatges.$inferSelect;
export type NewImatge = typeof imatges.$inferInsert;
export type Disponibilitat = typeof disponibilitats.$inferSelect;
export type NewDisponibilitat = typeof disponibilitats.$inferInsert;
