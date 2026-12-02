"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  createFeature,
  listFeatures,
  updateFeature,
  deleteFeature,
  updateMatrixCell,
  type Feature,
  type CategoryFeatureValue,
} from "@/lib/api/features";
import { listCategories, type ProjectCategory } from "@/lib/api/categories";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewFeatureForm.module.css";

// /admin/matrix/new + /admin/matrix/[id] — create or edit one `features`
// row, the API-level equivalent of /matrix's <AddFeatureModal>. Uses the
// same editor layout as New Service/New Tech Item
// (AdminEditorShell.module.css) per "FEATURES INFORMATION ARCHITECTURE.md"
// §1/§2. Unified create/edit form — same pattern as VerticalForm/
// CaseStudyForm/ServiceForm/CategoryForm/ClientForm/StackItemForm: an
// optional `feature` prop switches this between create (POST) and edit
// (PATCH + Delete) mode.
//
// No status/draft field (doc §1 lists none) — same as tech_stack_items and
// verticals, a saved feature is immediately live in the library, so there's
// a single Save action here, not Save Draft/Publish.
//
// Create calls POST /api/admin/features (see lib/api/features.ts), which
// also auto-provisions one category_features cell per existing
// project_category, defaulted to 'na' (doc §2). In edit mode those cells
// come back on the `feature.cells` array and are editable right here as
// core/optional/n-a selects, diffed against their original values on save
// and PATCHed individually via updateMatrixCell — same diff-on-save
// approach ServiceForm uses for its tech attach/detach list. This is
// deliberately NOT the full interactive drag-across-rows <MatrixGrid> at
// /admin/matrix (that page still shows a flat feature library table, per
// the scoping decision made when this API was first built) — just enough
// to make editing one feature's row in the matrix a complete CRUD action
// without leaving this form.

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const DESCRIPTION_MAX = 240;

const CELL_VALUES: CategoryFeatureValue[] = ["core", "optional", "na"];
const CELL_LABELS: Record<CategoryFeatureValue, string> = {
  core: "Core",
  optional: "Optional",
  na: "N/A",
};

interface FeatureFormProps {
  feature?: Feature;
}

