// src/config.ts
// Punt únic d'accés a les variables d'entorn de l'API.
//
// IMPORTANT (migració a Cloudflare Workers, 2027): quan es migri a Cloudflare
// Workers, aquest fitxer s'haurà de modificar perquè llegeixi les variables de
// l'objecte `env` del Worker en lloc de `Deno.env`. La resta del codi no ha de
// canviar: continua important `config` des d'aquí.

const DEFAULT_DATABASE_URL =
  "postgresql://nexus:nexus_dev_password@localhost:5432/nexus";
const DEFAULT_PORT = 8000;
const DEFAULT_CORS_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:8000",
];

function readEnv(key: string): string | undefined {
  return Deno.env.get(key);
}

function readPort(): number {
  const raw = readEnv("PORT");
  if (!raw) return DEFAULT_PORT;

  const port = Number(raw);
  return Number.isInteger(port) && port > 0 && port < 65536
    ? port
    : DEFAULT_PORT;
}

function readCorsOrigins(): string[] {
  const raw = readEnv("CORS_ORIGINS");
  if (!raw) return DEFAULT_CORS_ORIGINS;

  const origins = raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");

  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS;
}

function readDatabaseUrl(): string {
  const raw = readEnv("DATABASE_URL")?.trim();
  return raw ? raw : DEFAULT_DATABASE_URL;
}

export const config = {
  DATABASE_URL: readDatabaseUrl(),
  PORT: readPort(),
  CORS_ORIGINS: readCorsOrigins(),
} as const;
