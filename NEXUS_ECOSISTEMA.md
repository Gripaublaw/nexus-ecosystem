# 🌐 ECOSISTEMA DIGITAL NEXUS: CONTRACTE D'ARQUITECTURA

**Versió:** 1.0
**Abast:** Obligatori per a qualsevol aplicació (App) que formi part de l'Ecosistema Digital Nexus.

## 1. Definició de l'Ecosistema
Nexus és un **Ecosistema Digital** de caràcter orgànic. La seva arquitectura es basa en una **federació d'aplicacions independents** que comparteixen protocols de comunicació i serveis comuns per generar sinèrgies, sense perdre la seva autonomia operativa.

## 2. Topologia de Components (Obligatori)
Cada App que formi part de Nexus ha de complir la següent topologia:
*   **Frontend Públic:** Aplicació independent (Fresh/Preact) per a l'usuari final.
*   **Frontend d'Administració:** Aplicació independent (Fresh/Preact) per a la gestió interna.
*   **Backend (API):** Servei independent (Hono) que exposa la lògica de negoci.
*   **Base de Dades:** Instància PostgreSQL independent (l'App és sobirana de les seves dades).
*   **Restricció:** Cap Frontend pot accedir directament a la Base de Dades. Tota comunicació es fa a través de l'API.

## 3. Protocols de Comunicació (Estàndards Oberts)
Per garantir la interoperabilitat, les Apps han d'implementar els següents estàndards:

*   **Identitat i Autenticació (SSO):** OpenID Connect (OIDC) sobre OAuth 2.0.
    *   L'IdP central de Nexus emetrà tokens JWT (ID Token i Access Token).
    *   Cada App actuarà com a Relying Party (Client).
*   **Intercanvi d'Esdeveniments (Event Bus):** CloudEvents (per a l'estructura del missatge) i AsyncAPI (per a la definició del contracte).
    *   Les Apps publiquen i consumeixen esdeveniments asíncrons.
*   **Consultes Síncrones (API de Federació):** GraphQL Federation (recomanat) o REST centralitzat (mínim viable).
    *   Cada App exposa el seu propi "subgraph" o endpoint. Un Gateway uneix els esquemes.

## 4. Estàndards de Desenvolupament (Obligatori)
*   **Frontend:** Preact + Fresh 2. Formularis no controlats. Internacionalització (i18n).
*   **Backend:** Hono + Drizzle ORM. Variables d'entorn centralitzades a `config.ts`.
*   **Seguretat:** Tots els endpoints protegits amb validació de JWT (OIDC).

## 5. El Rol del SIG (Projecte de Suport a Desenvolupar)
El SIG (Sistema d'Informació Geogràfica) és una **App de Suport** dins de l'ecosistema Nexus, no una infraestructura preexistent. La seva funció és proporcionar serveis geoespacials comuns a la resta d'Apps.

*   **Naturalesa:** És un projecte a desenvolupar, subjecte als mateixos estàndards de topologia i protocols que la resta d'Apps.
*   **Funcions previstes:**
    *   Cartografia base i gestió de capes.
    *   Càlcul de geometries complexes (conques, carenes, etc.).
    *   Importació massiva de dades de fonts externes (ICGC, OSM, IGN, etc.).
    *   Exportació de plantilles (GeoJSON, KML) per a les altres Apps.
*   **Relació amb les Apps:** Les Apps consumeixen els serveis del SIG a través de l'API de Federació. El SIG no defineix l'esquema de la BD de les Apps; només proporciona les dades geoespacials que aquestes necessitin.

## 6. Capa de Pagaments (Opcional, regulada)
*   **Pagaments Fiduciaris:** Passarel·la externa (Stripe, etc.).
*   **Token Nexus (Futur):** Servei independent que exposa una API estàndard per a la gestió de carteres i transaccions. Cap App gestiona claus privades dels usuaris.

## 7. Governança i Evolució
*   Qualsevol canvi en aquest contracte requereix una avaluació arquitectònica global.
*   S'aplicarà el patró *Strangler Fig* per a la migració progressiva de components.

---

**Aquest document és el que has de desar com a `NEXUS_ECOSISTEMA.md`.
