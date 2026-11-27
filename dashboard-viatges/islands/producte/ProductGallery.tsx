import { useEffect, useState } from "preact/hooks";
import type { GalleryImage } from "./types.ts";

export interface ProductGalleryProps {
  images: GalleryImage[];
}

export default function ProductGallery({ images }: ProductGalleryProps) {
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  return (
    <section class="bg-surface-2 py-16 sm:py-24">
      <div class="mx-auto max-w-6xl px-5 sm:px-8">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div class="max-w-2xl">
            <p class="text-xs font-semibold uppercase tracking-[0.32em] text-brand">
              Galeria
            </p>
            <h2 class="mt-4 font-serif text-4xl leading-tight tracking-tight text-strong sm:text-5xl">
              El paisatge, en imatges
            </h2>
          </div>
          <p class="max-w-sm text-sm leading-relaxed text-muted">
            Una selecció visual dels indrets que donen forma a aquesta
            experiència.
          </p>
        </div>

        {images.length === 0
          ? (
            <div class="mt-10 flex min-h-64 items-center justify-center rounded-[2rem] border border-dashed border-line bg-surface p-8 text-center">
              <div>
                <span class="mx-auto grid size-14 place-items-center rounded-full bg-surface-2 text-muted">
                  <svg
                    viewBox="0 0 24 24"
                    class="size-6"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 5.5h16v13H4zM4 15l4.5-4.2L14 16M14.2 12.6l2.4-2.2L20 13.6M15.5 8.6h.01" />
                  </svg>
                </span>
                <p class="mt-4 font-serif text-2xl text-strong">
                  Imatges properament
                </p>
                <p class="mt-2 text-sm text-muted">
                  Estem preparant la galeria d'aquesta ruta.
                </p>
              </div>
            </div>
          )
          : (
            <div class="mt-10 grid auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[200px] md:grid-cols-4 md:gap-4">
              {images.map((image, index) => {
                const span = index === 0
                  ? "col-span-2 row-span-2"
                  : index === 3
                  ? "md:col-span-2"
                  : "";
                return (
                  <button
                    key={`${image.url}-${index}`}
                    type="button"
                    onClick={() => setSelected(image.url)}
                    class={`group relative overflow-hidden rounded-[1.25rem] bg-surface-2 ${span}`}
                    aria-label={image.titol
                      ? `Amplia la imatge: ${image.titol}`
                      : "Amplia la imatge"}
                  >
                    <img
                      src={image.url}
                      alt={image.titol ?? ""}
                      loading="lazy"
                      class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <span class="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(45,42,38,0.65))] opacity-70 transition group-hover:opacity-100" />
                    {image.titol && (
                      <span class="absolute inset-x-0 bottom-0 translate-y-2 p-4 text-left font-serif text-lg text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                        {image.titol}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
      </div>

      {selected && (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-strong/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            class="absolute right-5 top-5 grid size-11 place-items-center rounded-full border border-white/30 bg-white/10 text-2xl text-white transition hover:bg-white/20"
            aria-label="Tanca la imatge"
          >
            ×
          </button>
          <img
            src={selected}
            alt=""
            class="max-h-[90vh] max-w-[95vw] rounded-2xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
