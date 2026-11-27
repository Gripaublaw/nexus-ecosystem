/**
 * Fonts de dades table island: registre de fonts externes amb formulari
 * no controlat per crear i editar, i confirmació per eliminar.
 */

import { useSignal } from "@preact/signals";
import { t, type TranslationKey } from "../../lib/i18n.ts";
import {
  ApiError,
  createFontDada,
  deleteFontDada,
  type FontDadaInput,
  type FontDadaRow,
  updateFontDada,
} from "../../lib/api.ts";
import { ActionButton } from "../../components/ActionButton.tsx";
import { Card, EmptyState } from "../../components/Card.tsx";
import { CELL, DataTable, RowActions } from "../../components/DataTable.tsx";
import { FeedbackBanner } from "../../components/FeedbackBanner.tsx";
import { Icon } from "../../components/Icon.tsx";
import { Modal } from "../../components/Modal.tsx";
import { StatusBadge, type StatusTone } from "../../components/StatusBadge.tsx";
import { Field, inputClass } from "../../components/FormField.tsx";
import { locale } from "../state.ts";

const FONTS_PATH = "/admin/fonts";
const FORM_ID = "font-dada-form";
const LINK_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-body transition-colors hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-none";

const PRIORITY_OPTIONS = ["Alta", "Mitjana", "Baixa"] as const;
const PRIORITY_KEY: Record<string, TranslationKey> = {
  Alta: "dataSources.priority.alta",
  Mitjana: "dataSources.priority.mitjana",
  Baixa: "dataSources.priority.baixa",
};
const PRIORITY_TONE: Record<string, StatusTone> = {
  Alta: "success",
  Mitjana: "warning",
  Baixa: "neutral",
};

export interface FontsDadesTableProps {
  initialRows: FontDadaRow[];
  error?: TranslationKey | null;
}

type FieldErrors = Partial<
  Record<"nom" | "url" | "tipusDades" | "territori", TranslationKey>
>;

