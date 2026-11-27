import { useState } from "preact/hooks";
import { Icon } from "../../components/Icon.tsx";
import type { ItineraryItem } from "./types.ts";

export interface ProductItineraryProps {
  items: ItineraryItem[];
}

export default function ProductItinerary({ items }: ProductItineraryProps) {
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  return (
    <section class="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
      <div class="max-w-2xl">
        <p class="text-xs font-semibold uppercase tracking-[0.32em] text-brand">
          L'itinerari
        </p>
        <h2 class="mt-4 font-serif text-4xl leading-tight tracking-tight text-strong sm:text-5xl">
          Les etapes del viatge
        </h2>
        <p class="mt-4 text-base leading-relaxed text-muted">
          Desplega cada parada per descobrir la història, el paisatge i els
          detalls que fan única aquesta ruta.
        </p>
      </div>

      {items.length === 0
        ? (
          <div class="mt-10 rounded-[2rem] border border-dashed border-line bg-surface/60 p-10 text-center text-muted">
            Encara estem acabant de detallar les etapes d'aquesta ruta.
          </div>
        )
        : (
          <ol class="mt-12 space-y-5">
            {items.map((item, index) => {
              const open = openId === item.id;
              return (
                <li
                  key={item.id}
                  class="group relative overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-[0_18px_55px_-38px_rgba(45,42,38,0.35)] transition hover:border-brand/40"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : item.id)}
                    aria-expanded={open}
                    aria-controls={`etapa-${item.id}`}
                    class="flex w-full items-center gap-4 p-4 text-left sm:gap-6 sm:p-6"
                  >
                    <div class="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-surface-2 sm:size-24">
                      {item.imageUrl
                        ? (
                          <img
                            src={item.imageUrl}
                            alt=""
                            loading="lazy"
                            class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        )
                        : (
                          <div class="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#e89c7c,#bf5a34)] font-serif text-2xl italic text-white">
                            {index + 1}
                          </div>
                        )}
                    </div>

                    <div class="min-w-0 flex-1">
                      <p class="text-[10px] font-semibold uppercase tracking-[0.28em] text-brand">
                        Etapa {String(index + 1).padStart(2, "0")}
                      </p>
                      <h3 class="mt-2 font-serif text-2xl leading-tight text-strong sm:text-3xl">
                        {item.nom}
                      </h3>
                      {!open && (
                        <p class="mt-2 line-clamp-1 text-sm text-muted">
                          {item.text}
                        </p>
                      )}
                    </div>

                    <span class="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-muted transition group-hover:bg-brand-soft">
                      <Icon
                        name={open ? "arrow-up" : "arrow-down"}
                        class="size-4"
                      />
                    </span>
                  </button>

                  <div
                    id={`etapa-${item.id}`}
                    class={`grid transition-all duration-300 ease-out ${
                      open
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div class="overflow-hidden">
                      <div class="border-t border-line px-4 pb-6 pt-5 sm:px-6 sm:pl-[8.5rem]">
                        <p class="whitespace-pre-line text-[0.98rem] leading-7 text-body">
                          {item.text}
                        </p>
                        {item.codiPublic && (
                          <p class="mt-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-2">
                            Codi {item.codiPublic}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
    </section>
  );
}
