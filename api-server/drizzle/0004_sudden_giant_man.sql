CREATE TABLE IF NOT EXISTS "productes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"descripcio" text,
	"preu" numeric(10, 2),
	"durada" integer,
	"categoria_producte" varchar(50),
	"geometria_principal_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "relacions" (
	"id" serial PRIMARY KEY NOT NULL,
	"producte_id" integer NOT NULL,
	"element_id" integer NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	"rol" text
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "productes" ADD CONSTRAINT "productes_geometria_principal_id_elements_id_fk" FOREIGN KEY ("geometria_principal_id") REFERENCES "public"."elements"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "relacions" ADD CONSTRAINT "relacions_producte_id_productes_id_fk" FOREIGN KEY ("producte_id") REFERENCES "public"."productes"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "relacions" ADD CONSTRAINT "relacions_element_id_elements_id_fk" FOREIGN KEY ("element_id") REFERENCES "public"."elements"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "productes_geometria_principal_id_idx" ON "productes" USING btree ("geometria_principal_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "productes_categoria_producte_idx" ON "productes" USING btree ("categoria_producte");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "relacions_producte_id_idx" ON "relacions" USING btree ("producte_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "relacions_element_id_idx" ON "relacions" USING btree ("element_id");