# VISIÓ DEL PROJECTE: Ecosistema Digital Nexus

## 1. Filosofia i Arquitectura General

- **Un sol motor, múltiples aplicacions:** La base de dades `nexus` és el
  cervell central. Les diferents webs (viatges, recerca històrica, ambiental,
  xarxa social) són "vitrines" que llegeixen i escriuen a aquest mateix motor.
- **El model fractal:** Tots els elements viuen a la taula `elements`. No hi ha
  taules separades per a castells, rius o comarques. Tots comparteixen una
  estructura de camps comuna (id, nom, categoria, geometria) i es relacionen
  mitjançant el camp `pare_id`.
- **Separació de contextos:** El Dashboard Nexus és l'eina d'administració
  global (Apps, Usuaris, Connexions, Configuració). La **Web de Viatges** té el
  seu propi dashboard (`dashboard-viatges`), amb les eines d'Elements, Fonts i
  el futur Planificador.

## 2. El Rol del SIG (La Web Tècnica)

- **El SIG és el proveïdor de veritat geogràfica:** És l'eina on es treballa amb
  precisió mil·limètrica (límits oficials, carenes, conques hidrogràfiques,
  MDT).
- **Proveïdor de plantilles (Design System):** El SIG no només serveix per
  visualitzar dades, sinó que actuarà com a "fàbrica de plantilles". Des del SIG
  es podran exportar geometries perfectes (en format GeoJSON o KML) que el
  Dashboard de Viatges podrà importar per construir les seves rutes.
- **Autonomia de la Web de Viatges:** Tot i que el SIG és més potent, el
  Dashboard de Viatges ha de tenir la seva pròpia eina de "Construcció" ràpida
  per dibuixar rutes simples i muntar productes sense necessitat d'anar al SIG.

## 3. Eines de Treball i Fluxos

- **Importació de dades massives:** Ús de fonts com l'ICGC, OpenStreetMap (OSM)
  o l'IGN francès (cartes.gouv.fr) per bolcar dades de límits administratius i
  patrimoni de manera automàtica. Les dades concretes de cada ruta es faran a mà
  per garantir la qualitat.
- **Registre de Fonts:** El `dashboard-viatges` ha de tenir un registre de les
  fonts de dades utilitzades, amb les seves etiquetes d'ús (ex: "Font per a
  hidrografia", "Font per a límits administratius") perquè el sistema pugui
  recomanar-les segons el projecte.
- **Formularis no controlats:** Per evitar errors de rendiment a Preact, tots
  els formularis dels dashboards utilitzaran el skill
  `formularis-no-controlats`.

## 4. Fites assolides (Fins a la data)

- [x] Base de dades `nexus` neta i segregada (esquema `public` per a la web,
      esquema `sig` per a dades massives).
- [x] API Hono amb CRUD complet, paginació i validació de cicles.
- [x] Dashboard Fresh 2 amb taula d'elements, formulari no controlat, mapa
      Leaflet interactiu i desplegable de relacions pare-fill.
- [x] Creat el `dashboard-viatges` com a aplicació Fresh 2 separada (port 3000),
      amb sidebar propi d'Elements, Fonts i Planificador. S'hi han migrat les
      eines d'Elements i Fonts de dades, i el Dashboard Nexus s'ha netejat
      d'aquestes rutes.
- [x] Codi públic estructurat (encara pendent d'automatitzar).
- [x] Fase 2 del Planificador completada: llista d'elements interactiva (afegir,
      treure i ordenar), dibuix de geometries i creació de productes amb
      relacions, preu i durada des del dashboard de viatges.
- [x] Planificador orgànic: mapa net per defecte (només OSM), pintat d'elements
      només en seleccionar-los, botó "Nova Ruta" per reiniciar l'estat i
      cercador per nom, codi públic o categoria.
- [x] UX del Planificador millorada: Enter ja no guarda des dels camps de text,
      "Nova Ruta" reinicia sense cridar l'API, la geometria es manté pintada
      després de guardar, secció "Rutes Guardades" per centrar el mapa en una
      ruta, botó d'ull per veure un element al mapa i enllaç "Veure al mapa" des
      de la taula d'elements (`/admin/planificador?element=<id>`).
- [x] `GET /api/productes` filtra els productes sense contingut real: exclou
      noms buits o "Nova Ruta" i productes sense cap relació ni geometria
      principal, de manera que "Rutes Guardades" només mostra rutes útils.
- [x] Planificador amb modes: en obrir-se mostra el mode "Visualització" (rutes
      guardades i CTA destacat "+ Nova Ruta"), i el mode "Creació" amaga la
      navegació de rutes i mostra nom, elements, cerca i "Guardar Ruta". Enter
      als camps de text no envia el formulari i passa el focus del nom al
      cercador.
