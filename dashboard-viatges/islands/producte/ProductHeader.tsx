import { Icon } from "../../components/Icon.tsx";
import type { ProducteRow } from "../../lib/api.ts";

export interface ProductHeaderProps {
  producte: ProducteRow;
  imageUrl: string | null;
  codiPublic?: string | null;
}

function formatPrice(preu: string | null): string {
  if (!preu) return "Consultar";
  const value = Number(preu);
  if (!Number.isFinite(value)) return preu;
  return new Intl.NumberFormat("ca-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function formatDuration(durada: number | null): string {
  if (durada === null) return "Durada flexible";
  return durada === 1 ? "1 dia" : `${durada} dies`;
}

export default function ProductHeader(
  { producte, imageUrl, codiPublic = null }: ProductHeaderProps,
) {
  const price = formatPrice(producte.preu);
  const duration = formatDuration(producte.durada);

  return (
    <header class="relative isolate min-h-[620px] overflow-hidden bg-brand text-brand-contrast">
      {imageUrl
        ? (
          <img
            src={imageUrl}
            alt=""
            class="absolute inset-0 h-full w-full object-cover"
          />
        )
        : (
          <div class="absolute inset-0 bg-[linear-gradient(135deg,#bf5a34_0%,#d96e44_48%,#f0b9a1_100%)]">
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

      <div class="relative z-10 mx-auto flex min-h-[620px] max-w-6xl flex-col justify-end px-5 pb-14 pt-40 sm:px-8 sm:pb-20">
        <p class="text-xs font-semibold uppercase tracking-[0.34em] text-brand-contrast/80">
          Guia de viatge · {producte.categoriaProducte ?? "Ruta"}
        </p>
        <h1 class="mt-5 max-w-4xl font-serif text-5xl leading-[0.96] tracking-tight text-white sm:text-6xl lg:text-7xl">
          {producte.nom}
        </h1>

        {codiPublic && (
          <span class="mt-5 inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 font-mono text-xs tracking-[0.18em] text-white/90 backdrop-blur">
            <span class="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/55">
              Codi
            </span>
            {codiPublic}
          </span>
        )}

        <div class="mt-9 flex flex-wrap items-center gap-3">
          <div class="rounded-2xl border border-white/20 bg-white/10 px-5 py-3 backdrop-blur-md">
            <p class="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/60">
              Des de
            </p>
            <p class="mt-1 text-2xl font-semibold text-white">{price}</p>
          </div>

          <div class="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-sm font-medium text-white/90 backdrop-blur-md">
            <Icon name="clock" class="size-4 text-brand-contrast/80" />
            {duration}
          </div>

          <a
            href="#reservar"
            class="group ml-1 inline-flex items-center gap-3 rounded-full bg-brand-contrast px-7 py-4 text-sm font-bold uppercase tracking-[0.16em] text-brand shadow-[0_18px_40px_-18px_rgba(45,42,38,0.6)] transition hover:bg-white"
          >
            Reservar
            <span class="transition-transform group-hover:translate-x-1">
              →
            </span>
          </a>
        </div>
      </div>
    </header>
  );
}
