CREATE TABLE IF NOT EXISTS "imatges" (
	"id" serial PRIMARY KEY NOT NULL,
	"element_id" integer NOT NULL,
	"url" text NOT NULL,
	"titol" text,
	"es_principal" boolean DEFAULT false NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	"creat_el" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "imatges" ADD CONSTRAINT "imatges_element_id_elements_id_fk" FOREIGN KEY ("element_id") REFERENCES "public"."elements"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "imatges_element_id_idx" ON "imatges" USING btree ("element_id");
--> statement-breakpoint
ALTER TABLE "elements" ADD COLUMN IF NOT EXISTS "imatge_principal_url" text;
--> statement-breakpoint
ALTER TABLE "productes" ADD COLUMN IF NOT EXISTS "geometries" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "disponibilitats" (
	"id" serial PRIMARY KEY NOT NULL,
	"producte_id" integer NOT NULL,
	"data" date NOT NULL,
	"places_disponibles" integer DEFAULT 0 NOT NULL,
	"preu_especial" numeric(10, 2)
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "disponibilitats" ADD CONSTRAINT "disponibilitats_producte_id_productes_id_fk" FOREIGN KEY ("producte_id") REFERENCES "public"."productes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "disponibilitats_producte_id_idx" ON "disponibilitats" USING btree ("producte_id");