- [x] Visualització completa de rutes guardades: en clicar una ruta es demana a
      l'API la geometria de tots els elements relacionats (i la geometria
      principal del producte) amb `incloure_geometria=true`; es pinten punts,
      línies i polígons (incloent MultiLineString i MultiPolygon) amb el color
      de la categoria i el mapa fa zoom per ajustar-se a tots els elements de la
      ruta.
- [x] Edició de rutes al Planificador: títol dinàmic amb el nom de la ruta, botó
      "Editar Ruta" al mode visualització, càrrega del nom i els elements al
      formulari i desament mitjançant `PATCH /api/productes/:id`. Els elements
      de categoria `producte` redirigeixen des del Dashboard d'Elements al
      Planificador (`/admin/planificador?element=<id>`).
- [x] Creat el sistema d'imatges (camp `imatge_principal_url` a `elements` i
      nova taula `imatges` per a la galeria) i la primera versió de la fitxa
      pública del producte (`/producte/[id]`), amb hero, mapa de la ruta,
      itinerari desplegable i textos llargs (`article`) amb miniatures i
      galeria.
- [x] Creada la portada pública (`/`) de la Web de Viatges amb una graella de
      productes: el nou component `ProductCard.tsx` mostra imatge (o
      placeholder), nom, preu i durada, i enllaça a `/producte/[id]`; la pàgina
      fa un `GET` a `/api/productes` i presenta un títol destacat ("Descobreix
      les nostres rutes").
- [x] Navegació cap a la web pública: el sidebar del dashboard incorpora un
      accés destacat "Veure Web Pública" (`/` en pestanya nova) i el
      Planificador afegeix una icona "Veure Fitxa Pública" a cada ruta guardada
      per obrir `/producte/[id]` en una pestanya nova mentre s'edita.
- [x] Separació de rutes del `dashboard-viatges`: el Dashboard (Elements, Fonts
      i Planificador) s'ha mogut sota `/admin` (`/admin/elements`,
      `/admin/fonts`, `/admin/planificador`), amb `/admin` redirigint a
      Elements; la Web Pública continua a `/` i `/producte/[id]`, i tots els
      enllaços interns del dashboard apunten ja a les noves rutes.
- [x] Planificador més còmode: la barra lateral de 336px es pot col·lapsar amb
      un botó de menú, amagant-se completament (ample 0) i deixant el mapa a
      pantalla completa, amb transició suau i un botó flotant per tornar-la a
      mostrar.
- [x] Navegació interna coherent: els enllaços entre la Web Pública i el
      Dashboard (Veure Web Pública, Veure Fitxa Pública, Planificador, etc.)
      s'obren a la mateixa pestanya; només els enllaços externs (com les URLs
      de les fonts de dades) mantenen `target="_blank"`.
- [x] Correccions UX al Planificador i la fitxa pública: el botó "Tornar" de
      `/producte/[id]` porta sempre a l'inici públic (`/`), el col·lapse de la
      barra lateral conserva l'estat de la ruta (nom, elements i geometria)
      perquè no es desmunta el formulari, i en col·lapsar apareix un botó
      destacat amb fletxa per tornar a obrir la columna.
- [x] Cicle d'edició de productes/rutes reparat: el Dashboard d'Elements
      redirigeix els elements de categoria `producte` al Planificador en mode
      edició (`?element=<id>&editar=1`), el Planificador resol l'element
      principal cap al producte corresponent (per `geometriaPrincipalId` o
      `id`), carrega nom i relacions al formulari i desa amb
      `PATCH /api/productes/:id`. L'API ara sincronitza també el nom de
      l'element geogràfic principal en renombrar un producte i retorna el
      producte amb les seves relacions. Verificat amb proves d'API
      crear → editar → guardar → consultar → llistar.
- [x] Nova categoria `servei`: afegida al desplegable del formulari
      d'elements per classificar restaurants, hotels, lloguers i altres
      serveis sense fer servir `patrimoni`. El camp `categoria` de
      `elements` és un `varchar(50)` lliure, així que no cal migració; els
      estils de mapa (`servei`) i les traduccions ja hi eren. Les dades
      específiques de cada servei es poden guardar al JSONB `propietats`
      sense canvis d'esquema.
