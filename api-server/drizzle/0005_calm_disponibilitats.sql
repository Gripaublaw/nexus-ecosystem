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
