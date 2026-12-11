import { define } from "../../utils.ts";
import { ViatgesShell } from "../../components/ViatgesShell.tsx";
import PlanificadorWorkspace from "../../islands/planificador/PlanificadorWorkspace.tsx";
import {
  type ElementDetail,
  type ElementRow,
  errorKey,
  listElements,
  listElementsWithGeometry,
  listProductes,
  type ProducteRow,
} from "../../lib/api.ts";
import type { TranslationKey } from "../../lib/i18n.ts";

export default define.page(async function Planificador(ctx) {
  let elements: ElementDetail[] = [];
  let zones: ElementRow[] = [];
  let error: TranslationKey | null = null;
  let productes: ProducteRow[] = [];
  let productesError: TranslationKey | null = null;

  try {
    elements = await listElementsWithGeometry(200);
  } catch (err) {
    error = errorKey(err);
  }

  try {
    zones = (await listElements({ categoria: "zona", pageSize: 200 })).rows;
  } catch {
    zones = [];
  }

  try {
    productes = await listProductes();
  } catch (err) {
    productesError = errorKey(err);
  }

  const elementParam = ctx.url.searchParams.get("element") ?? "";
  const parsedElementId = Number(elementParam);
  const focusElementId = Number.isInteger(parsedElementId) &&
      parsedElementId > 0
    ? parsedElementId
    : null;

  return (
    <ViatgesShell
      active="/admin/planificador"
      titleKey="nav.planificador"
      fullBleed
    >
      <PlanificadorWorkspace
        initialElements={elements}
        initialZones={zones}
        initialProductes={productes}
        focusElementId={focusElementId}
        error={error}
        productesError={productesError}
      />
    </ViatgesShell>
  );
});