- [x] Estat d'edició separat de la visualització al Planificador: s'ha
      introduït un `draft` local (mode, nom, elements, geometria i snapshots
      originals) que és l'única font de veritat mentre s'edita. `startEditingRoute`
      carrega les dades de l'API una sola vegada i les bolca al draft sense
      cridar `handleReset`; aquest reset queda reservat a "Nova Ruta" i
      "Cancel·lar". `handleSave` construeix el payload des del draft i només
      envia relacions/geometria si han canviat, evitant esborrar-les per error.
      Després del `PATCH`, es rellegeix el producte de l'API i es reconstrueix
      la vista per verificar el desat. L'API `PATCH /api/productes/:id` ara
      actualitza la geometria principal (o crea l'element si no existia) i
      sincronitza el nom, a més de reemplaçar les relacions només quan
      s'envien.
- [x] Múltiples geometries per producte: la taula `productes` incorpora el
      camp JSONB `geometries` (array de WKT) que conviu amb
      `geometriaPrincipalId` per compatibilitat. `POST /api/productes`,
      `PATCH /api/productes/:id` i `GET /api/productes/:id` accepten, substitueixen
      i retornen aquest array, i el llistat inclou els productes que només
      tenen geometries al JSONB.
- [x] Taula `disponibilitats`: calendari per producte amb `data`,
      `places_disponibles` i `preu_especial` opcional, amb migració
      `0005_calm_disponibilitats` i índex per `producte_id`.
- [x] Planificador amb múltiples geometries: cada forma dibuixada s'acumula a
      `drawnGeometries` i es queda pintada al mapa en lloc de substituir
      l'anterior. En guardar (POST o PATCH) s'envia l'array sencer de WKT
      (`geometries`), i en editar una ruta es llegeixen totes les geometries
      del producte i es pinten juntes amb els elements relacionats, ajustant el
      zoom a tot el contingut.
- [x] Correcció del desament de múltiples geometries: el nom del formulari és
      controlat per l'estat (`routeName`) i `handleSave` el prioritza perquè no
      divergeixi del títol de la ruta; el payload només envia `geometries`
      (sense cap `geometria` solta). L'API valida que cada element sigui un WKT
      vàlid abans d'inserir-lo al JSONB, i la migració `0006_grey_callisto`
      completa la cadena pendent (taula `imatges`, `elements.imatge_principal_url`,
      `productes.geometries` i `disponibilitats`) de manera idempotent.
- [x] Visualització de rutes guardades reparada: `openSavedRoute` ara neteja
      les capes anteriors, llegeix `detail.geometries`, pinta totes les
      geometries amb `addDrawnGeometry` juntament amb els elements i ajusta el
      zoom amb `fitContent`, igual que el mode d'edició.
- [x] Productes a la llista d'Elements: `POST /api/productes` i
      `PATCH /api/productes/:id` creen un element `categoria = 'producte'` amb
      la primera geometria (i l'enllacen com a `geometriaPrincipalId`) quan el
      producte encara no en té. La migració `0007_backfill_product_elements`
      fa el mateix amb els productes existents com "L'Orlina".
- [x] Botó de l'ull coherent amb el Planificador: si el `focusElementId` de la
      URL (`?element=...`) correspon al `geometriaPrincipalId` d'un producte,
      el Planificador reutilitza `openSavedRoute` i pinta totes les geometries
      i elements de la ruta; si no, manté el focus simple de l'element.
- [x] Esborrat coherent d'elements i rutes: `DELETE /api/sig/elements/:id`
      esborra primer els productes amb `geometria_principal_id = element_id` i
      després l'element, dins d'una transacció. La migració
      `0008_cleanup_orphan_productes` neteja els productes ja orfes els
      `geometria_principal_id` dels quals no existeix a `elements`.
- [x] Snapshot i rollback al Planificador: en iniciar l'edició es guarda una
      còpia de nom, elements i geometries; "Cancel·lar" restaura aquest estat i
      torna a pintar el mapa en lloc de netejar-lo. També s'ha afegit una llista
      de geometries amb un botó explícit per esborrar-ne una de concreta,
      redibuixant la resta al mapa.

## 5. Preparació per a Cloudflare

- **Objectiu:** deixar el projecte a punt per a una futura migració de Deno a
  Cloudflare Workers (prevista per al 2027).
- **Accés centralitzat a l'entorn:** totes les variables de l'API es llegeixen
  des de `api-server/src/config.ts`. Cap altre fitxer ha de fer servir
  `Deno.env` directament. Això inclou `DATABASE_URL`, `PORT` i
  `CORS_ORIGINS` (llista separada per comes), amb valors per defecte sensats.
- **Punt únic de canvi:** quan es faci la migració, només caldrà modificar
  `config.ts` perquè llegeixi les variables de l'objecte `env` del Worker en
  lloc de `Deno.env`; la resta de l'API continuarà important el mateix objecte
  `config`.
- **Frontend:** el `dashboard-viatges` no consulta variables d'entorn del
  servidor. Si en el futur en necessita, tindrà el seu propi `config.ts` amb les
  variables de Fresh/Vite.

## 6. Idees Pendents / Properes Fites

- [ ] Automatitzar el Codi Públic (generar l'ID de 8 dígits automàticament).
- [ ] Afegir dibuix de polígons i línies al mapa de Leaflet (no només punts).
- [ ] Crear l'apartat de "Construcció" (Workspace de rutes) al Dashboard de
      Viatges.
- [ ] Construir el SIG com a web separada per generar les plantilles GeoJSON.
- [ ] **En progrés** — Desenvolupar el frontend de la web de viatges (la cara
      visible al client); la fitxa pública del producte ja és la primera peça.
