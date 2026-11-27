/**
 * routes/admin/fonts.tsx — Fonts de dades de la Web de Viatges
 */

import { define } from "../../utils.ts";
import { PageHeading, ViatgesShell } from "../../components/ViatgesShell.tsx";
import FontsDadesTable from "../../islands/fonts/FontsDadesTable.tsx";
import { errorKey, type FontDadaRow, listFontsDades } from "../../lib/api.ts";
import type { TranslationKey } from "../../lib/i18n.ts";

export default define.page(async function FontsDades() {
  let rows: FontDadaRow[] = [];
  let error: TranslationKey | null = null;

  try {
    rows = await listFontsDades();
  } catch (err) {
    error = errorKey(err);
  }

  return (
    <ViatgesShell active="/admin/fonts" titleKey="nav.dataSources">
      <PageHeading
        title="Fonts de dades"
        subtitle="Registre de fonts externes, llicències i prioritats d'ús per a la Web de Viatges."
      />
      <FontsDadesTable initialRows={rows} error={error} />
    </ViatgesShell>
  );
});
