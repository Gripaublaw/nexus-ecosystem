// src/main.ts
// Punt d'entrada del servidor Hono.
// Arrenca el servidor HTTP i munta totes les rutes de l'API.

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import appsRouter from "./routes/apps.ts";
import usuarisRouter from "./routes/usuaris.ts";
import sigRouter from "./routes/sig.ts";
import fontsDadesRouter from "./routes/fonts-dades.ts";
import productesRouter from "./routes/productes.ts";

const app = new Hono();

// Middleware: logging de peticions (útil per veure què arriba)
app.use("*", logger());

// Middleware: CORS (perquè el dashboard Fresh pugui cridar l'API)
app.use(
  "*",
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:5173",
      "http://localhost:8000",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

// Ruta arrel de l'API (útil per comprovar que el servidor funciona)
app.get("/", (c) => {
  return c.json({
    name: "Nexus API",
    version: "0.1.0",
    status: "ok",
  });
});

// Muntem els routers sota /api
app.route("/api/apps", appsRouter);
app.route("/api/usuaris", usuarisRouter);
app.route("/api/sig", sigRouter);
app.route("/api/fonts-dades", fontsDadesRouter);
app.route("/api/productes", productesRouter);

// Llegeix el port del .env
const port = Number(Deno.env.get("PORT") ?? "8000");

console.log(`🚀 Servidor Hono arrencant al port ${port}...`);
console.log(`📍 API: http://localhost:${port}`);
console.log(`📍 Apps: http://localhost:${port}/api/apps`);

// Arrenca el servidor
Deno.serve({ port }, app.fetch);
