import { define } from "../utils.ts";
import { ViatgesShell } from "../components/ViatgesShell.tsx";
import PlanificadorWorkspace from "../islands/planificador/PlanificadorWorkspace.tsx";
import {
  type ElementDetail,
  errorKey,
  listElementsWithGeometry,
} from "../lib/api.ts";
import type { TranslationKey } from "../lib/i18n.ts";

export default define.page(async function Planificador() {
  let elements: ElementDetail[] = [];
  let error: TranslationKey | null = null;

  try {
    elements = await listElementsWithGeometry(200);
  } catch (err) {
    error = errorKey(err);
  }

  return (
    <ViatgesShell
      active="/planificador"
      titleKey="nav.planificador"
      fullBleed
    >
      <PlanificadorWorkspace initialElements={elements} error={error} />
    </ViatgesShell>
  );
});
