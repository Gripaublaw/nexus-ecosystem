import { Head } from "fresh/runtime";
import { define } from "../../utils.ts";
import {
  type ElementDetail,
  getElementWithGeometry,
  getProducte,
  type ImatgeRow,
  listImatges,
  type ProducteRow,
} from "../../lib/api.ts";
import ProductHeader from "../../islands/producte/ProductHeader.tsx";
import ProductMap from "../../islands/producte/ProductMap.tsx";
import ProductItinerary from "../../islands/producte/ProductItinerary.tsx";
import ProductGallery from "../../islands/producte/ProductGallery.tsx";
import type {
  GalleryImage,
  ItineraryItem,
} from "../../islands/producte/types.ts";

function PublicError(
  { title, message }: { title: string; message: string },
) {
  return (
    <div class="public-theme flex min-h-dvh items-center justify-center bg-base px-5 text-strong">
      <Head>
        <title>{title} · Nexus Viatges</title>
      </Head>
      <div class="max-w-md text-center">
        <span class="font-serif text-6xl italic text-brand">N</span>
        <h1 class="mt-6 font-serif text-4xl">{title}</h1>
        <p class="mt-4 text-base leading-relaxed text-muted">{message}</p>
        <a
          href="/admin/planificador"
          class="mt-8 inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-contrast transition hover:bg-brand-strong"
        >
          Tornar al planificador
        </a>
      </div>
    </div>
  );
}