const FeatureForm = ({ feature }: FeatureFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(feature);

  const [name, setName] = useState(feature?.name ?? "");
  const [slug, setSlug] = useState(feature?.slug ?? "");
  const [group, setGroup] = useState(feature?.group ?? "");
  const [description, setDescription] = useState(feature?.description ?? "");
  const [seoTitle, setSeoTitle] = useState(feature?.seoTitle ?? "");
  const [sortOrder, setSortOrder] = useState(feature?.sortOrder ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [existingGroups, setExistingGroups] = useState<string[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Edit-mode-only: the feature's matrix cells, editable inline.
  const [cellValues, setCellValues] = useState<Record<string, CategoryFeatureValue>>(
    Object.fromEntries((feature?.cells ?? []).map((cell) => [cell.id, cell.value])),
  );

  useEffect(() => {
    let cancelled = false;

    // Groups aren't a separate table — just distinct values already used on
    // other features, offered here as suggestions (doc §2: "existing group
    // or type a new one").
    listFeatures()
      .then((features) => {
        if (cancelled) return;
        const groups = [...new Set(features.map((f) => f.group).filter((g): g is string => Boolean(g)))];
        setExistingGroups(groups.sort());
      })
      .catch(() => {
        // Non-critical — the group field still works as free text without suggestions.
      });

    listCategories()
      .then((cats) => {
        if (cancelled) return;
        setCategories(cats);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load categories.");
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!isEdit) setSlug(slugify(value));
  };

  const handleSave = async () => {
    if (submitting) return;

    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        group: group.trim() || undefined,
        description: description.trim() || undefined,
        seoTitle: seoTitle.trim() || undefined,
        sortOrder,
      };

      if (isEdit && feature) {
        await updateFeature(feature.id, payload);

        // Diff cell values against their original state, only PATCHing the
        // ones actually changed.
        const changedCells = feature.cells.filter((cell) => cellValues[cell.id] !== cell.value);
        await Promise.all(changedCells.map((cell) => updateMatrixCell(cell.id, cellValues[cell.id])));

        toast.success("Feature updated.");
      } else {
        await createFeature(payload);
        toast.success("Feature added to the library.");
      }

      router.push("/admin/matrix");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the feature.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!feature || deleting) return;
    if (!window.confirm(`Delete "${feature.name}"? This removes it from every category's matrix row.`)) return;

    setDeleting(true);
    try {
      await deleteFeature(feature.id);
      toast.success("Feature deleted.");
      router.push("/admin/matrix");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the feature.");
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/matrix" className={shared.crumbLink}>Feature Matrix</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? feature?.name : "New Feature"}</span>
        </div>
        <div className={shared.topbarActions}>
          {isEdit ? (
            <button
              type="button"
              className={cn(shared.btn, shared.btnDanger)}
              onClick={handleDelete}
              disabled={deleting || submitting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          ) : (
            <span className={shared.statusPill}>● Unsaved</span>
          )}
          <button
            type="button"
            className={cn(shared.btn, shared.btnPrimary)}
            onClick={handleSave}
            disabled={submitting || deleting}
          >
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create Feature"}
          </button>
        </div>
      </div>

      <form className={shared.page} onSubmit={(e) => e.preventDefault()}>
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Feature" : "New Feature"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>features</code> — {isEdit ? "Save changes" : "Create Feature"} {isEdit ? "updates" : "inserts"} the row via{" "}
          <code>{isEdit ? "PATCH" : "POST"} /api/admin/features{isEdit ? `/${feature?.id}` : ""}</code>
          {!isEdit && (
            <>, plus one <code>category_features</code> cell per existing category, defaulted to n/a and
            immediately editable from the matrix grid</>
          )}
          .
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Feature details</div>
            <div className={shared.cardHint}>
              The one entity designed to grow without a schema change — adding the 500th feature is
              the same action as adding the 5th.
            </div>

            <div className={shared.field}>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                placeholder="e.g. Real-time Booking Sync"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <input
                type="text"
                id="slug"
                placeholder="real-time-booking-sync"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <div className={shared.help}>
                Auto-generated from the name — what <code>/work?feature=:slug</code> matches against.
                Only library-linked features are filterable this way.
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="group">
                Group <span className={shared.opt}>optional — existing group or type a new one</span>
              </label>
              <input
                type="text"
                id="group"
                list="existing-groups"
                placeholder="e.g. Booking"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
              />
              <datalist id="existing-groups">
                {existingGroups.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
              <div className={shared.help}>
                Not a separate table — just a free-text label the /work?feature checklist groups by.
              </div>
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="description">
                Default description <span className={shared.opt}>optional</span>
              </label>
              <textarea
                id="description"
                maxLength={DESCRIPTION_MAX}
                placeholder="What this feature means, in plain terms — a case study can override this per project."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className={shared.charCount}>{description.length} / {DESCRIPTION_MAX}</div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>SEO title</div>
            <div className={shared.cardHint}>
              <code>/work?feature=:slug</code> is a genuine SEO-capable landing page, not an internal
              filter — same metadata mechanism as Services and Tech Stack.
            </div>
            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="seoTitle">
                SEO title <span className={shared.opt}>optional for now</span>
              </label>
              <input
                type="text"
                id="seoTitle"
                placeholder="e.g. Real-time Booking Sync Developers — Kvuli"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
              />
              <div className={shared.help}>
                Can be left blank while this feature is only used on drafts — required before it can
                be attached to a <em>published</em> case study, enforced when that publish happens.
              </div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Matrix cells</div>
            <div className={shared.cardHint}>
              {isEdit
                ? "One cell per category — set each category's relationship to this feature directly here."
                : "One cell per category is created automatically on save, defaulted to n/a — edit actual values from this form afterward."}
            </div>
            {isEdit && feature ? (
              feature.cells.length === 0 ? (
                <div className={styles.emptyCells}>No categories exist yet — nothing to show.</div>
              ) : (
                <div className={styles.cellPreview}>
                  {feature.cells.map((cell) => (
                    <div key={cell.id} className={styles.cellRow}>
                      <span className={styles.cellCategory}>{cell.categoryName}</span>
                      <select
                        value={cellValues[cell.id] ?? cell.value}
                        onChange={(e) =>
                          setCellValues((prev) => ({ ...prev, [cell.id]: e.target.value as CategoryFeatureValue }))
                        }
                      >
                        {CELL_VALUES.map((v) => (
                          <option key={v} value={v}>{CELL_LABELS[v]}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <>
                {categoriesLoading && <span className={shared.opt}>Loading categories…</span>}
                {!categoriesLoading && categories.length === 0 && (
                  <div className={styles.emptyCells}>No categories exist yet — nothing to provision.</div>
                )}
                {!categoriesLoading && categories.length > 0 && (
                  <div className={styles.cellPreview}>
                    {categories.map((category) => (
                      <div key={category.id} className={styles.cellRow}>
                        <span className={styles.cellCategory}>{category.name}</span>
                        <span className={styles.cellValue}>n/a</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* SIDEBAR */}
        <div>
          <div className={shared.sideCard}>
            <div className={shared.card}>
              <div className={shared.cardTitle}>Sort order</div>
              <div className={shared.field} style={{ marginBottom: 0 }}>
                <input
                  type="number"
                  id="sortOrder"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                />
                <div className={shared.help}>Lower numbers appear first in the library/matrix rows.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{feature?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{feature?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default FeatureForm;
