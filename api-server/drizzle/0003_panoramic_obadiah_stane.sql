CREATE TABLE IF NOT EXISTS "fonts_dades" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"url" text NOT NULL,
	"tipus_dades" text NOT NULL,
	"territori" text NOT NULL,
	"llicencia" text,
	"prioritat" text DEFAULT 'Mitjana' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