export default define.page(async function ProductePage(ctx) {
  const producteId = Number(ctx.params.id);
  if (!Number.isInteger(producteId) || producteId <= 0) {
    return (
      <PublicError
        title="Ruta no trobada"
        message="L'adreça no correspon a cap producte del catàleg."
      />
    );
  }

  let producte: ProducteRow;
  try {
    producte = await getProducte(producteId);
  } catch {
    return (
      <PublicError
        title="No hem pogut obrir la ruta"
        message="És possible que la ruta ja no estigui publicada o que el servidor no estigui disponible."
      />
    );
  }

  const relacions = producte.relacions ?? [];
  const relatedIds = relacions.map((relacio) => relacio.elementId);
  const allIds = Array.from(
    new Set<number>([
      ...relatedIds,
      ...(producte.geometriaPrincipalId !== null
        ? [producte.geometriaPrincipalId]
        : []),
    ]),
  );

  const details = new Map<number, ElementDetail>();
  await Promise.all(allIds.map(async (id) => {
    try {
      details.set(id, await getElementWithGeometry(id));
    } catch {
      return;
    }
  }));

  const imagesByElement = new Map<number, ImatgeRow[]>();
  await Promise.all(
    Array.from(details.values()).map(async (element) => {
      try {
        imagesByElement.set(element.id, await listImatges(element.id));
      } catch {
        imagesByElement.set(element.id, []);
      }
    }),
  );

  const mainElement = producte.geometriaPrincipalId !== null
    ? details.get(producte.geometriaPrincipalId) ?? null
    : null;
  const relationElements = relatedIds
    .map((id) => details.get(id))
    .filter((element): element is ElementDetail => element !== undefined);
  const primaryElement = mainElement ?? relationElements[0] ?? null;

  const fallbackText =
    "Properament ampliarem la informació d'aquesta etapa de la ruta.";

  const itinerary: ItineraryItem[] = [];
  for (const relacio of relacions) {
    const element = details.get(relacio.elementId);
    if (!element) continue;
    const images = imagesByElement.get(element.id) ?? [];
    const principal = images.find((image) => image.esPrincipal) ?? images[0];

    itinerary.push({
      id: element.id,
      nom: element.nom,
      text: element.article?.trim() || element.descripcio?.trim() ||
        fallbackText,
      imageUrl: principal?.url ?? element.imatgePrincipalUrl ?? null,
      categoria: element.categoria,
      codiPublic: element.codiPublic,
    });
  }

  if (itinerary.length === 0 && primaryElement) {
    const images = imagesByElement.get(primaryElement.id) ?? [];
    const principal = images.find((image) => image.esPrincipal) ?? images[0];
    itinerary.push({
      id: primaryElement.id,
      nom: primaryElement.nom,
      text: primaryElement.article?.trim() ||
        primaryElement.descripcio?.trim() || fallbackText,
      imageUrl: principal?.url ?? primaryElement.imatgePrincipalUrl ?? null,
      categoria: primaryElement.categoria,
      codiPublic: primaryElement.codiPublic,
    });
  }

  const gallery: GalleryImage[] = [];
  const seenImages = new Set<string>();

  function addImage(url: string | null | undefined, titol?: string | null) {
    if (!url || seenImages.has(url)) return;
    seenImages.add(url);
    gallery.push({ url, titol: titol ?? null });
  }

  if (primaryElement) {
    addImage(primaryElement.imatgePrincipalUrl, primaryElement.nom);
    for (const image of imagesByElement.get(primaryElement.id) ?? []) {
      addImage(image.url, image.titol ?? primaryElement.nom);
    }
  }

  for (const id of allIds) {
    const element = details.get(id);
    if (!element || element.id === primaryElement?.id) continue;
    addImage(element.imatgePrincipalUrl, element.nom);
    for (const image of imagesByElement.get(element.id) ?? []) {
      addImage(image.url, image.titol ?? element.nom);
    }
  }

  const intro = producte.article?.trim() || producte.descripcio?.trim() ||
    "Una ruta pensada per descobrir el territori amb calma, paisatge i memòria.";
  const heroImage = primaryElement?.imatgePrincipalUrl ?? gallery[0]?.url ??
    null;
  const mapElements = allIds
    .map((id) => details.get(id))
    .filter((element): element is ElementDetail => element !== undefined);

  return (
    <>
      <Head>
        <title>{`${producte.nom} · Nexus Viatges`}</title>
        <meta
          name="description"
          content={producte.descripcio ??
            "Una ruta premium per descobrir el territori."}
        />
      </Head>

      <div class="public-theme min-h-dvh bg-base text-strong">
        <ProductHeader
          producte={producte}
          imageUrl={heroImage}
          codiPublic={primaryElement?.codiPublic ?? null}
        />

        <main>
          <section class="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
            <div class="grid gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-start lg:gap-16">
              <div class="max-w-2xl">
                <p class="text-xs font-semibold uppercase tracking-[0.32em] text-brand">
                  La ruta
                </p>
                <h2 class="mt-4 font-serif text-4xl leading-tight tracking-tight text-strong sm:text-5xl">
                  Una història per recórrer
                </h2>
                <div class="mt-6 space-y-5 whitespace-pre-line text-[1.05rem] leading-8 text-body">
                  {intro}
                </div>

                <div class="mt-8 flex flex-wrap gap-3 border-t border-line pt-6 text-sm text-muted">
                  <span class="rounded-full bg-surface-2 px-4 py-2 font-medium">
                    {producte.categoriaProducte ?? "Ruta singular"}
                  </span>
                  {producte.durada !== null && (
                    <span class="rounded-full bg-surface-2 px-4 py-2 font-medium">
                      {producte.durada === 1
                        ? "1 dia"
                        : `${producte.durada} dies`}
                    </span>
                  )}
                  <span class="rounded-full bg-surface-2 px-4 py-2 font-medium">
                    Itinerari comentat
                  </span>
                </div>
              </div>

              <div class="lg:sticky lg:top-8">
                <ProductMap elements={mapElements} />
                <p class="mt-4 text-right text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-2">
                  Traçat orientatiu de la ruta
                </p>
              </div>
            </div>
          </section>

          <ProductItinerary items={itinerary} />

          <ProductGallery images={gallery} />

          <section
            id="reservar"
            class="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8 sm:pb-28"
          >
            <div class="relative overflow-hidden rounded-[2.5rem] bg-brand px-6 py-14 text-center text-brand-contrast sm:px-12 sm:py-20">
              <div class="absolute -left-20 -top-24 size-72 rounded-full bg-brand-contrast/10 blur-3xl" />
              <div class="absolute -bottom-24 -right-16 size-80 rounded-full bg-brand-contrast/10 blur-3xl" />
              <p class="relative text-xs font-semibold uppercase tracking-[0.34em] text-brand-contrast/80">
                Reserva oberta
              </p>
              <h2 class="relative mx-auto mt-5 max-w-3xl font-serif text-4xl leading-tight sm:text-5xl">
                Viu {producte.nom} amb nosaltres
              </h2>
              <p class="relative mx-auto mt-5 max-w-xl text-base leading-relaxed text-brand-contrast/70">
                Explica'ns quan vols viatjar i preparem una proposta a mida per
                a aquesta ruta.
              </p>
              <a
                href={`mailto:reserves@nexus.cat?subject=${
                  encodeURIComponent(`Reserva: ${producte.nom}`)
                }`}
                class="relative mt-9 inline-flex items-center gap-3 rounded-full bg-brand-contrast px-8 py-4 text-sm font-bold uppercase tracking-[0.16em] text-brand transition hover:bg-white"
              >
                Reservar aquesta ruta
                <span>→</span>
              </a>
            </div>
          </section>
        </main>

        <footer class="border-t border-line px-5 py-8 sm:px-8">
          <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-muted">
            <span class="font-serif text-lg text-strong">
              Nexus{" "}
              <span class="font-sans text-xs uppercase tracking-[0.24em]">
                Viatges
              </span>
            </span>
            <a
              href="/admin/planificador"
              class="font-semibold text-body underline-offset-4 hover:text-brand hover:underline"
            >
              Tornar al planificador
            </a>
          </div>
        </footer>
      </div>
    </>
  );
});
