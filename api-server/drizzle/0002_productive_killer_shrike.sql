CREATE TABLE IF NOT EXISTS "capes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"descripcio" text,
	"tipus" text NOT NULL,
	"nivell" integer DEFAULT 1 NOT NULL,
	"color" text,
	"ordre" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "elements" (
	"id" serial PRIMARY KEY NOT NULL,
	"capa_id" integer NOT NULL,
	"nom" text NOT NULL,
	"descripcio" text,
	"geometria" geometry(geometry, 4326) NOT NULL,
	"propietats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"estat" text DEFAULT 'oficial' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "regions" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"descripcio" text,
	"database_name" text NOT NULL,
	"bbox" geometry(polygon, 4326) NOT NULL,
	"estat" text DEFAULT 'planificada' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "elements" ADD CONSTRAINT "elements_capa_id_capes_id_fk" FOREIGN KEY ("capa_id") REFERENCES "public"."capes"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "elements_capa_id_idx" ON "elements" USING btree ("capa_id");