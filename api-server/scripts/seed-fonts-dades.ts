// scripts/seed-fonts-dades.ts
// Insereix les fonts de dades inicials de mostra de manera idempotent.
// Execució: deno task seed:fonts

import { eq } from "drizzle-orm";
import { db, queryClient } from "../src/db/client.ts";
import { fontsDades, type NewFontDada } from "../src/db/schema.ts";

const fonts: NewFontDada[] = [
  {
    nom: "OpenStreetMap (OSM)",
    url: "https://www.openstreetmap.org",
    tipusDades: "Hidrografia, límits, punts d'interès",
    territori: "Global",
    llicencia: "ODbL",
    prioritat: "Alta",
  },
  {
    nom: "IGN / Cartes.gouv.fr",
    url: "https://cartes.gouv.fr",
    tipusDades: "Topogràfic, límits, històric",
    territori: "França",
    llicencia: "Oberta",
    prioritat: "Alta",
  },
  {
    nom: "BRGM",
    url: "https://www.brgm.fr",
    tipusDades: "Geologia",
    territori: "França",
    llicencia: "Restringida",
    prioritat: "Mitjana",
  },
  {
    nom: "ICGC",
    url: "https://www.icgc.cat",
    tipusDades: "Límits, patrimoni, MDT",
    territori: "Catalunya",
    llicencia: "Oberta",
    prioritat: "Alta",
  },
  {
    nom: "INSEE / data.gouv.fr",
    url: "https://www.data.gouv.fr",
    tipusDades: "Límits administratius",
    territori: "França",
    llicencia: null,
    prioritat: "Mitjana",
    notes: "Llicència no especificada a la fitxa original.",
  },
];

let inserted = 0;
let skipped = 0;

try {
  for (const font of fonts) {
    const [existing] = await db
      .select({ id: fontsDades.id })
      .from(fontsDades)
      .where(eq(fontsDades.nom, font.nom));

    if (existing) {
      skipped += 1;
      continue;
    }

    await db.insert(fontsDades).values(font);
    inserted += 1;
  }

  console.log(
    `Fonts de dades: ${inserted} inserides, ${skipped} ja existien.`,
  );
} finally {
  await queryClient.end();
}
