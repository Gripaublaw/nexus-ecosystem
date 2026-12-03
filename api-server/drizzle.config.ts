// drizzle.config.ts
// Configuració de Drizzle Kit: on és l'esquema, on es guarden les migracions,
// i com connectar-se a PostgreSQL.

import { defineConfig } from "drizzle-kit";
import { config } from "./src/config.ts";

export default defineConfig({
  schema: ["./src/db/schema.ts", "./src/db/schema-sig.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  tablesFilter: [
    "apps",
    "usuaris",
    "fonts_dades",
    "productes",
    "relacions",
    "disponibilitats",
    "regions",
    "capes",
    "elements",
    "imatges",
  ],
  dbCredentials: {
    url: config.DATABASE_URL,
  },
});
