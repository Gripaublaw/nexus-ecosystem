# VISIÓ DEL PROJECTE: Ecosistema Digital Nexus

## 1. Filosofia i Arquitectura General
*   **Un sol motor, múltiples aplicacions:** La base de dades `nexus` és el cervell central. Les diferents webs (viatges, recerca històrica, ambiental, xarxa social) són "vitrines" que llegeixen i escriuen a aquest mateix motor.
*   **El model fractal:** Tots els elements viuen a la taula `elements`. No hi ha taules separades per a castells, rius o comarques. Tots comparteixen una estructura de camps comuna (id, nom, categoria, geometria) i es relacionen mitjançant el camp `pare_id`.
*   **Separació de contextos:** El Dashboard Nexus és l'eina d'administració global (Apps, Usuaris, Connexions, Configuració). La **Web de Viatges** té el seu propi dashboard (`dashboard-viatges`), amb les eines d'Elements, Fonts i el futur Planificador.

## 2. El Rol del SIG (La Web Tècnica)
*   **El SIG és el proveïdor de veritat geogràfica:** És l'eina on es treballa amb precisió mil·limètrica (límits oficials, carenes, conques hidrogràfiques, MDT).
*   **Proveïdor de plantilles (Design System):** El SIG no només serveix per visualitzar dades, sinó que actuarà com a "fàbrica de plantilles". Des del SIG es podran exportar geometries perfectes (en format GeoJSON o KML) que el Dashboard de Viatges podrà importar per construir les seves rutes.
*   **Autonomia de la Web de Viatges:** Tot i que el SIG és més potent, el Dashboard de Viatges ha de tenir la seva pròpia eina de "Construcció" ràpida per dibuixar rutes simples i muntar productes sense necessitat d'anar al SIG.

## 3. Eines de Treball i Fluxos
*   **Importació de dades massives:** Ús de fonts com l'ICGC, OpenStreetMap (OSM) o l'IGN francès (cartes.gouv.fr) per bolcar dades de límits administratius i patrimoni de manera automàtica. Les dades concretes de cada ruta es faran a mà per garantir la qualitat.
*   **Registre de Fonts:** El `dashboard-viatges` ha de tenir un registre de les fonts de dades utilitzades, amb les seves etiquetes d'ús (ex: "Font per a hidrografia", "Font per a límits administratius") perquè el sistema pugui recomanar-les segons el projecte.
*   **Formularis no controlats:** Per evitar errors de rendiment a Preact, tots els formularis dels dashboards utilitzaran el skill `formularis-no-controlats`.

## 4. Fites assolides (Fins a la data)
*   [x] Base de dades `nexus` neta i segregada (esquema `public` per a la web, esquema `sig` per a dades massives).
*   [x] API Hono amb CRUD complet, paginació i validació de cicles.
*   [x] Dashboard Fresh 2 amb taula d'elements, formulari no controlat, mapa Leaflet interactiu i desplegable de relacions pare-fill.
*   [x] Creat el `dashboard-viatges` com a aplicació Fresh 2 separada (port 3000), amb sidebar propi d'Elements, Fonts i Planificador. S'hi han migrat les eines d'Elements i Fonts de dades, i el Dashboard Nexus s'ha netejat d'aquestes rutes.
*   [x] Codi públic estructurat (encara pendent d'automatitzar).

## 5. Idees Pendents / Properes Fites
*   [ ] Automatitzar el Codi Públic (generar l'ID de 8 dígits automàticament).
*   [ ] Afegir dibuix de polígons i línies al mapa de Leaflet (no només punts).
*   [ ] Crear l'apartat de "Construcció" (Workspace de rutes) al Dashboard de Viatges.
*   [ ] Construir el SIG com a web separada per generar les plantilles GeoJSON.
*   [ ] Desenvolupar el frontend de la web de viatges (la cara visible al client).
