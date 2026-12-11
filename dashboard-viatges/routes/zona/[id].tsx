import { Head } from "fresh/runtime";
import { define } from "../../utils.ts";
import {
  type ElementDetail,
  getElementWithGeometry,
  type ImatgeRow,
  listImatges,
  listProductes,
  type ProducteRow,
} from "../../lib/api.ts";
import ProductCard from "../../islands/producte/ProductCard.tsx";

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
          href="/"
          class="mt-8 inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-contrast transition hover:bg-brand-strong"
        >
          Tornar a l'inici
        </a>
      </div>
    </div>
  );
}

export default define.page(async function ZonaPage(ctx) {
  const zonaId = Number(ctx.params.id);
  if (!Number.isInteger(zonaId) || zonaId <= 0) {
    return (
      <PublicError
        title="Territori no trobat"
        message="L'adreça no correspon a cap zona del catàleg."
      />
    );
  }

  let zona: ElementDetail;
  try {
    zona = await getElementWithGeometry(zonaId);
  } catch {
    return (
      <PublicError
        title="No hem pogut obrir el territori"
        message="És possible que aquesta zona ja no estigui publicada o que el servidor no estigui disponible."
      />
    );
  }

  if (zona.categoria !== "zona") {
    return (
      <PublicError
        title="Territori no trobat"
        message="L'adreça no correspon a cap zona del catàleg."
      />
    );
  }

  let productes: ProducteRow[] = [];
  try {
    productes = await listProductes({ zonaId });
  } catch {
    productes = [];
  }

  let imatges: ImatgeRow[] = [];
  try {
    imatges = await listImatges(zonaId);
  } catch {
    imatges = [];
  }

  const imatgePrincipal = imatges.find((imatge) => imatge.esPrincipal) ??
    imatges[0];
  const heroImage = zona.imatgePrincipalUrl ?? imatgePrincipal?.url ?? null;

  const tipusZonaRaw = zona.propietats?.tipus_zona;
  const tipusZona = typeof tipusZonaRaw === "string" && tipusZonaRaw.trim()
    ? tipusZonaRaw.trim()
    : null;

  const descripcio = zona.descripcio?.trim() ||
    "Un territori per descobrir a través de les seves rutes i paisatges.";
  const article = zona.article?.trim() || null;

  return (
    <>
      <Head>
        <title>{`${zona.nom} · Nexus Viatges`}</title>
        <meta
          name="description"
          content={zona.descripcio ??
            "Descobreix les rutes d'aquest territori amb Nexus Viatges."}
        />
      </Head>

      <div class="public-theme min-h-dvh bg-base text-body">
        <header class="relative isolate min-h-[520px] overflow-hidden bg-brand text-brand-contrast">
          {heroImage
            ? (
              <img
                src={heroImage}
                alt=""
                class="absolute inset-0 h-full w-full object-cover"
              />
            )
            : (
              <div class="absolute inset-0 bg-[linear-gradient(135deg,#1f4d46_0%,#2f7a6b_48%,#9bd0bf_100%)]">
                <div class="absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-brand-contrast/20 blur-3xl" />
                <div class="absolute -right-16 bottom-0 h-96 w-96 rounded-full bg-brand-strong/40 blur-3xl" />
                <div class="absolute inset-0 opacity-20 [background-image:radial-gradient(#fff9f4_1px,transparent_1px)] [background-size:28px_28px]" />
              </div>
            )}

          <div class="absolute inset-0 bg-[linear-gradient(180deg,rgba(45,42,38,0.55)_0%,rgba(45,42,38,0.12)_38%,rgba(45,42,38,0.82)_100%)]" />

          <nav class="relative z-20">
            <div class="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
              <a
                href="/"
                class="flex items-center gap-3 text-sm font-semibold tracking-wide text-brand-contrast"
              >
                <span class="grid size-9 place-items-center rounded-full border border-white/30 bg-white/10 font-serif text-base italic backdrop-blur">
                  N
                </span>
                <span class="font-serif text-lg tracking-tight">
                  Nexus{" "}
                  <span class="font-sans text-xs uppercase tracking-[0.28em] text-white/70">
                    Viatges
                  </span>
                </span>
              </a>
              <a
                href="/"
                class="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white/90 backdrop-blur transition hover:bg-white/20"
              >
                Tornar
              </a>
            </div>
          </nav>

          <div class="relative z-10 mx-auto flex min-h-[520px] max-w-6xl flex-col justify-end px-5 pb-14 pt-40 sm:px-8 sm:pb-20">
            <p class="text-xs font-semibold uppercase tracking-[0.34em] text-brand-contrast/80">
              Territori{tipusZona ? ` · ${tipusZona}` : ""}
            </p>
            <h1 class="mt-5 max-w-4xl font-serif text-5xl leading-[0.96] tracking-tight text-white sm:text-6xl lg:text-7xl">
              {zona.nom}
            </h1>
            <p class="mt-6 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              {descripcio}
            </p>
          </div>
        </header>

        <main>
          {article && (
            <section class="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
              <div class="max-w-3xl">
                <p class="text-xs font-semibold uppercase tracking-[0.32em] text-brand">
                  El territori
                </p>
                <div class="mt-6 space-y-5 whitespace-pre-line text-[1.05rem] leading-8 text-body">
                  {article}
                </div>
              </div>
            </section>
          )}

          <section class="mx-auto max-w-6xl px-5 pb-20 pt-4 sm:px-8 sm:pb-28">
            <div class="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-10">
              <div>
                <p class="text-xs font-semibold uppercase tracking-[0.32em] text-brand">
                  Rutes del territori
                </p>
                <h2 class="mt-3 font-serif text-4xl leading-tight tracking-tight text-strong sm:text-5xl">
                  Experiències per descobrir-lo
                </h2>
              </div>
              <span class="rounded-full bg-surface-2 px-4 py-2 text-sm font-medium text-muted">
                {productes.length}{" "}
                {productes.length === 1 ? "ruta" : "rutes"}
              </span>
            </div>

            {productes.length === 0
              ? (
                <div class="mt-10 rounded-lg border border-dashed border-line bg-surface-2 px-6 py-16 text-center">
                  <h3 class="font-display text-xl font-semibold text-strong">
                    Encara no hi ha rutes en aquest territori
                  </h3>
                  <p class="mt-2 text-sm text-muted">
                    Ben aviat hi trobaràs noves experiències per descobrir.
                  </p>
                </div>
              )
              : (
                <ul class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {productes.map((producte) => (
                    <li key={producte.id}>
                      <ProductCard producte={producte} />
                    </li>
                  ))}
                </ul>
              )}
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
              href="/"
              class="font-semibold text-body underline-offset-4 hover:text-brand hover:underline"
            >
              Totes les rutes
            </a>
          </div>
        </footer>
      </div>
    </>
  );
});
