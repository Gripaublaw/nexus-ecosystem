/**
 * Layout shell compartit per totes les rutes del dashboard de Viatges.
 */

import type { ComponentChildren } from "preact";
import { Head } from "fresh/runtime";
import { t, type TranslationKey } from "../lib/i18n.ts";
import Sidebar from "../islands/SidebarNav.tsx";
import Header from "../islands/Header.tsx";

export interface ViatgesShellProps {
  active: string;
  titleKey: TranslationKey;
  fullBleed?: boolean;
  children: ComponentChildren;
}

export function ViatgesShell(props: ViatgesShellProps) {
  const fullBleed = props.fullBleed ?? false;

  return (
    <div
      class={fullBleed
        ? "h-dvh overflow-hidden bg-base text-body"
        : "min-h-dvh bg-base text-body"}
    >
      <Head>
        <title>{`${t("ca", props.titleKey)} · Viatges`}</title>
        <meta name="color-scheme" content="dark light" />
      </Head>
      <div
        class={fullBleed
          ? "flex h-full min-h-0 flex-col lg:flex-row"
          : "flex min-h-dvh flex-col lg:flex-row"}
      >
        <Sidebar active={props.active} ecosystemName="Web de Viatges" />
        <div class="flex min-h-0 min-w-0 flex-1 flex-col">
          <Header pageTitle={t("ca", props.titleKey)} />
          <main
            class={fullBleed
              ? "min-h-0 flex-1 overflow-hidden"
              : "flex-1 px-4 py-6 sm:px-6 sm:py-8"}
          >
            {props.children}
          </main>
        </div>
      </div>
    </div>
  );
}

export function PageHeading(
  props: { title: string; subtitle: string; actions?: ComponentChildren },
) {
  return (
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0 max-w-2xl">
        <h2 class="font-display text-xl font-semibold tracking-tight text-strong sm:text-2xl">
          {props.title}
        </h2>
        <p class="mt-1 text-sm text-muted">{props.subtitle}</p>
      </div>
      {props.actions && (
        <div class="flex items-center gap-2">{props.actions}</div>
      )}
    </div>
  );
}
