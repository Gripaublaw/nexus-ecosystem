/**
 * Elements SIG table island: category filter, URL-driven pagination and
 * uncontrolled create/edit/delete forms against the SIG API.
 */

import { useSignal } from "@preact/signals";
import { t, type TranslationKey } from "../../lib/i18n.ts";
import {
  ApiError,
  createElement,
  deleteElement,
  type ElementInput,
  type ElementRow,
  getElement,
  listAllElements,
  updateElement,
} from "../../lib/api.ts";
import { ActionButton } from "../../components/ActionButton.tsx";
import { Card, EmptyState } from "../../components/Card.tsx";
import { CELL, DataTable, RowActions } from "../../components/DataTable.tsx";
import { FeedbackBanner } from "../../components/FeedbackBanner.tsx";
import { GeometryMap } from "../../components/GeometryMap.tsx";
import { Modal } from "../../components/Modal.tsx";
import { Field, inputClass } from "../../components/FormField.tsx";
import { locale } from "../state.ts";

const ELEMENTS_PATH = "/admin/elements";

export interface ElementsTableProps {
  initialRows: ElementRow[];
  page: number;
  hasMore: boolean;
  categoria?: string;
  error?: TranslationKey | null;
}

type FieldErrors = Partial<
  Record<
    "nom" | "categoria" | "codiPublic" | "pareId" | "geometria",
    TranslationKey
  >
>;

const CATEGORY_OPTIONS: { value: string; key: TranslationKey }[] = [
  { value: "zona", key: "elements.category.zona" },
  { value: "patrimoni", key: "elements.category.patrimoni" },
  { value: "servei", key: "elements.category.servei" },
  { value: "conca", key: "elements.category.conca" },
  { value: "municipi", key: "elements.category.municipi" },
  { value: "comarca", key: "elements.category.comarca" },
  { value: "provincia", key: "elements.category.provincia" },
  { value: "pais", key: "elements.category.pais" },
];

const LINK_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-body transition-colors hover:border-brand/40 hover:bg-surface-2 focus-visible:outline-none";

const PAGER =
  "inline-flex min-h-9 items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none";

