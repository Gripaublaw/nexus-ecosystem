/**
 * routes/admin/elements.tsx — Elements de la Web de Viatges
 */

import { define } from "../../utils.ts";
import { PageHeading, ViatgesShell } from "../../components/ViatgesShell.tsx";
import ElementsTable from "../../islands/elements/ElementsTable.tsx";
import {
  type ElementRow,
  ELEMENTS_PAGE_SIZE,
  errorKey,
  listElements,
} from "../../lib/api.ts";
import type { TranslationKey } from "../../lib/i18n.ts";

export default define.page(async function Elements(ctx) {
  const pageParam = ctx.url.searchParams.get("page") ?? "";
  const parsedPage = Number(pageParam);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const categoria = ctx.url.searchParams.get("categoria")?.trim() || undefined;

  let rows: ElementRow[] = [];
  let hasMore = false;
  let error: TranslationKey | null = null;

  try {
    const result = await listElements({
      page,
      pageSize: ELEMENTS_PAGE_SIZE,
      categoria,
    });
    rows = result.rows;
    hasMore = result.hasMore;
  } catch (err) {
    error = errorKey(err);
  }

  return (
    <ViatgesShell active="/admin/elements" titleKey="nav.elements">
      <PageHeading
        title="Elements"
        subtitle="Elements geogràfics i territorials del sistema d'informació geogràfica."
      />
      <ElementsTable
        initialRows={rows}
        page={page}
        hasMore={hasMore}
        categoria={categoria}
        error={error}
      />
    </ViatgesShell>
  );
});
