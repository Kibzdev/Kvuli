"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit } from "@/lib/imagekit";
import { createCategory, updateCategory, deleteCategory, type CategoryStatus, type ProjectCategory } from "@/lib/api/categories";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewCategoryForm.module.css";

// /admin/categories/new and /admin/categories/[id] — create or edit one
// project_categories row (one of the 4 build-pattern archetypes). One
// component, two modes: pass a `category` prop to edit an existing row
// (adds a Delete action and switches Save to PATCH); omit it to create.
// Uses the same editor layout as New Service (AdminEditorShell.module.css)
// per "CATEGORIES INFORMATION ARCHITECTURE.md" §1/§2.
//
// Doc §1: "There are always exactly 4 project_categories rows ... this
// module edits them, it does not add or delete rows in normal operation. If
// a 5th archetype is ever needed, that's a deliberate content decision made
// with the Founders" — create/delete still exist here because the doc also
// says "the UI should support add/delete", but it's a break-glass action,
// not a routine one.
//
// Tags (<TagEditor>) and component groups (<ComponentGroupEditor>) are
// deliberately NOT editable here even in edit mode — doc §2 describes both
// as their own dedicated sub-editors (add/reorder/remove, drag-to-reorder,
// 3 group tabs) which is meaningfully more UI than this pass covers; shown
// here as a read-only summary instead, same "read-only until that surface
// exists" treatment as Services' linked-case-studies list.

type IconMode = "emoji" | "upload";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const EMOJI_QUICK_PICKS = ["🛒", "📅", "🏗️", "🤖", "🔌", "💳", "🗂️", "⚙️"];

const DESCRIPTION_MAX = 320;

const looksLikeUrl = (value: string) => /^https?:\/\//.test(value);

interface CategoryFormProps {
  /** Present => edit mode (PATCH/diff + Delete). Absent => create mode (POST). */
  category?: ProjectCategory;
}

