# 🛠️ DIARI TÈCNIC DEL PROJECTE: ECOSISTEMA NEXUS

**Nota:** Aquest document és el resum executiu. La filosofia i les regles de l'ecosistema es defineixen a `NEXUS_ECOSISTEMA.md`. L'historial complet de fites és a `HISTORIAL_FITES.md`.

## 1. Estat Actual (Què funciona)
*   **API Central (Hono):** CRUD d'Elements, Productes, Relacions, Zones, Disponibilitats i Fonts. Paginació i filtres operatius. Codis públics de 8 dígits generats automàticament.
*   **Base de Dades (PostgreSQL):** Model fractal implementat (`elements` amb `pare_id` i `geometria` PostGIS). Taules `productes` amb JSONB `geometries` i `zona_id`. Taula `disponibilitats` operativa.
*   **Dashboard Viatges (Admin):** Ubicat a `/admin`. Planificador (mapa Leaflet, múltiples geometries, Snapshot/Rollback, esborrat individual, desplegable de zona carregat de l'API), taula d'Elements i taula de Fonts. Cada ruta crea automàticament un element `producte` enllaçat per `geometria_principal_id`.
*   **Web Pública (Provisional):** Ubicada a `/` i `/producte/[id]`. Targetes de productes i fitxes bàsiques.
*   **Preparació Cloudflare:** Variables d'entorn centralitzades a `config.ts`.

## 2. Decisions Tècniques Clau
*   Stack: Deno + Hono + Drizzle + PostgreSQL (PostGIS) / Fresh 2 + Preact + Tailwind.
*   Model de dades: Un sol motor (BD) i múltiples aplicacions que hi accedeixen via API.
*   Formularis: Sempre no controlats (skill `formularis-no-controlats`).
*   Rutes: Separació entre Dashboard (`/admin`) i Web Pública (`/`).

## 3. Properes Fites (Pendents)
*   [ ] **Completar la Fitxa Pública:** Integrar calendari (`disponibilitats`) i disseny visual.
*   [ ] **Web Mare:** Dissenyar la web pública principal i migrar-hi la part pública actual.
*   [ ] **Importació Massiva:** Scripts per importar dades de l'ICGC o OSM.
*   [ ] **SIG:** Construir el SIG com a projecte separat.
*   [ ] **Sistema de Reserves i Pagaments:** Integrar Stripe i el futur Token Nexus.

## 4. Protocols de Treball (Per a l'Agent)
*   **Lectura obligatòria:** Abans de començar, llegeix `NEXUS_ECOSISTEMA.md` i aquest `VISIO_PROJECTE.md`.
*   **Norma estricta:** No facis servir comandes de terminal per comprovar ports o engegar servidors. Només escriu codi i passa el `deno check`.
*   **Formularis:** Fes servir sempre el skill `formularis-no-controlats`.
*   **Actualització:** En acabar una fita, afegeix-la a `HISTORIAL_FITES.md` (no en aquest document).
