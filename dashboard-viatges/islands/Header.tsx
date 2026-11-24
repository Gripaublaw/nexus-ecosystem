import { t } from "../lib/i18n.ts";
import { locale } from "./state.ts";
import LocaleSwitch from "./LocaleSwitch.tsx";
import ThemeToggle from "./ThemeToggle.tsx";

export interface HeaderProps {
  pageTitle: string;
}

export default function Header({ pageTitle }: HeaderProps) {
  const current = locale.value;

  return (
    <header class="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
      <div class="min-w-0 flex-1">
        <p class="text-xs font-medium tracking-wide text-muted uppercase">
          {t(current, "app.tagline")}
        </p>
        <h1 class="truncate font-display text-lg font-semibold text-strong">
          {pageTitle}
        </h1>
      </div>

      <div class="flex items-center gap-2">
        <LocaleSwitch />
        <ThemeToggle />
        <span class="hidden min-h-10 items-center gap-2 rounded-md border border-line bg-surface-2 px-2.5 text-xs font-medium text-muted sm:inline-flex">
          <span class="grid size-6 place-items-center rounded-[5px] bg-brand-soft text-[0.625rem] font-semibold text-brand-ink">
            VT
          </span>
          {t(current, "header.scope")}
        </span>
      </div>
    </header>
  );
}