const CategoryForm = ({ category }: CategoryFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(category);

  const existingIconIsUrl = Boolean(category?.icon && looksLikeUrl(category.icon));

  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [briefSource, setBriefSource] = useState(category?.briefSource ?? "");

  const [complexity, setComplexity] = useState(category?.complexity ?? "");
  const [deliverableTier, setDeliverableTier] = useState(category?.deliverableTier ?? "");
  const [billingModel, setBillingModel] = useState(category?.billingModel ?? "");
  const [isCrossCutting, setIsCrossCutting] = useState(category?.isCrossCutting ?? false);

  const [status, setStatus] = useState<CategoryStatus>(category?.status ?? "draft");
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0);
  const [submitting, setSubmitting] = useState<CategoryStatus | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [iconMode, setIconMode] = useState<IconMode>(existingIconIsUrl ? "upload" : "emoji");
  const [emoji, setEmoji] = useState(!existingIconIsUrl ? (category?.icon ?? "") : "");
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconUrl, setIconUrl] = useState<string | undefined>(existingIconIsUrl ? category?.icon : undefined);
  const [iconPreview, setIconPreview] = useState<string | null>(existingIconIsUrl ? (category?.icon ?? null) : null);
  const [iconUploading, setIconUploading] = useState(false);
  const [iconProgress, setIconProgress] = useState(0);
  const iconInputRef = useRef<HTMLInputElement>(null);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | undefined>(category?.coverImageUrl ?? undefined);
  const [coverPreview, setCoverPreview] = useState<string | null>(category?.coverImageUrl ?? null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverProgress, setCoverProgress] = useState(0);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Every blob: URL created for a preview (icon or cover), so it can be
  // revoked on unmount regardless of which render created it. Never revoke
  // a real ImageKit URL.
  const objectUrls = useRef<Set<string>>(new Set());
  const trackedObjectUrl = (file: File) => {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    return url;
  };
  const releaseObjectUrl = (url: string) => {
    if (!url.startsWith("blob:")) return;
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  };
  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    setSlug(slugify(value));
  };

  const handleIconChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (iconPreview) releaseObjectUrl(iconPreview);
    setIconFile(file);
    setIconUrl(undefined);
    setIconPreview(trackedObjectUrl(file));
    setIconUploading(true);
    setIconProgress(0);

    try {
      const asset = await uploadToImageKit(file, {
        folder: "/categories/icons",
        onProgress: setIconProgress,
      });
      setIconUrl(asset.url);
      setIconPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Icon upload failed.");
      setIconPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return null;
      });
      setIconFile(null);
      if (iconInputRef.current) iconInputRef.current.value = "";
    } finally {
      setIconUploading(false);
    }
  };

  const handleIconReset = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (iconPreview) releaseObjectUrl(iconPreview);
    setIconFile(null);
    setIconUrl(undefined);
    setIconPreview(null);
    if (iconInputRef.current) iconInputRef.current.value = "";
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (coverPreview) releaseObjectUrl(coverPreview);
    setCoverFile(file);
    setCoverUrl(undefined);
    setCoverPreview(trackedObjectUrl(file));
    setCoverUploading(true);
    setCoverProgress(0);

    try {
      const asset = await uploadToImageKit(file, {
        folder: "/categories/covers",
        onProgress: setCoverProgress,
      });
      setCoverUrl(asset.url);
      setCoverPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Cover image upload failed.");
      setCoverPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return null;
      });
      setCoverFile(null);
      if (coverInputRef.current) coverInputRef.current.value = "";
    } finally {
      setCoverUploading(false);
    }
  };

  const handleCoverReset = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (coverPreview) releaseObjectUrl(coverPreview);
    setCoverFile(null);
    setCoverUrl(undefined);
    setCoverPreview(null);
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  const handleSubmit = async (targetStatus: CategoryStatus) => {
    if (submitting) return;

    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }
    if ((iconMode === "upload" && iconUploading) || coverUploading) {
      toast.error("Wait for the image upload to finish before saving.");
      return;
    }

    setSubmitting(targetStatus);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        briefSource: briefSource.trim() || undefined,
        complexity: complexity.trim() || undefined,
        deliverableTier: deliverableTier.trim() || undefined,
        billingModel: billingModel.trim() || undefined,
        isCrossCutting,
        icon: iconMode === "emoji" ? emoji.trim() || undefined : iconUrl,
        coverImageUrl: coverUrl,
        status: targetStatus,
        sortOrder,
      };

      if (isEdit && category) {
        await updateCategory(category.id, payload);
        toast.success(targetStatus === "published" ? "Category published." : "Draft saved.");
      } else {
        await createCategory(payload);
        toast.success(targetStatus === "published" ? "Category published." : "Draft saved.");
      }

      router.push("/admin/categories");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the category.");
    } finally {
      setSubmitting(null);
    }
  };

  const handleDelete = async () => {
    if (!category || deleting) return;
    if (!window.confirm(`Delete "${category.name}"? This can't be undone — it's one of the 4 build-pattern archetypes.`)) return;

    setDeleting(true);
    try {
      await deleteCategory(category.id);
      toast.success("Category deleted.");
      router.push("/admin/categories");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the category.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/categories" className={shared.crumbLink}>Categories</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? category!.name : "New Category"}</span>
        </div>
        <div className={shared.topbarActions}>
          <span className={shared.statusPill}>{isEdit ? "● Editing" : "● Unsaved"}</span>
          {isEdit && (
            <button
              type="button"
              className={cn(shared.btn, shared.btnDanger)}
              onClick={handleDelete}
              disabled={deleting || submitting !== null}
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
          <button
            type="button"
            className={cn(shared.btn, shared.btnGhost)}
            onClick={() => handleSubmit("draft")}
            disabled={submitting !== null || deleting}
          >
            {submitting === "draft" ? "Saving…" : "Save Draft"}
          </button>
          <button
            type="button"
            className={cn(shared.btn, shared.btnPrimary)}
            onClick={() => handleSubmit("published")}
            disabled={submitting !== null || deleting}
          >
            {submitting === "published" ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>

      <form className={shared.page} onSubmit={(e) => e.preventDefault()}>
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Category" : "New Category"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>project_categories</code> — Save Draft/Publish {isEdit ? "update" : "create"}{" "}
          the row via <code>{isEdit ? "PATCH" : "POST"} /api/admin/categories</code>. In normal
          operation there are always exactly 4 of these (see doc §1).
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Category details</div>
            <div className={shared.cardHint}>
              The internal sales-qualification taxonomy — &quot;what build pattern?&quot;, not a
              marketing category list.
            </div>

            <div className={shared.field}>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                placeholder="e.g. Marketplace/Directory"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <div className={shared.slugRow}>
                <span className={shared.slugPrefix}>categories/</span>
                <input
                  type="text"
                  id="slug"
                  placeholder="marketplace-directory"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div className={shared.help}>
                Auto-generated from the name — the stable key the Feature Matrix columns and any
                case-study category badge key off of. Doc §5: keep it stable once other modules
                depend on it.
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="description">
                Description <span className={shared.opt}>shown on the /services &quot;what we build&quot; card</span>
              </label>
              <textarea
                id="description"
                maxLength={DESCRIPTION_MAX}
                placeholder="What this build pattern is, in plain terms."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className={shared.charCount}>{description.length} / {DESCRIPTION_MAX}</div>
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="briefSource">
                Brief source <span className={shared.opt}>provenance — optional</span>
              </label>
              <input
                type="text"
                id="briefSource"
                placeholder="e.g. elicited from the Northbound Villas + Sarafu briefs"
                value={briefSource}
                onChange={(e) => setBriefSource(e.target.value)}
              />
              <div className={shared.help}>
                Doc §0: this taxonomy is elicited from real client briefs, not guessed — note which
                one(s) grounded this archetype.
              </div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Classification</div>
            <div className={shared.cardHint}>
              Doc §1 names these fields but doesn&apos;t fix their value sets yet — free text for now,
              tighten to a picker once the real taxonomy is confirmed.
            </div>

            <div className={shared.row2}>
              <div className={shared.field}>
                <label htmlFor="complexity">Complexity</label>
                <input
                  type="text"
                  id="complexity"
                  placeholder="e.g. medium"
                  value={complexity}
                  onChange={(e) => setComplexity(e.target.value)}
                />
              </div>
              <div className={shared.field}>
                <label htmlFor="deliverableTier">Deliverable tier</label>
                <input
                  type="text"
                  id="deliverableTier"
                  placeholder="e.g. standard"
                  value={deliverableTier}
                  onChange={(e) => setDeliverableTier(e.target.value)}
                />
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="billingModel">Billing model</label>
              <input
                type="text"
                id="billingModel"
                placeholder="e.g. fixed"
                value={billingModel}
                onChange={(e) => setBillingModel(e.target.value)}
              />
            </div>

            <label className={cn(shared.radioOption, isCrossCutting && shared.radioOptionChecked)} style={{ marginBottom: 0 }}>
              <input
                type="checkbox"
                checked={isCrossCutting}
                onChange={(e) => setIsCrossCutting(e.target.checked)}
              />
              <div>
                <div className={shared.rlabel}>Cross-cutting</div>
                <div className={shared.rdesc}>
                  This archetype cuts across the other 3 rather than being a standalone pitch.
                </div>
              </div>
            </label>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Icon</div>
            <div className={shared.cardHint}>
              An emoji or an uploaded image both work — shown wherever the category is listed.
            </div>

            <div className={shared.iconModeTabs}>
              <button
                type="button"
                className={cn(shared.iconModeTab, iconMode === "emoji" && shared.iconModeTabActive)}
                onClick={() => setIconMode("emoji")}
              >
                Emoji
              </button>
              <button
                type="button"
                className={cn(shared.iconModeTab, iconMode === "upload" && shared.iconModeTabActive)}
                onClick={() => setIconMode("upload")}
              >
                Upload image
              </button>
            </div>

            {iconMode === "emoji" ? (
              <div className={shared.field} style={{ marginBottom: 0 }}>
                <div className={shared.emojiPickerRow}>
                  <div className={shared.emojiPreview}>{emoji || "—"}</div>
                  <input
                    type="text"
                    className={shared.emojiInput}
                    placeholder="Paste an emoji"
                    value={emoji}
                    maxLength={8}
                    onChange={(e) => setEmoji(e.target.value)}
                  />
                </div>
                <div className={shared.emojiQuickPicks}>
                  {EMOJI_QUICK_PICKS.map((e) => (
                    <button
                      key={e}
                      type="button"
                      className={shared.emojiQuickPick}
                      onClick={() => setEmoji(e)}
                      aria-label={`Use ${e}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
                <div className={shared.help}>
                  Or use your OS emoji picker (macOS: Cmd+Ctrl+Space, Windows: Win+.).
                </div>
              </div>
            ) : (
              <label className={cn(shared.uploader, iconPreview && shared.uploaderHasImage)}>
                <input
                  ref={iconInputRef}
                  type="file"
                  accept="image/*"
                  className={shared.uploaderFileInput}
                  onChange={handleIconChange}
                  disabled={iconUploading}
                />
                {iconPreview ? (
                  <>
                    <div className={shared.uploaderPreviewWrap}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads) */}
                      <img src={iconPreview} alt="Icon preview" className={shared.uploaderPreview} />
                      {iconUploading && (
                        <div className={shared.uploadOverlay}>Uploading… {iconProgress}%</div>
                      )}
                    </div>
                    <div className={shared.uploaderReplace}>
                      <span className={shared.uploaderFilename}>
                        {iconUploading ? "Uploading to ImageKit…" : (iconFile?.name ?? "Current icon")}
                      </span>
                      <button
                        type="button"
                        className={shared.linkBtn}
                        onClick={handleIconReset}
                        disabled={iconUploading}
                      >
                        Replace
                      </button>
                    </div>
                  </>
                ) : (
                  <div className={shared.uploaderEmpty}>
                    <div className={shared.uploaderIcon}>＋</div>
                    <div className={shared.uploaderLabel}><strong>Click to upload</strong> an icon image</div>
                    <div className={shared.uploaderSub}>PNG or SVG, square recommended</div>
                  </div>
                )}
              </label>
            )}
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Cover image</div>
            <div className={shared.cardHint}>
              Doc §1/§2: a separate field from the icon — the hero image on the category&apos;s edit
              preview and public card.
            </div>

            <label className={cn(shared.uploader, coverPreview && shared.uploaderHasImage)}>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className={shared.uploaderFileInput}
                onChange={handleCoverChange}
                disabled={coverUploading}
              />
              {coverPreview ? (
                <>
                  <div className={shared.uploaderPreviewWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads) */}
                    <img src={coverPreview} alt="Cover preview" className={shared.uploaderPreview} />
                    {coverUploading && (
                      <div className={shared.uploadOverlay}>Uploading… {coverProgress}%</div>
                    )}
                  </div>
                  <div className={shared.uploaderReplace}>
                    <span className={shared.uploaderFilename}>
                      {coverUploading ? "Uploading to ImageKit…" : (coverFile?.name ?? "Current cover image")}
                    </span>
                    <button
                      type="button"
                      className={shared.linkBtn}
                      onClick={handleCoverReset}
                      disabled={coverUploading}
                    >
                      Replace
                    </button>
                  </div>
                </>
              ) : (
                <div className={shared.uploaderEmpty}>
                  <div className={shared.uploaderIcon}>＋</div>
                  <div className={shared.uploaderLabel}><strong>Click to upload</strong> a cover image</div>
                  <div className={shared.uploaderSub}>16:9 recommended</div>
                </div>
              )}
            </label>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Tags &amp; components</div>
            <div className={shared.cardHint}>
              Read-only here — the &lt;TagEditor&gt; and &lt;ComponentGroupEditor&gt; (core /
              deliverable / stack) aren&apos;t built yet.
            </div>
            {isEdit && (category?.tags?.length || category?.components?.length) ? (
              <div className={styles.tagSummary}>
                {category.tags && category.tags.length > 0 && (
                  <div>
                    <strong>{category.tags.length}</strong> tag{category.tags.length === 1 ? "" : "s"}:{" "}
                    {category.tags.map((t) => t.label).join(", ")}
                  </div>
                )}
                {category.components && category.components.length > 0 && (
                  <div>
                    <strong>{category.components.length}</strong> component{category.components.length === 1 ? "" : "s"}
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.linkedEmpty}>
                {isEdit ? "None added yet — that editor isn't built yet." : "Save this category first — that editor isn't built yet either way."}
              </div>
            )}
          </div>
        </div>

        {/* SIDEBAR */}
        <div>
          <div className={shared.sideCard}>
            <div className={shared.card}>
              <div className={shared.cardTitle}>Status</div>
              <div className={shared.fieldRadioGroup}>
                {(
                  [
                    ["draft", "Draft", "Not visible on the public site"],
                    ["published", "Published", "Live on /services immediately on save"],
                  ] as const
                ).map(([value, label, desc]) => (
                  <label
                    key={value}
                    className={cn(shared.radioOption, status === value && shared.radioOptionChecked)}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={value}
                      checked={status === value}
                      onChange={() => setStatus(value)}
                    />
                    <div>
                      <div className={shared.rlabel}>{label}</div>
                      <div className={shared.rdesc}>{desc}</div>
                    </div>
                  </label>
                ))}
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
                <div className={shared.help}>Lower numbers appear first among the 4 cards.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{category?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{category?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CategoryForm;
