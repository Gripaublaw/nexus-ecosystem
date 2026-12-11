/**
 * Central translation dictionary for the dashboard.
 * Imported by both routes (server-side defaults) and islands (client-side switching).
 *
 * Usage:
 *   import { t } from "../lib/i18n.ts";
 *   t("ca", "nav.apps") // -> "Aplicacions"
 */

export const LOCALES = ["ca", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ca";

export const LOCALE_LABEL: Record<Locale, string> = {
  ca: "CA",
  en: "EN",
};

/** Flat key -> per-locale string map. Keep keys grouped by screen. */
export const translations = {
  // ---- Shell -------------------------------------------------------------
  "app.name": { ca: "Web de Viatges", en: "Travel Web" },
  "app.tagline": {
    ca: "Administració de la Web de Viatges",
    en: "Travel Web administration",
  },
  "app.env": { ca: "Entorn de treball", en: "Workspace" },

  // ---- Navigation --------------------------------------------------------
  "nav.home": { ca: "Inici", en: "Home" },
  "nav.apps": { ca: "Aplicacions", en: "Applications" },
  "nav.users": { ca: "Usuaris", en: "Users" },
  "nav.elements": { ca: "Elements", en: "Elements" },
  "nav.dataSources": { ca: "Fonts", en: "Sources" },
  "nav.planificador": { ca: "Planificador", en: "Planner" },
  "nav.soon": { ca: "Aviat", en: "Soon" },
  "nav.settings": { ca: "Configuració", en: "Settings" },
  "nav.connections": { ca: "Connexions", en: "Connections" },
  "nav.section.general": { ca: "General", en: "General" },
  "nav.section.system": { ca: "Sistema", en: "System" },
  "nav.section.viatges": { ca: "Web de Viatges", en: "Travel Web" },
  "nav.openMenu": { ca: "Obre el menú", en: "Open menu" },
  "nav.closeMenu": { ca: "Tanca el menú", en: "Close menu" },
  "nav.viewPublicWeb": {
    ca: "Veure Web Pública",
    en: "View public website",
  },

  // ---- Header / account --------------------------------------------------
  "header.language": { ca: "Idioma", en: "Language" },
  "header.theme.toDark": {
    ca: "Canvia a tema fosc",
    en: "Switch to dark theme",
  },
  "header.theme.toLight": {
    ca: "Canvia a tema clar",
    en: "Switch to light theme",
  },
  "header.theme.dark": { ca: "Fosc", en: "Dark" },
  "header.theme.light": { ca: "Clar", en: "Light" },
  "header.logout": { ca: "Tanca la sessió", en: "Sign out" },
  "header.role": { ca: "Administradora", en: "Administrator" },
  "header.scope": { ca: "Web de Viatges", en: "Travel Web" },

  // ---- Shared controls ---------------------------------------------------
  "action.add": { ca: "Afegeix", en: "Add" },
  "action.edit": { ca: "Edita", en: "Edit" },
  "action.delete": { ca: "Elimina", en: "Delete" },
  "action.view": { ca: "Mostra", en: "View" },
  "action.viewOnMap": { ca: "Veure al mapa", en: "View on map" },
  "action.save": { ca: "Desa els canvis", en: "Save changes" },
  "action.cancel": { ca: "Cancel·la", en: "Cancel" },
  "action.reset": { ca: "Restaura", en: "Reset" },
  "action.retry": { ca: "Torna-ho a provar", en: "Try again" },
  "action.upload": { ca: "Puja un fitxer", en: "Upload a file" },
  "action.search": { ca: "Cerca", en: "Search" },
  "action.previous": { ca: "Anterior", en: "Previous" },
  "action.next": { ca: "Següent", en: "Next" },
  "action.refresh": { ca: "Actualitza", en: "Refresh" },
  "action.confirm": { ca: "Confirma", en: "Confirm" },
  "action.dismiss": { ca: "Descarta", en: "Dismiss" },

  // ---- Submit / error states --------------------------------------------
  "state.saving": { ca: "S'està desant…", en: "Saving…" },
  "state.saved": { ca: "Canvis desats", en: "Changes saved" },
  "state.creating": { ca: "S'està creant…", en: "Creating…" },
  "state.deleting": { ca: "S'està eliminant…", en: "Deleting…" },
  "state.loading": { ca: "S'està carregant…", en: "Loading…" },
  "error.network": {
    ca: "No s'ha pogut contactar amb el servidor.",
    en: "Could not reach the server.",
  },
  "error.server": {
    ca: "El servidor ha retornat un error. Torna-ho a provar.",
    en: "The server returned an error. Please try again.",
  },
  "error.unknown": {
    ca: "Alguna cosa ha fallat.",
    en: "Something went wrong.",
  },
  "error.required": { ca: "Camp obligatori", en: "Required field" },
  "error.email": { ca: "Correu no vàlid", en: "Invalid email" },
  "error.slug": {
    ca: "Cal un domini o ruta vàlida",
    en: "Enter a valid domain or path",
  },

  // ---- Create / edit forms ----------------------------------------------
  "form.newApp": { ca: "Nova aplicació", en: "New application" },
  "form.newUser": { ca: "Convidar usuari", en: "Invite user" },
  "form.newElement": { ca: "Nou element", en: "New element" },
  "form.appName": { ca: "Nom de l'aplicació", en: "Application name" },
  "form.appSlug": { ca: "Domini o ruta", en: "Domain or path" },
  "form.appType": { ca: "Tipus", en: "Type" },
  "form.userName": { ca: "Nom complet", en: "Full name" },
  "form.userEmail": { ca: "Correu electrònic", en: "Email address" },
  "form.userRole": { ca: "Rol", en: "Role" },
  "form.submitApp": { ca: "Crea l'aplicació", en: "Create application" },
  "form.submitUser": { ca: "Envia la invitació", en: "Send invitation" },
  "form.submitElement": { ca: "Crea l'element", en: "Create element" },
  "form.close": { ca: "Tanca el formulari", en: "Close form" },
  "confirm.deleteApp": {
    ca: "Segur que vols eliminar aquesta aplicació?",
    en: "Delete this application?",
  },
  "confirm.deleteUser": {
    ca: "Segur que vols eliminar aquest usuari?",
    en: "Delete this user?",
  },
  "confirm.deleteElement": {
    ca: "Segur que vols eliminar aquest element?",
    en: "Delete this element?",
  },
  "confirm.deleteDataSource": {
    ca: "Segur que vols eliminar aquesta font de dades?",
    en: "Delete this data source?",
  },
  "confirm.deleteHint": {
    ca: "Aquesta acció no es pot desfer.",
    en: "This action cannot be undone.",
  },

  // ---- Connections -------------------------------------------------------
  "cnx.auth": { ca: "Autenticació", en: "Authentication" },
  "cnx.scope": { ca: "Abast", en: "Scope" },
  "cnx.since": { ca: "Connectat el", en: "Connected on" },
  "cnx.lastEvent": { ca: "Darrer esdeveniment", en: "Last event" },
  "cnx.owner": { ca: "Responsable", en: "Owner" },
  "cnx.reconnect": { ca: "Reconnecta", en: "Reconnect" },
  "cnx.reconnected": { ca: "Connexió restablerta", en: "Connection restored" },
  "cnx.test": { ca: "Prova la connexió", en: "Test connection" },
  "cnx.testing": { ca: "S'està provant…", en: "Testing…" },
  "cnx.testOk": { ca: "Resposta correcta", en: "Responded successfully" },
  "cnx.healthy": { ca: "Saludables", en: "Healthy" },
  "cnx.attention": { ca: "Requereixen atenció", en: "Need attention" },

  // ---- Settings ----------------------------------------------------------
  "settings.uploadHint": {
    ca: "PNG, SVG o JPG · màxim 512 KB",
    en: "PNG, SVG or JPG · max 512 KB",
  },
  "settings.logoTooBig": {
    ca: "El fitxer supera els 512 KB.",
    en: "File exceeds 512 KB.",
  },
  "settings.defaultLocale": {
    ca: "Idioma per defecte",
    en: "Default language",
  },
  "settings.preview": { ca: "Previsualització", en: "Preview" },
  "settings.dirty": {
    ca: "Tens canvis sense desar",
    en: "You have unsaved changes",
  },

  "table.name": { ca: "Nom", en: "Name" },
  "table.id": { ca: "ID", en: "ID" },
  "table.category": { ca: "Categoria", en: "Category" },
  "table.publicCode": { ca: "Codi públic", en: "Public code" },
  "table.parent": { ca: "Pare", en: "Parent" },
  "table.status": { ca: "Estat", en: "Status" },
  "table.type": { ca: "Tipus", en: "Type" },
  "table.role": { ca: "Rol", en: "Role" },
  "table.actions": { ca: "Accions", en: "Actions" },
  "table.updated": { ca: "Darrera sincronització", en: "Last sync" },
  "table.showing": { ca: "Es mostren", en: "Showing" },
  "table.of": { ca: "de", en: "of" },
  "table.results": { ca: "registres", en: "records" },
  "format.id": { ca: "ID", en: "ID" },

  "status.active": { ca: "Actiu", en: "Active" },
  "status.inactive": { ca: "Inactiu", en: "Inactive" },
  "status.pending": { ca: "Pendent", en: "Pending" },
  "status.invited": { ca: "Convidat", en: "Invited" },
  "status.suspended": { ca: "Suspès", en: "Suspended" },
  "status.error": { ca: "Amb errors", en: "Degraded" },
  "status.accepted": { ca: "Acceptada", en: "Accepted" },
  "status.warning": { ca: "Avís", en: "Warning" },
  "status.enabled": { ca: "Activada", en: "Enabled" },
  "status.disabled": { ca: "Desactivada", en: "Disabled" },

  "role.admin": { ca: "Administrador", en: "Admin" },
  "role.editor": { ca: "Editor", en: "Editor" },
  "role.viewer": { ca: "Consulta", en: "Viewer" },
  "role.auditor": { ca: "Auditor", en: "Auditor" },

  // ---- Home --------------------------------------------------------------
  "home.title": { ca: "Inici", en: "Home" },
  "home.subtitle": {
    ca: "Estat general de l'ecosistema digital i activitat recent.",
    en: "Overall health of the digital ecosystem and recent activity.",
  },
  "home.metric.apps": { ca: "Nombre d'apps", en: "Number of apps" },
  "home.metric.users": { ca: "Usuaris actius", en: "Active users" },
  "home.metric.services": {
    ca: "Serveis integrats",
    en: "Integrated services",
  },
  "home.metric.sla": { ca: "Estat del sistema", en: "System status" },
  "home.metric.apps.hint": { ca: "2 noves aquest mes", en: "2 new this month" },
  "home.metric.users.hint": { ca: "Fa 5 min", en: "5 min ago" },
  "home.metric.services.hint": { ca: "1 pendent", en: "1 pending" },
  "home.metric.sla.hint": {
    ca: "99,94 % de disponibilitat",
    en: "99.94% uptime",
  },
  "home.metric.operational": { ca: "Operatiu", en: "Operational" },
  "home.activity.title": { ca: "Últimes activitats", en: "Latest activity" },
  "home.activity.subtitle": {
    ca: "Esdeveniments de les darreres 48 hores.",
    en: "Events from the last 48 hours.",
  },
  "home.activity.empty": {
    ca: "Encara no hi ha activitat registrada.",
    en: "No activity recorded yet.",
  },
  "home.uptime.title": {
    ca: "Disponibilitat per servei",
    en: "Uptime per service",
  },
  "home.uptime.window": { ca: "Últims 30 dies", en: "Last 30 days" },

  // ---- Apps --------------------------------------------------------------
  "apps.title": { ca: "Aplicacions", en: "Applications" },
  "apps.subtitle": {
    ca: "Aplicacions desplegades dins de l'ecosistema Nexus.",
    en: "Applications deployed inside the Nexus ecosystem.",
  },
  "apps.add": { ca: "Afegeix una app", en: "New app" },
  "apps.search": { ca: "Cerca aplicacions…", en: "Search applications…" },
  "apps.all": { ca: "Totes", en: "All" },
  "apps.empty.title": {
    ca: "Cap aplicació coincideix",
    en: "No matching application",
  },
  "apps.empty.body": {
    ca:
      "Prova amb un altre nom o esborra els filtres per veure totes les apps.",
    en: "Try another name or clear the filters to see every app.",
  },
  "apps.clear": { ca: "Esborra els filtres", en: "Clear filters" },

  // ---- Users -------------------------------------------------------------
  "users.title": { ca: "Usuaris", en: "Users" },
  "users.subtitle": {
    ca: "Persones amb accés a l'ecosistema i els seus permisos.",
    en: "People with access to the ecosystem and their permissions.",
  },
  "users.add": { ca: "Afegeix un usuari", en: "New user" },
  "users.search": { ca: "Cerca usuaris…", en: "Search users…" },
  "users.invited": { ca: "Invitació enviada", en: "Invitation sent" },
  "users.deactivated": { ca: "Usuari desactivat", en: "User deactivated" },
  "users.empty.title": { ca: "Cap usuari coincideix", en: "No matching user" },
  "users.empty.body": {
    ca: "Revisa l'ortografia o canvia el filtre d'estat.",
    en: "Check the spelling or switch the status filter.",
  },

  // ---- Planificador -------------------------------------------------------
  "planificador.title": { ca: "Planificador", en: "Planner" },
  "planificador.newRoute": { ca: "Nova Ruta", en: "New Route" },
  "planificador.draft": { ca: "Esborrany", en: "Draft" },
  "planificador.viewMode": { ca: "Visualització", en: "View" },
  "planificador.editing": { ca: "Editant", en: "Editing" },
  "planificador.editRoute": { ca: "Editar Ruta", en: "Edit route" },
  "planificador.viewModeHint": {
    ca: "Consulta les rutes guardades o comença'n una de nova.",
    en: "Browse saved routes or start a new one.",
  },
  "planificador.startRouteHint": {
    ca:
      "Activa el mode creació per donar nom a la ruta, escollir elements i dibuixar-ne la geometria.",
    en:
      "Switch to creation mode to name the route, pick elements and draw its geometry.",
  },
  "planificador.intro": {
    ca: "Dona un nom a la ruta i prepara els elements que la formaran.",
    en: "Name the route and prepare the elements that will shape it.",
  },
  "planificador.routeName": {
    ca: "Nom de la ruta",
    en: "Route name",
  },
  "planificador.routeNamePlaceholder": {
    ca: "Ex. Ruta dels Aiguamolls",
    en: "E.g. Aiguamolls route",
  },
  "planificador.routeNameHint": {
    ca: "Aquest nom es farà servir a la fitxa pública de la ruta.",
    en: "This name will be used on the public route page.",
  },
  "planificador.zona": {
    ca: "Zona principal",
    en: "Main area",
  },
  "planificador.zonaNone": {
    ca: "Sense zona assignada",
    en: "No area assigned",
  },
  "planificador.zonaHint": {
    ca: "Agrupa la ruta dins d'un territori a la web pública.",
    en: "Groups the route under a territory on the public site.",
  },
  "planificador.elements": {
    ca: "Elements de la ruta",
    en: "Route elements",
  },
  "planificador.geometries": {
    ca: "Geometries de la ruta",
    en: "Route geometries",
  },
  "planificador.geometriesEmpty": {
    ca: "Encara no hi ha cap geometria dibuixada.",
    en: "No drawn geometries yet.",
  },
  "planificador.removeGeometry": {
    ca: "Esborrar geometria",
    en: "Delete geometry",
  },
  "planificador.availableElements": {
    ca: "Elements disponibles",
    en: "Available elements",
  },
  "planificador.savedRoutes": {
    ca: "Rutes Guardades",
    en: "Saved routes",
  },
  "planificador.savedRoutesEmpty": {
    ca: "Encara no hi ha rutes guardades.",
    en: "No saved routes yet.",
  },
  "planificador.viewOnMap": {
    ca: "Veure al mapa",
    en: "View on map",
  },
  "planificador.viewPublicPage": {
    ca: "Veure Fitxa Pública",
    en: "View public page",
  },
  "planificador.selectedEmpty.title": {
    ca: "Encara no has afegit cap element",
    en: "You haven't added any elements yet",
  },
  "planificador.selectedEmpty.body": {
    ca: "Selecciona elements de la llista de sota per construir la ruta.",
    en: "Pick elements from the list below to build the route.",
  },
  "planificador.add": { ca: "Afegir", en: "Add" },
  "planificador.added": { ca: "Afegit", en: "Added" },
  "planificador.remove": { ca: "Treure", en: "Remove" },
  "planificador.moveUp": { ca: "Pujar", en: "Move up" },
  "planificador.moveDown": { ca: "Baixar", en: "Move down" },
  "planificador.searchPlaceholder": {
    ca: "Cerca per nom, codi o categoria…",
    en: "Search by name, code or category…",
  },
  "planificador.noResults": {
    ca: "Cap element coincideix amb la cerca.",
    en: "No element matches your search.",
  },
  "planificador.emptyList.title": {
    ca: "Encara no hi ha elements",
    en: "No elements yet",
  },
  "planificador.emptyList.body": {
    ca: "Properament podràs cercar i afegir elements des d'aquest panell.",
    en: "Soon you will be able to search and add elements from this panel.",
  },
  "planificador.reset": { ca: "Nova Ruta", en: "New route" },
  "planificador.save": { ca: "Guardar Ruta", en: "Save route" },
  "planificador.saveChanges": {
    ca: "Guardar canvis",
    en: "Save changes",
  },
  "planificador.saveHint": {
    ca: "Crea un producte amb el nom, els elements i la geometria dibuixada.",
    en: "Creates a product with the name, elements and drawn geometry.",
  },
  "planificador.productSaved": {
    ca: "Ruta guardada correctament.",
    en: "Route saved successfully.",
  },
  "planificador.routeUpdated": {
    ca: "Ruta actualitzada correctament.",
    en: "Route updated successfully.",
  },
  "planificador.collapseSidebar": {
    ca: "Amaga la barra lateral",
    en: "Hide sidebar",
  },
  "planificador.expandSidebar": {
    ca: "Mostra la barra lateral",
    en: "Show sidebar",
  },
  "planificador.mapRegion": {
    ca: "Alt Empordà",
    en: "Alt Empordà",
  },

  // ---- Elements ----------------------------------------------------------
  "elements.title": { ca: "Elements", en: "Elements" },
  "elements.subtitle": {
    ca:
      "Elements geogràfics i territorials del sistema d'informació geogràfica.",
    en:
      "Geographic and territorial elements from the geographic information system.",
  },
  "elements.filterCategory": { ca: "Categoria", en: "Category" },
  "elements.categoryPlaceholder": {
    ca: "Filtra per categoria…",
    en: "Filter by category…",
  },
  "elements.filter": { ca: "Filtra", en: "Filter" },
  "elements.clearFilter": {
    ca: "Esborra el filtre",
    en: "Clear filter",
  },
  "elements.page": { ca: "Pàgina", en: "Page" },
  "elements.firstPage": {
    ca: "Torna a la primera pàgina",
    en: "Back to first page",
  },
  "elements.empty.title": {
    ca: "Encara no hi ha elements",
    en: "No elements yet",
  },
  "elements.empty.body": {
    ca:
      "La base de dades SIG és buida. Quan s'hi afegeixin elements, apareixeran en aquesta llista.",
    en:
      "The SIG database is empty. Elements will appear in this list once they are added.",
  },
  "elements.emptyFiltered.title": {
    ca: "Cap element coincideix",
    en: "No matching element",
  },
  "elements.emptyFiltered.body": {
    ca:
      "No hi ha elements amb aquesta categoria. Prova'n una altra o esborra el filtre.",
    en:
      "There are no elements in this category. Try another one or clear the filter.",
  },
  "elements.error.title": {
    ca: "No s'han pogut carregar els elements",
    en: "Could not load elements",
  },
  "elements.error.body": {
    ca: "Comprova que l'API estigui engegada i torna-ho a provar.",
    en: "Check that the API is running and try again.",
  },
  "elements.error.duplicate": {
    ca: "Ja existeix un element amb aquest codi públic.",
    en: "An element with this public code already exists.",
  },
  "elements.error.invalid": {
    ca: "Revisa les dades: el pare o la geometria no són vàlids.",
    en: "Check the data: the parent or geometry is not valid.",
  },
  "elements.error.notFound": {
    ca: "L'element ja no existeix.",
    en: "The element no longer exists.",
  },
  "elements.error.parentId": {
    ca: "Cal un ID de pare vàlid.",
    en: "Enter a valid parent ID.",
  },
  "elements.error.publicCode": {
    ca: "El codi públic pot tenir com a màxim 8 caràcters.",
    en: "The public code can be at most 8 characters.",
  },
  "elements.deleted": { ca: "Element eliminat", en: "Element deleted" },
  "elements.form.createHint": {
    ca: "Introdueix les dades bàsiques i la geometria en WKT.",
    en: "Enter the basic data and the geometry in WKT.",
  },
  "elements.form.editHint": {
    ca: "Modifica les dades i desa els canvis.",
    en: "Edit the data and save the changes.",
  },
  "elements.form.chooseCategory": {
    ca: "Tria una categoria…",
    en: "Choose a category…",
  },
  "elements.form.publicCodeHint": {
    ca: "Opcional. Fins a 8 caràcters.",
    en: "Optional. Up to 8 characters.",
  },
  "elements.form.parent": {
    ca: "Pertany a (Pare)",
    en: "Belongs to (Parent)",
  },
  "elements.form.parentHint": {
    ca: "Opcional. Selecciona l'element pare.",
    en: "Optional. Select the parent element.",
  },
  "elements.form.noParent": {
    ca: "Sense pare",
    en: "No parent",
  },
  "elements.form.geometry": { ca: "Geometria (WKT)", en: "Geometry (WKT)" },
  "elements.form.geometryHint": {
    ca:
      "Fes clic al mapa per col·locar el punt. La geometria WKT es genera automàticament.",
    en:
      "Click the map to place the point. The WKT geometry is generated automatically.",
  },
  "elements.category.zona": { ca: "Zona", en: "Zone" },
  "elements.category.patrimoni": { ca: "Patrimoni", en: "Heritage" },
  "elements.category.servei": { ca: "Servei", en: "Service" },
  "elements.category.conca": { ca: "Conca", en: "Basin" },
  "elements.category.municipi": { ca: "Municipi", en: "Municipality" },
  "elements.category.comarca": { ca: "Comarca", en: "County" },
  "elements.category.provincia": { ca: "Província", en: "Province" },
  "elements.category.pais": { ca: "País", en: "Country" },

  // ---- Data sources ------------------------------------------------------
  "dataSources.title": { ca: "Fonts de dades", en: "Data sources" },
  "dataSources.subtitle": {
    ca:
      "Registre de fonts externes, llicències i prioritats d'ús per al sistema.",
    en:
      "Registry of external sources, licenses and usage priorities for the system.",
  },
  "dataSources.add": { ca: "Afegeix una font", en: "New source" },
  "dataSources.empty.title": {
    ca: "Encara no hi ha fonts de dades",
    en: "No data sources yet",
  },
  "dataSources.empty.body": {
    ca:
      "Registra la primera font externa perquè el sistema pugui recomanar-la segons el projecte.",
    en:
      "Register the first external source so the system can recommend it per project.",
  },
  "dataSources.error.title": {
    ca: "No s'han pogut carregar les fonts de dades",
    en: "Could not load data sources",
  },
  "dataSources.error.body": {
    ca: "Comprova que l'API estigui engegada i torna-ho a provar.",
    en: "Check that the API is running and try again.",
  },
  "dataSources.error.url": {
    ca: "Introdueix una URL vàlida (http o https).",
    en: "Enter a valid URL (http or https).",
  },
  "dataSources.error.notFound": {
    ca: "La font de dades ja no existeix.",
    en: "The data source no longer exists.",
  },
  "dataSources.deleted": {
    ca: "Font de dades eliminada",
    en: "Data source deleted",
  },
  "dataSources.field.name": { ca: "Nom", en: "Name" },
  "dataSources.field.url": { ca: "URL", en: "URL" },
  "dataSources.field.dataType": {
    ca: "Tipus de dades",
    en: "Data type",
  },
  "dataSources.field.territory": { ca: "Territori", en: "Territory" },
  "dataSources.field.license": { ca: "Llicència", en: "License" },
  "dataSources.field.priority": { ca: "Prioritat", en: "Priority" },
  "dataSources.field.notes": { ca: "Notes", en: "Notes" },
  "dataSources.form.createHint": {
    ca: "Registra una font externa i les seves condicions d'ús.",
    en: "Register an external source and its usage terms.",
  },
  "dataSources.form.editHint": {
    ca: "Modifica les dades de la font i desa els canvis.",
    en: "Edit the source details and save the changes.",
  },
  "dataSources.form.submit": {
    ca: "Afegeix la font",
    en: "Add source",
  },
  "dataSources.form.optional": { ca: "Opcional.", en: "Optional." },
  "dataSources.priority.alta": { ca: "Alta", en: "High" },
  "dataSources.priority.mitjana": { ca: "Mitjana", en: "Medium" },
  "dataSources.priority.baixa": { ca: "Baixa", en: "Low" },

  // ---- Settings ----------------------------------------------------------
  "settings.title": { ca: "Configuració", en: "Settings" },
  "settings.subtitle": {
    ca: "Identitat i paràmetres per defecte de l'ecosistema.",
    en: "Identity and default parameters for the ecosystem.",
  },
  "settings.form.title": {
    ca: "Identitat de l'ecosistema",
    en: "Ecosystem identity",
  },
  "settings.name": { ca: "Nom de l'ecosistema", en: "Ecosystem name" },
  "settings.name.help": {
    ca: "Es mostra a la capçalera i als informes enviats.",
    en: "Shown in the header and in sent reports.",
  },
  "settings.logo": { ca: "Logotip", en: "Logo" },
  "settings.logo.current": { ca: "Logotip actual", en: "Current logo" },
  "settings.logo.none": { ca: "Sense logotip", en: "No logo" },
  "settings.logo.help": {
    ca: "PNG o SVG, mínim 256 × 256 px, màxim 512 kB.",
    en: "PNG or SVG, min 256 × 256 px, max 512 kB.",
  },
  "settings.logo.remove": { ca: "Elimina el logotip", en: "Remove logo" },
  "settings.logo.preview": { ca: "Previsualització", en: "Preview" },
  "settings.lang": { ca: "Idioma per defecte", en: "Default language" },
  "settings.lang.help": {
    ca: "S'aplicarà a totes les persones que no hagin triat idioma.",
    en: "Applied to everyone who has not picked a language.",
  },
  "settings.timezone": { ca: "Zona horària", en: "Time zone" },
  "settings.saved": {
    ca: "S'ha desat la configuració.",
    en: "Settings saved.",
  },
  "settings.savedAt": { ca: "Desat a les ", en: "Saved at " },
  "settings.saving": { ca: "S'està desant…", en: "Saving…" },
  "settings.name.required": { ca: "Cal un nom", en: "A name is required" },
  "settings.identity": { ca: "Identitat", en: "Identity" },
  "settings.localisation": { ca: "Idioma i regió", en: "Language & region" },

  // ---- Connections -------------------------------------------------------
  "conn.title": { ca: "Connexions", en: "Connections" },
  "conn.subtitle": {
    ca: "Integracions externes connectades a l'ecosistema.",
    en: "External integrations connected to the ecosystem.",
  },
  "conn.add": { ca: "Afegeix una connexió", en: "New connection" },
  "conn.edit": { ca: "Edita la connexió", en: "Edit connection" },
  "conn.auth": { ca: "Autenticació", en: "Authentication" },
  "conn.scope": { ca: "Abast", en: "Scope" },
  "conn.connectedOn": { ca: "Connectada el", en: "Connected on" },
  "conn.lastEvent": { ca: "Últim esdeveniment", en: "Last event" },
  "conn.owner": { ca: "Responsable", en: "Owner" },
  "conn.close": { ca: "Tanca", en: "Close" },
  "conn.saving": { ca: "Desant…", en: "Saving…" },
} as const;

export type TranslationKey = keyof typeof translations;

export function t(locale: Locale, key: TranslationKey): string {
  return translations[key][locale] ?? translations[key][DEFAULT_LOCALE];
}

export function isLocale(value: string | undefined): value is Locale {
  return value === "ca" || value === "en";
}