export default function ElementsTable(
  { initialRows, page, hasMore, categoria, error: loadError }:
    ElementsTableProps,
) {
  const current = locale.value;

  const rows = useSignal<ElementRow[]>(initialRows);
  const formOpen = useSignal(false);
  const formRef = useSignal<HTMLFormElement | null>(null);
  const editingId = useSignal<number | null>(null);
  const editingCategoria = useSignal<string | null>(null);
  const loadingEdit = useSignal(false);
  const submitting = useSignal(false);
  const parentOptions = useSignal<ElementRow[]>([]);
  const parentsLoading = useSignal(false);
  const parentsError = useSignal<string | null>(null);
  const geometryWkt = useSignal("");
  const geometryInput = useSignal<HTMLInputElement | null>(null);
  const fieldErrors = useSignal<FieldErrors>({});
  const formError = useSignal<string | null>(null);
  const notice = useSignal<string | null>(null);
  const error = useSignal<string | null>(null);

  const confirmId = useSignal<number | null>(null);
  const deletingId = useSignal<number | null>(null);

  function pageHref(target: number) {
    const params = new URLSearchParams();
    if (categoria) params.set("categoria", categoria);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `${ELEMENTS_PATH}?${query}` : ELEMENTS_PATH;
  }

  function emptyState() {
    if (loadError) {
      return (
        <EmptyState
          icon="alert"
          title={t(current, "elements.error.title")}
          body={t(current, "elements.error.body")}
          action={
            <a href={pageHref(page)} class={LINK_BUTTON}>
              {t(current, "action.retry")}
            </a>
          }
        />
      );
    }
    if (categoria) {
      return (
        <EmptyState
          icon="map"
          title={t(current, "elements.emptyFiltered.title")}
          body={t(current, "elements.emptyFiltered.body")}
          action={
            <a href={ELEMENTS_PATH} class={LINK_BUTTON}>
              {t(current, "elements.clearFilter")}
            </a>
          }
        />
      );
    }
    if (page > 1) {
      return (
        <EmptyState
          icon="map"
          title={t(current, "elements.empty.title")}
          body={t(current, "elements.empty.body")}
          action={
            <a href={ELEMENTS_PATH} class={LINK_BUTTON}>
              {t(current, "elements.firstPage")}
            </a>
          }
        />
      );
    }
    return (
      <EmptyState
        icon="map"
        title={t(current, "elements.empty.title")}
        body={t(current, "elements.empty.body")}
        action={
          <ActionButton icon="plus" onClick={openCreate}>
            {t(current, "form.newElement")}
          </ActionButton>
        }
      />
    );
  }

  function categoryOptions() {
    const options = CATEGORY_OPTIONS.map((option) => ({
      value: option.value,
      label: t(current, option.key),
    }));
    const extra = editingCategoria.value;
    if (extra && !CATEGORY_OPTIONS.some((option) => option.value === extra)) {
      options.push({ value: extra, label: extra });
    }
    return options;
  }

  async function loadParentOptions() {
    parentsLoading.value = true;
    parentsError.value = null;
    try {
      parentOptions.value = await listAllElements();
    } catch (err) {
      parentsError.value = elementErrorMessage(err);
    } finally {
      parentsLoading.value = false;
    }
  }

  function parentLabel(row: ElementRow) {
    return row.codiPublic ? `${row.nom} · ${row.codiPublic}` : row.nom;
  }

  function parentChoices() {
    const currentId = editingId.value;
    return parentOptions.value.filter((row) => row.id !== currentId);
  }

  function setGeometry(wkt: string) {
    geometryWkt.value = wkt;
    if (geometryInput.value) geometryInput.value.value = wkt;
  }

  function elementErrorMessage(err: unknown) {
    if (err instanceof ApiError) {
      if (err.status === 0) return t(current, "error.network");
      if (err.status === 409) return t(current, "elements.error.duplicate");
      if (err.status === 404) return t(current, "elements.error.notFound");
      if (err.status === 400) return t(current, "elements.error.invalid");
    }
    return t(current, "error.unknown");
  }

  function closeForm() {
    formOpen.value = false;
    formRef.value?.reset();
    editingId.value = null;
    editingCategoria.value = null;
    loadingEdit.value = false;
    fieldErrors.value = {};
    formError.value = null;
    setGeometry("");
  }

  function openCreate() {
    closeForm();
    error.value = null;
    formOpen.value = true;
    void loadParentOptions();
  }

  function validate(
    nom: string,
    categoriaValue: string,
    codiPublic: string,
    pareId: string,
    geometria: string,
  ) {
    const next: FieldErrors = {};
    if (nom.trim() === "") next.nom = "error.required";
    if (categoriaValue.trim() === "") next.categoria = "error.required";
    if (geometria.trim() === "") next.geometria = "error.required";
    if (codiPublic.length > 8) {
      next.codiPublic = "elements.error.publicCode";
    }
    if (pareId !== "" && !/^\d+$/.test(pareId)) {
      next.pareId = "elements.error.parentId";
    } else if (pareId !== "" && Number(pareId) < 1) {
      next.pareId = "elements.error.parentId";
    }
    fieldErrors.value = next;
    return Object.keys(next).length === 0;
  }

  async function submitForm(e: Event) {
    e.preventDefault();
    if (submitting.value || loadingEdit.value || parentsLoading.value) return;

    const form = document.getElementById("element-form") as HTMLFormElement;
    if (!form) return;

    const formData = new FormData(form);
    const read = (name: string) => String(formData.get(name) ?? "").trim();
    const nom = read("nom");
    const categoriaValue = read("categoria");
    const codiPublic = read("codi_public");
    const pareId = read("pare_id");
    const geometria = read("geometria");

    if (!validate(nom, categoriaValue, codiPublic, pareId, geometria)) return;

    const input: ElementInput = {
      nom,
      categoria: categoriaValue,
      codiPublic: codiPublic === "" ? null : codiPublic,
      pareId: pareId === "" ? null : Number(pareId),
      geometria,
    };

    submitting.value = true;
    formError.value = null;
    error.value = null;
    try {
      if (editingId.value !== null) {
        const updated = await updateElement(editingId.value, input);
        rows.value = categoria && updated.categoria !== categoria
          ? rows.value.filter((row) => row.id !== updated.id)
          : rows.value.map((row) => row.id === updated.id ? updated : row);
        parentOptions.value = parentOptions.value.map((row) =>
          row.id === updated.id ? updated : row
        );
        notice.value = `${t(current, "state.saved")} · ${updated.nom}`;
      } else {
        const created = await createElement(input);
        if (!categoria || created.categoria === categoria) {
          rows.value = [...rows.value, created];
        }
        parentOptions.value = [...parentOptions.value, created].sort((a, b) =>
          a.id - b.id
        );
        notice.value = `${t(current, "state.saved")} · ${created.nom}`;
      }
      closeForm();
    } catch (err) {
      formError.value = elementErrorMessage(err);
    } finally {
      submitting.value = false;
    }
  }

  async function openEdit(row: ElementRow) {
    const targetId = row.id;
    editingId.value = targetId;
    editingCategoria.value = row.categoria;
    fieldErrors.value = {};
    formError.value = null;
    error.value = null;
    loadingEdit.value = true;
    formOpen.value = true;

    try {
      const [detail] = await Promise.all([
        getElement(targetId),
        loadParentOptions(),
      ]);
      if (editingId.value !== targetId) return;
      editingCategoria.value = detail.categoria;
      setGeometry(detail.geometria);
      requestAnimationFrame(() => {
        const form = formRef.value;
        if (!form || editingId.value !== targetId) return;
        (form.elements.namedItem("nom") as HTMLInputElement).value = detail.nom;
        (form.elements.namedItem("categoria") as HTMLSelectElement).value =
          detail.categoria;
        (form.elements.namedItem("codi_public") as HTMLInputElement).value =
          detail.codiPublic ?? "";
        (form.elements.namedItem("pare_id") as HTMLSelectElement).value =
          detail.pareId === null ? "" : String(detail.pareId);
      });
    } catch (err) {
      if (editingId.value !== targetId) return;
      error.value = elementErrorMessage(err);
      closeForm();
    } finally {
      if (editingId.value === targetId) loadingEdit.value = false;
    }
  }

  async function confirmDelete() {
    const id = confirmId.value;
    if (id === null || deletingId.value !== null) return;
    const target = rows.value.find((row) => row.id === id);
    deletingId.value = id;
    error.value = null;
    try {
      await deleteElement(id);
      rows.value = rows.value.filter((row) => row.id !== id);
      parentOptions.value = parentOptions.value.filter((row) => row.id !== id);
      notice.value = `${target?.nom ?? ""} — ${t(current, "elements.deleted")}`;
      confirmId.value = null;
    } catch (err) {
      error.value = elementErrorMessage(err);
      confirmId.value = null;
    } finally {
      deletingId.value = null;
    }
  }

  const busyCell = deletingId.value !== null;

  return (
    <Card class="overflow-hidden">
      <div class="flex flex-wrap items-end gap-2 border-b border-line p-3 sm:p-4">
        <form
          method="get"
          action={ELEMENTS_PATH}
          class="flex min-w-0 flex-1 flex-wrap items-end gap-2"
        >
          <label class="min-w-0 flex-1">
            <span class="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-muted uppercase">
              {t(current, "elements.filterCategory")}
            </span>
            <input
              type="search"
              name="categoria"
              value={categoria ?? ""}
              placeholder={t(current, "elements.categoryPlaceholder")}
              class="min-h-10 w-full rounded-md border border-line bg-surface-2 px-3 text-sm text-body placeholder:text-muted-2 focus:border-brand focus:outline-none"
            />
          </label>
          <ActionButton type="submit" icon="search">
            {t(current, "elements.filter")}
          </ActionButton>
          {categoria && (
            <a href={ELEMENTS_PATH} class={LINK_BUTTON}>
              {t(current, "elements.clearFilter")}
            </a>
          )}
        </form>

        <ActionButton
          variant="primary"
          icon="plus"
          class="ml-auto"
          onClick={openCreate}
        >
          {t(current, "form.newElement")}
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
        caption={t(current, "elements.title")}
        columns={[
          t(current, "table.id"),
          t(current, "table.name"),
          t(current, "table.category"),
          t(current, "table.publicCode"),
          t(current, "table.parent"),
          t(current, "table.actions"),
        ]}
        empty={rows.value.length === 0 ? emptyState() : undefined}
        footer={
          <>
            <span>
              {t(current, "elements.page")} {page} · {rows.value.length}{" "}
              {t(current, "table.results")}
            </span>
            <div class="flex items-center gap-2">
              {page > 1
                ? (
                  <a
                    href={pageHref(page - 1)}
                    class={`${PAGER} border-line bg-surface text-body hover:border-brand/40 hover:bg-surface-2`}
                  >
                    {t(current, "action.previous")}
                  </a>
                )
                : (
                  <span
                    aria-disabled="true"
                    class={`${PAGER} border-line/60 bg-surface-2/40 text-muted-2`}
                  >
                    {t(current, "action.previous")}
                  </span>
                )}
              {hasMore
                ? (
                  <a
                    href={pageHref(page + 1)}
                    class={`${PAGER} border-line bg-surface text-body hover:border-brand/40 hover:bg-surface-2`}
                  >
                    {t(current, "action.next")}
                  </a>
                )
                : (
                  <span
                    aria-disabled="true"
                    class={`${PAGER} border-line/60 bg-surface-2/40 text-muted-2`}
                  >
                    {t(current, "action.next")}
                  </span>
                )}
            </div>
          </>
        }
        rows={rows.value.map((row) => (
          <tr
            key={row.id}
            class="group transition-colors hover:bg-surface-2/70"
          >
            <td class={`${CELL} font-mono text-xs text-muted`}>
              {row.id}
            </td>
            <td class={CELL}>
              <p class="font-medium text-strong">{row.nom}</p>
            </td>
            <td class={CELL}>
              <span class="inline-flex rounded border border-line bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">
                {row.categoria}
              </span>
            </td>
            <td class={CELL}>
              {row.codiPublic
                ? (
                  <span class="font-mono text-xs text-body">
                    {row.codiPublic}
                  </span>
                )
                : <span class="text-muted-2">—</span>}
            </td>
            <td class={CELL}>
              {row.pareId === null
                ? <span class="text-muted-2">—</span>
                : (
                  <span class="font-mono text-xs text-body">
                    #{row.pareId}
                  </span>
                )}
            </td>
            <td class={`${CELL} text-right`}>
              <RowActions
                viewLabel={t(current, "action.viewOnMap")}
                editLabel={t(current, "action.edit")}
                deleteLabel={t(current, "action.delete")}
                busy={busyCell}
                deleting={deletingId.value === row.id}
                onView={() => {
                  globalThis.location.href =
                    `/admin/planificador?element=${row.id}`;
                }}
                onEdit={() => {
                  if (row.categoria === "producte") {
                    globalThis.location.href =
                      `/admin/planificador?element=${row.id}&editar=1`;
                    return;
                  }
                  void openEdit(row);
                }}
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
          : t(current, "form.newElement")}
        description={editingId.value !== null
          ? t(current, "elements.form.editHint")
          : t(current, "elements.form.createHint")}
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
              loading={submitting.value || loadingEdit.value ||
                parentsLoading.value}
              onClick={() => formRef.value?.requestSubmit()}
            >
              {loadingEdit.value || parentsLoading.value
                ? t(current, "state.loading")
                : submitting.value
                ? editingId.value !== null
                  ? t(current, "state.saving")
                  : t(current, "state.creating")
                : editingId.value !== null
                ? t(current, "action.save")
                : t(current, "form.submitElement")}
            </ActionButton>
          </>
        }
      >
        <form
          id="element-form"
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

          <fieldset disabled={loadingEdit.value} class="grid gap-4">
            <Field
              label={t(current, "table.name")}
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
              label={t(current, "table.category")}
              error={fieldErrors.value.categoria &&
                t(current, fieldErrors.value.categoria)}
            >
              <select
                name="categoria"
                required
                class={inputClass(!!fieldErrors.value.categoria)}
              >
                <option value="" disabled selected>
                  {t(current, "elements.form.chooseCategory")}
                </option>
                {categoryOptions().map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={t(current, "table.publicCode")}
              hint={t(current, "elements.form.publicCodeHint")}
              error={fieldErrors.value.codiPublic &&
                t(current, fieldErrors.value.codiPublic)}
            >
              <input
                type="text"
                name="codi_public"
                maxLength={8}
                class={inputClass(!!fieldErrors.value.codiPublic)}
              />
            </Field>

            <Field
              label={t(current, "elements.form.parent")}
              hint={parentsLoading.value
                ? t(current, "state.loading")
                : t(current, "elements.form.parentHint")}
              error={fieldErrors.value.pareId
                ? t(current, fieldErrors.value.pareId)
                : parentsError.value ?? undefined}
            >
              <select
                name="pare_id"
                disabled={loadingEdit.value || parentsLoading.value}
                class={inputClass(!!fieldErrors.value.pareId)}
              >
                <option value="" selected>
                  {t(current, "elements.form.noParent")}
                </option>
                {parentChoices().map((row) => (
                  <option key={row.id} value={row.id}>
                    {parentLabel(row)}
                  </option>
                ))}
              </select>
            </Field>

            <div class="grid gap-1.5">
              <span class="text-xs font-semibold tracking-[0.06em] text-muted uppercase">
                {t(current, "elements.form.geometry")}
              </span>
              <GeometryMap
                value={geometryWkt.value}
                onChange={setGeometry}
              />
              <input
                type="hidden"
                name="geometria"
                ref={(el) => {
                  geometryInput.value = el;
                  if (el) el.value = geometryWkt.value;
                }}
              />
              {fieldErrors.value.geometria
                ? (
                  <span class="text-xs font-medium text-danger-ink">
                    {t(current, fieldErrors.value.geometria)}
                  </span>
                )
                : (
                  <span class="text-xs text-muted-2">
                    {t(current, "elements.form.geometryHint")}
                  </span>
                )}
            </div>
          </fieldset>
        </form>
      </Modal>

      <Modal
        open={confirmId.value !== null}
        title={t(current, "confirm.deleteElement")}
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
