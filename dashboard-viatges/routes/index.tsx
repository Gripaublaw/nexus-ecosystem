import { Head } from "fresh/runtime";
import { define } from "../utils.ts";
import { errorKey, listProductes, type ProducteRow } from "../lib/api.ts";
import type { TranslationKey } from "../lib/i18n.ts";
import ProductCard from "../islands/producte/ProductCard.tsx";

export default define.page(async function Home() {
  let productes: ProducteRow[] = [];
  let error: TranslationKey | null = null;

  try {
    productes = await listProductes();
  } catch (err) {
    error = errorKey(err);
  }

  return (
    <>
      <Head>
        <title>Descobreix les nostres rutes · Nexus Viatges</title>
        <meta
          name="description"
          content="Rutes singulars per descobrir el territori amb calma, paisatge i memòria."
        />
      </Head>

      <div class="public-theme min-h-dvh bg-base text-body">
        <header class="border-b border-line bg-surface">
          <div class="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
            <a href="/" class="flex items-center gap-3">
              <span class="grid size-9 place-items-center rounded-full bg-brand-soft font-display text-base font-bold text-brand-ink">
                N
              </span>
              <span class="font-display text-lg font-semibold tracking-tight text-strong">
                Nexus{" "}
                <span class="text-xs font-medium uppercase tracking-[0.28em] text-muted">
                  Viatges
                </span>
              </span>
            </a>
            <a
              href="/admin/planificador"
              class="rounded-md border border-line px-4 py-2 text-sm font-semibold text-body transition hover:border-brand hover:text-strong"
            >
              Planificador
            </a>
          </div>
        </header>

        <main class="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div class="max-w-3xl">
            <p class="text-xs font-semibold uppercase tracking-[0.34em] text-brand-ink">
              Nexus Viatges
            </p>
            <h1 class="mt-5 font-display text-4xl leading-tight tracking-tight text-strong sm:text-5xl lg:text-6xl">
              Descobreix les nostres rutes
            </h1>
            <p class="mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Itineraris pensats per recórrer el territori amb calma, paisatge i
              memòria. Tria la teva propera experiència.
            </p>
          </div>

          {error
            ? (
              <div class="mt-12 rounded-lg border border-danger bg-danger-soft px-5 py-4 text-sm text-danger-ink">
                No hem pogut carregar les rutes en aquest moment. Torna-ho a
                provar més tard.
              </div>
            )
            : productes.length === 0
            ? (
              <div class="mt-12 rounded-lg border border-dashed border-line bg-surface-2 px-6 py-16 text-center">
                <h2 class="font-display text-xl font-semibold text-strong">
                  Encara no hi ha rutes publicades
                </h2>
                <p class="mt-2 text-sm text-muted">
                  Ben aviat hi trobaràs noves experiències per descobrir.
                </p>
              </div>
            )
            : (
              <ul class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {productes.map((producte) => (
                  <li key={producte.id}>
                    <ProductCard producte={producte} />
                  </li>
                ))}
              </ul>
            )}
        </main>

        <footer class="border-t border-line px-5 py-8 sm:px-8">
          <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-muted">
            <span class="font-display text-lg text-strong">
              Nexus{" "}
              <span class="text-xs font-medium uppercase tracking-[0.24em]">
                Viatges
              </span>
            </span>
            <a
              href="/admin/planificador"
              class="font-semibold text-body underline-offset-4 hover:text-strong hover:underline"
            >
              Planificador
            </a>
          </div>
        </footer>
      </div>
    </>
  );
});