export default function FontsDadesTable(
  { initialRows, error: loadError }: FontsDadesTableProps,
) {
  const current = locale.value;

  const rows = useSignal<FontDadaRow[]>(initialRows);
  const formOpen = useSignal(false);
  const formRef = useSignal<HTMLFormElement | null>(null);
  const editingId = useSignal<number | null>(null);
  const submitting = useSignal(false);
  const fieldErrors = useSignal<FieldErrors>({});
  const formError = useSignal<string | null>(null);
  const notice = useSignal<string | null>(null);
  const error = useSignal<string | null>(null);

  const confirmId = useSignal<number | null>(null);
  const deletingId = useSignal<number | null>(null);

  function priorityLabel(value: string) {
    const key = PRIORITY_KEY[value];
    return key ? t(current, key) : value;
  }

  function priorityTone(value: string) {
    return PRIORITY_TONE[value] ?? "neutral";
  }

  function dataSourceError(err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === 0) return t(current, "error.network");
      if (err.status === 404) {
        return t(current, "dataSources.error.notFound");
      }
      if (err.status === 400) return err.message;
      return t(current, "error.server");
    }
    return t(current, "error.unknown");
  }

  function emptyState() {
    if (loadError) {
      return (
        <EmptyState
          icon="alert"
          title={t(current, "dataSources.error.title")}
          body={t(current, "dataSources.error.body")}
          action={
            <a href={FONTS_PATH} class={LINK_BUTTON}>
              {t(current, "action.retry")}
            </a>
          }
        />
      );
    }

    return (
      <EmptyState
        icon="database"
        title={t(current, "dataSources.empty.title")}
        body={t(current, "dataSources.empty.body")}
        action={
          <ActionButton icon="plus" onClick={openCreate}>
            {t(current, "dataSources.add")}
          </ActionButton>
        }
      />
    );
  }

  function closeForm() {
    formOpen.value = false;
    formRef.value?.reset();
    editingId.value = null;
    fieldErrors.value = {};
    formError.value = null;
  }

  function openCreate() {
    closeForm();
    error.value = null;
    formOpen.value = true;
  }

  function validate(
    nom: string,
    url: string,
    tipusDades: string,
    territori: string,
  ) {
    const next: FieldErrors = {};
    if (nom === "") next.nom = "error.required";
    if (tipusDades === "") next.tipusDades = "error.required";
    if (territori === "") next.territori = "error.required";
    if (url === "") {
      next.url = "error.required";
    } else if (!/^https?:\/\/\S+$/i.test(url)) {
      next.url = "dataSources.error.url";
    }
    fieldErrors.value = next;
    return Object.keys(next).length === 0;
  }

  async function submitForm(e: Event) {
    e.preventDefault();
    if (submitting.value) return;

    const form = document.getElementById(FORM_ID) as HTMLFormElement;
    if (!form) return;

    const formData = new FormData(form);
    const read = (name: string) => String(formData.get(name) ?? "").trim();
    const nom = read("nom");
    const url = read("url");
    const tipusDades = read("tipus_dades");
    const territori = read("territori");
    const llicencia = read("llicencia");
    const prioritat = read("prioritat") || "Mitjana";
    const notes = read("notes");

    if (!validate(nom, url, tipusDades, territori)) return;

    const input: FontDadaInput = {
      nom,
      url,
      tipusDades,
      territori,
      llicencia: llicencia === "" ? null : llicencia,
      prioritat,
      notes: notes === "" ? null : notes,
    };

    submitting.value = true;
    formError.value = null;
    error.value = null;
    try {
      if (editingId.value !== null) {
        const updated = await updateFontDada(editingId.value, input);
        rows.value = rows.value.map((row) =>
          row.id === updated.id ? updated : row
        );
        notice.value = `${t(current, "state.saved")} · ${updated.nom}`;
      } else {
        const created = await createFontDada(input);
        rows.value = [...rows.value, created];
        notice.value = `${t(current, "state.saved")} · ${created.nom}`;
      }
      closeForm();
    } catch (err) {
      formError.value = dataSourceError(err);
    } finally {
      submitting.value = false;
    }
  }

  function openEdit(row: FontDadaRow) {
    editingId.value = row.id;
    fieldErrors.value = {};
    formError.value = null;
    error.value = null;
    formOpen.value = true;

    requestAnimationFrame(() => {
      const form = formRef.value;
      if (!form || editingId.value !== row.id) return;
      (form.elements.namedItem("nom") as HTMLInputElement).value = row.nom;
      (form.elements.namedItem("url") as HTMLInputElement).value = row.url;
      (form.elements.namedItem("tipus_dades") as HTMLInputElement).value =
        row.tipusDades;
      (form.elements.namedItem("territori") as HTMLInputElement).value =
        row.territori;
      (form.elements.namedItem("llicencia") as HTMLInputElement).value =
        row.llicencia ?? "";
      (form.elements.namedItem("prioritat") as HTMLSelectElement).value =
        row.prioritat;
      (form.elements.namedItem("notes") as HTMLTextAreaElement).value =
        row.notes ?? "";
    });
  }

  async function confirmDelete() {
    const id = confirmId.value;
    if (id === null || deletingId.value !== null) return;

    const target = rows.value.find((row) => row.id === id);
    deletingId.value = id;
    error.value = null;
    try {
      await deleteFontDada(id);
      rows.value = rows.value.filter((row) => row.id !== id);
      notice.value = `${target?.nom ?? ""} — ${
        t(current, "dataSources.deleted")
      }`;
      confirmId.value = null;
    } catch (err) {
      error.value = dataSourceError(err);
      confirmId.value = null;
    } finally {
      deletingId.value = null;
    }
  }

  const busyCell = deletingId.value !== null;

  return (
    <Card class="overflow-hidden">
      <div class="flex flex-wrap items-center gap-3 border-b border-line p-3 sm:p-4">
        <div class="min-w-0 flex-1">
          <p class="font-display text-sm font-semibold text-strong">
            {t(current, "dataSources.title")}
          </p>
          <p class="mt-1 text-xs text-muted">
            {t(current, "dataSources.subtitle")}
          </p>
        </div>
        <ActionButton
          variant="primary"
          icon="plus"
          onClick={openCreate}
        >
          {t(current, "dataSources.add")}
        </ActionButton>
      </div>

      {loadError && (
        <FeedbackBanner
          edge
          tone="danger"
          message={t(current, loadError)}
        />
      )}

      {error.value && (
        <FeedbackBanner
          edge
          tone="danger"
          message={error.value}
          onDismiss={() => (error.value = null)}
          dismissLabel={t(current, "action.dismiss")}
        />
      )}

      {notice.value && (
        <FeedbackBanner
          edge
          tone="success"
          message={notice.value}
          onDismiss={() => (notice.value = null)}
          dismissLabel={t(current, "action.dismiss")}
        />
      )}

      <DataTable
        caption={t(current, "dataSources.title")}
        columns={[
          t(current, "dataSources.field.name"),
          t(current, "dataSources.field.dataType"),
          t(current, "dataSources.field.territory"),
          t(current, "dataSources.field.license"),
          t(current, "dataSources.field.priority"),
          t(current, "dataSources.field.notes"),
          t(current, "table.actions"),
        ]}
        empty={rows.value.length === 0 ? emptyState() : undefined}
        footer={
          <>
            <span>
              {t(current, "table.showing")} {rows.value.length}{" "}
              {t(current, "table.results")}
            </span>
            <span class="font-mono text-[0.6875rem] text-muted-2">
              {t(current, "dataSources.title")}
            </span>
          </>
        }
        rows={rows.value.map((row) => (
          <tr
            key={row.id}
            class="group transition-colors hover:bg-surface-2/70"
          >
            <td class={CELL}>
              <p class="font-medium text-strong">{row.nom}</p>
              <a
                href={row.url}
                target="_blank"
                rel="noreferrer"
                class="mt-0.5 inline-flex max-w-[18rem] items-center gap-1 truncate font-mono text-xs text-muted hover:text-brand-ink"
              >
                <span class="truncate">{row.url}</span>
                <Icon name="external" class="size-3 shrink-0" />
              </a>
            </td>
            <td class={CELL}>
              <p class="max-w-[14rem] text-sm text-muted">
                {row.tipusDades}
              </p>
            </td>
            <td class={CELL}>
              <span class="text-sm text-body">{row.territori}</span>
            </td>
            <td class={CELL}>
              {row.llicencia
                ? (
                  <span class="inline-flex rounded border border-line bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">
                    {row.llicencia}
                  </span>
                )
                : <span class="text-muted-2">—</span>}
            </td>
            <td class={CELL}>
              <StatusBadge
                label={priorityLabel(row.prioritat)}
                tone={priorityTone(row.prioritat)}
              />
            </td>
            <td class={CELL}>
              <p
                class="max-w-[14rem] truncate text-xs text-muted"
                title={row.notes ?? ""}
              >
                {row.notes || "—"}
              </p>
            </td>
            <td class={`${CELL} text-right`}>
              <RowActions
                editLabel={t(current, "action.edit")}
                deleteLabel={t(current, "action.delete")}
                busy={busyCell}
                deleting={deletingId.value === row.id}
                onEdit={() => openEdit(row)}
                onDelete={() => (confirmId.value = row.id)}
              />
            </td>
          </tr>
        ))}
      />

      <Modal
        open={formOpen.value}
        title={editingId.value !== null
          ? t(current, "action.edit")
          : t(current, "dataSources.add")}
        description={editingId.value !== null
          ? t(current, "dataSources.form.editHint")
          : t(current, "dataSources.form.createHint")}
        onClose={closeForm}
        closeLabel={t(current, "form.close")}
        footer={
          <>
            <ActionButton onClick={closeForm} disabled={submitting.value}>
              {t(current, "action.cancel")}
            </ActionButton>

            <ActionButton
              variant="primary"
              icon={editingId.value !== null ? "check" : "plus"}
              type="submit"
              loading={submitting.value}
              onClick={() => formRef.value?.requestSubmit()}
            >
              {submitting.value
                ? editingId.value !== null
                  ? t(current, "state.saving")
                  : t(current, "state.creating")
                : editingId.value !== null
                ? t(current, "action.save")
                : t(current, "dataSources.form.submit")}
            </ActionButton>
          </>
        }
      >
        <form
          id={FORM_ID}
          ref={(el) => {
            formRef.value = el;
          }}
          class="grid gap-4"
          onSubmit={submitForm}
        >
          {formError.value && (
            <FeedbackBanner
              tone="danger"
              message={formError.value}
              onDismiss={() => (formError.value = null)}
              dismissLabel={t(current, "action.dismiss")}
            />
          )}

          <fieldset disabled={submitting.value} class="grid gap-4">
            <Field
              label={t(current, "dataSources.field.name")}
              error={fieldErrors.value.nom &&
                t(current, fieldErrors.value.nom)}
            >
              <input
                type="text"
                name="nom"
                required
                maxLength={200}
                class={inputClass(!!fieldErrors.value.nom)}
              />
            </Field>

            <Field
              label={t(current, "dataSources.field.url")}
              error={fieldErrors.value.url &&
                t(current, fieldErrors.value.url)}
            >
              <input
                type="url"
                name="url"
                required
                placeholder="https://example.org"
                class={inputClass(!!fieldErrors.value.url)}
              />
            </Field>

            <Field
              label={t(current, "dataSources.field.dataType")}
              error={fieldErrors.value.tipusDades &&
                t(current, fieldErrors.value.tipusDades)}
            >
              <input
                type="text"
                name="tipus_dades"
                required
                maxLength={300}
                placeholder="Hidrografia, límits, punts d'interès"
                class={inputClass(!!fieldErrors.value.tipusDades)}
              />
            </Field>

            <Field
              label={t(current, "dataSources.field.territory")}
              error={fieldErrors.value.territori &&
                t(current, fieldErrors.value.territori)}
            >
              <input
                type="text"
                name="territori"
                required
                maxLength={100}
                placeholder="Catalunya"
                class={inputClass(!!fieldErrors.value.territori)}
              />
            </Field>

            <Field
              label={t(current, "dataSources.field.license")}
              hint={t(current, "dataSources.form.optional")}
            >
              <input
                type="text"
                name="llicencia"
                maxLength={100}
                placeholder="Oberta, ODbL, Restringida…"
                class={inputClass(false)}
              />
            </Field>

            <Field label={t(current, "dataSources.field.priority")}>
              <select name="prioritat" class={inputClass(false)}>
                {PRIORITY_OPTIONS.map((value) => (
                  <option
                    key={value}
                    value={value}
                    selected={value === "Mitjana"}
                  >
                    {priorityLabel(value)}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={t(current, "dataSources.field.notes")}
              hint={t(current, "dataSources.form.optional")}
            >
              <textarea
                name="notes"
                rows={3}
                maxLength={1000}
                class={`${inputClass(false)} min-h-24 py-2`}
              />
            </Field>
          </fieldset>
        </form>
      </Modal>

      <Modal
        open={confirmId.value !== null}
        title={t(current, "confirm.deleteDataSource")}
        description={t(current, "confirm.deleteHint")}
        onClose={() => (confirmId.value = null)}
        closeLabel={t(current, "action.cancel")}
        footer={
          <>
            <ActionButton
              onClick={() => (confirmId.value = null)}
              disabled={deletingId.value !== null}
            >
              {t(current, "action.cancel")}
            </ActionButton>
            <ActionButton
              variant="danger"
              icon="trash"
              loading={deletingId.value !== null}
              onClick={() => void confirmDelete()}
            >
              {deletingId.value !== null
                ? t(current, "state.deleting")
                : t(current, "action.confirm")}
            </ActionButton>
          </>
        }
      >
        <p class="text-sm text-body">
          {rows.value.find((row) => row.id === confirmId.value)?.nom}
        </p>
      </Modal>
    </Card>
  );
}
