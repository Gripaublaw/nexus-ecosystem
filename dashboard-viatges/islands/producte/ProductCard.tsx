import { Icon } from "../../components/Icon.tsx";

export interface ProductCardProducte {
  id: number;
  nom: string;
  preu: string | null;
  durada: number | null;
  imatge_principal_url?: string | null;
}

export interface ProductCardProps {
  producte: ProductCardProducte;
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

export default function ProductCard({ producte }: ProductCardProps) {
  return (
    <article class="group flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-card transition hover:border-brand">
      <div class="aspect-[4/3] overflow-hidden bg-surface-2">
        {producte.imatge_principal_url
          ? (
            <img
              src={producte.imatge_principal_url}
              alt={producte.nom}
              loading="lazy"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          )
          : (
            <div class="grid h-full w-full place-items-center text-muted-2">
              <Icon name="image" class="size-10" />
            </div>
          )}
      </div>

      <div class="flex flex-1 flex-col gap-4 p-5">
        <div class="flex-1">
          <h3 class="font-display text-lg font-semibold text-strong">
            {producte.nom}
          </h3>
          <p class="mt-2 text-xl font-semibold text-brand-ink">
            {formatPrice(producte.preu)}
          </p>
        </div>

        <div class="flex items-center gap-2 text-sm text-muted">
          <Icon name="clock" class="size-4 text-muted-2" />
          {formatDuration(producte.durada)}
        </div>

        <a
          href={`/producte/${producte.id}`}
          class="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-brand-contrast transition hover:bg-brand-strong"
        >
          Veure detall
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </article>
  );
}
