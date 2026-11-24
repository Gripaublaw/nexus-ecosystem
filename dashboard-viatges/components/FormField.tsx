import type { ComponentChildren } from "preact";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | false;
  hint?: string;
  children: ComponentChildren;
}) {
  return (
    <label class="grid gap-1.5">
      <span class="text-xs font-semibold tracking-[0.06em] text-muted uppercase">
        {label}
      </span>
      {children}
      {error && <span class="text-xs font-medium text-danger-ink">{error}
      </span>}
      {!error && hint && <span class="text-xs text-muted-2">{hint}</span>}
    </label>
  );
}

/** Shared input skin; `invalid` switches to the danger border. */
export function inputClass(invalid: boolean) {
  return `min-h-10 w-full rounded-md border bg-surface-2 px-3 text-sm text-body placeholder:text-muted-2 focus:outline-none ${
    invalid
      ? "border-danger focus:border-danger"
      : "border-line focus:border-brand"
  }`;
}
