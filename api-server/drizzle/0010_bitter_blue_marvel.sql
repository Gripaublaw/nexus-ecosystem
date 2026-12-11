ALTER TABLE "productes" ADD COLUMN IF NOT EXISTS "zona_id" integer;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "productes" ADD CONSTRAINT "productes_zona_id_elements_id_fk" FOREIGN KEY ("zona_id") REFERENCES "public"."elements"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "productes_zona_id_idx" ON "productes" USING btree ("zona_id");
