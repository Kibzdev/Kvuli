"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  createTechStackItem,
  updateTechStackItem,
  deleteTechStackItem,
  TECH_STACK_LAYERS,
  type TechStackLayer,
  type TechStackItem,
} from "@/lib/api/tech-stack-items";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewStackItemForm.module.css";

// /admin/tech-stack/new and /admin/tech-stack/[id] — create or edit one
// tech_stack_items row. One component, two modes: pass an `item` prop to
// edit an existing row (adds a Delete action and switches Save to PATCH);
// omit it to create. Uses the same editor layout as New Case Study/New
// Service (AdminEditorShell.module.css).
//
// No status/draft field and no publish step (doc §1) — a saved item is
// live immediately, so there's a single Save action, not Save
// Draft/Publish. `slug` is a hard requirement, not optional (doc §4).

const LAYER_LABELS: Record<TechStackLayer, string> = {
  frontend: "Frontend",
  backend: "Backend",
  data: "Data",
  realtime_payments: "Realtime & Payments",
  maps_storage: "Maps & Storage",
  deploy: "Deploy",
  ai: "AI",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

interface StackItemFormProps {
  /** Present => edit mode (PATCH + Delete). Absent => create mode (POST). */
  item?: TechStackItem;
}

const StackItemForm = ({ item }: StackItemFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(item);

  const [name, setName] = useState(item?.name ?? "");
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [layer, setLayer] = useState<TechStackLayer | null>(item?.layer ?? null);
  const [seoTitle, setSeoTitle] = useState(item?.seoTitle ?? "");
  const [isAddon, setIsAddon] = useState(item?.isAddon ?? false);
  const [sortOrder, setSortOrder] = useState(item?.sortOrder ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleNameChange = (value: string) => {
    setName(value);
    setSlug(slugify(value));
  };

  const handleSave = async () => {
    if (submitting) return;

    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }
    if (!layer) {
      toast.error("Pick a layer.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        layer,
        isAddon,
        seoTitle: seoTitle.trim() || undefined,
        sortOrder,
      };

      if (isEdit && item) {
        await updateTechStackItem(item.id, payload);
        toast.success("Tech stack item updated.");
      } else {
        await createTechStackItem(payload);
        toast.success("Tech stack item saved.");
      }

      router.push("/admin/tech-stack");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the tech stack item.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item || deleting) return;
    if (!window.confirm(`Delete "${item.name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteTechStackItem(item.id);
      toast.success("Tech stack item deleted.");
      router.push("/admin/tech-stack");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the tech stack item.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/tech-stack" className={shared.crumbLink}>Tech Stack</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? item!.name : "New Tech Item"}</span>
        </div>
        <div className={shared.topbarActions}>
          <span className={shared.statusPill}>{isEdit ? "● Editing" : "● Unsaved"}</span>
          {isEdit && (
            <button
              type="button"
              className={cn(shared.btn, shared.btnDanger)}
              onClick={handleDelete}
              disabled={deleting || submitting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
          <button
            type="button"
            className={cn(shared.btn, shared.btnPrimary)}
            onClick={handleSave}
            disabled={submitting || deleting}
          >
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Save"}
          </button>
        </div>
      </div>

      <form className={shared.page} onSubmit={(e) => e.preventDefault()}>
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Tech Item" : "New Tech Item"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>tech_stack_items</code> — {isEdit ? "Save changes updates" : "Save creates"}{" "}
          the row via <code>{isEdit ? "PATCH" : "POST"} /api/admin/tech-stack-items</code>. No
          draft/publish step: once saved, it&apos;s immediately reused by the Work and Services
          modules&apos; tech pickers.
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Stack item details</div>
            <div className={shared.cardHint}>
              The name and slug drive the Work/Services tech pickers and the /work?tech=:slug filter.
            </div>

            <div className={shared.field}>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                placeholder="e.g. Next.js"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <input
                type="text"
                id="slug"
                placeholder="nextjs"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <div className={shared.help}>
                Auto-generated from the name — edit if you need a different value. Required: this is
                what <code>/work?tech=:slug</code> matches against, and an untaggable item can&apos;t be
                picked from the Work or Services modules.
              </div>
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="seoTitle">
                SEO title <span className={shared.opt}>optional</span>
              </label>
              <input
                type="text"
                id="seoTitle"
                placeholder="e.g. Next.js Developers — Kvuli"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
              />
              <div className={shared.help}>
                Populates the <code>&lt;title&gt;</code> on the <code>/work?tech=:slug</code> filtered
                view (e.g. &quot;Next.js Developers&quot;).
              </div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Layer</div>
            <div className={shared.cardHint}>
              Which of the 7 groups this belongs to on the Tech Stack tab. Required.
            </div>
            <div className={shared.tagPicker}>
              {TECH_STACK_LAYERS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={cn(shared.tagChip, layer === value && shared.tagChipSelected)}
                  onClick={() => setLayer(value)}
                  aria-pressed={layer === value}
                >
                  <span className={shared.dot} />
                  {LAYER_LABELS[value]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* SIDEBAR */}
        <div>
          <div className={shared.sideCard}>
            <div className={shared.card}>
              <div className={shared.cardTitle}>Add-on</div>
              <div className={styles.toggleRow}>
                <div className={styles.toggleText}>
                  <div className={styles.toggleLabel}>Mark as add-on</div>
                  <div className={styles.toggleDesc}>
                    Shown as an optional extra rather than a core stack item.
                  </div>
                </div>
                <button
                  type="button"
                  className={cn(styles.switch, isAddon && styles.switchOn)}
                  role="switch"
                  aria-checked={isAddon}
                  onClick={() => setIsAddon((prev) => !prev)}
                >
                  <span className={cn(styles.switchThumb, isAddon && styles.switchOnThumb)} />
                </button>
              </div>
            </div>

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
                <div className={shared.help}>Lower numbers appear first within their layer group.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{item?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{item?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default StackItemForm;
