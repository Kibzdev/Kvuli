"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit } from "@/lib/imagekit";
import { listTechStackItems } from "@/lib/api/lookups";
import {
  createService,
  updateService,
  deleteService,
  attachServiceTechnology,
  detachServiceTechnology,
  type ServiceStatus,
  type Service,
} from "@/lib/api/services";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewServiceForm.module.css";

// /admin/services/new and /admin/services/[id] — create or edit one
// service (the Services Directory entry, not the `service_tags` picker
// used on /work/[id]). One component, two modes: pass a `service` prop to
// edit an existing row (adds a Delete action and switches Save to PATCH);
// omit it to create. Uses the same editor layout as New Case Study
// (AdminEditorShell.module.css) per " SERVICES INFORMATION ARCHITECTURE.MD"
// §2 (/services/[id]).
//
// Tech stack items are fetched live from GET /api/admin/tech-stack-items.
// The icon upload goes straight to ImageKit. Save Draft/Publish POST or
// PATCH /api/admin/services (see lib/api/services.ts); technology
// selections are a separate sub-resource (service_technologies) — in edit
// mode, Save diffs the current selection against what was originally
// attached and attaches/detaches only the difference, same pattern as
// CaseStudyForm's service/tech diffing.
//
// The "linked case studies" list stays read-only always (doc §2):
// attaching happens from a case study's own Service tags field on
// /work/[id], never from this form. In create mode it's necessarily empty
// (a service that doesn't exist yet can't have proof attached); in edit
// mode it shows whatever's actually linked.

type Tag = { id: string; label: string; selected: boolean };
type IconMode = "emoji" | "upload";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const EMOJI_QUICK_PICKS = ["🌐", "💻", "📱", "🎨", "🔧", "📊", "🤖", "⚡"];

const DESCRIPTION_MAX = 240;

const looksLikeUrl = (value: string) => /^https?:\/\//.test(value);

interface ServiceFormProps {
  /** Present => edit mode (PATCH/diff + Delete). Absent => create mode (POST). */
  service?: Service;
}

const ServiceForm = ({ service }: ServiceFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(service);

  const existingIconIsUrl = Boolean(service?.icon && looksLikeUrl(service.icon));

  const [name, setName] = useState(service?.name ?? "");
  const [slug, setSlug] = useState(service?.slug ?? "");
  const [description, setDescription] = useState(service?.description ?? "");
  const [seoTitle, setSeoTitle] = useState(service?.seoTitle ?? "");
  const [status, setStatus] = useState<ServiceStatus>(service?.status ?? "draft");
  const [sortOrder, setSortOrder] = useState(service?.sortOrder ?? 0);
  const [submitting, setSubmitting] = useState<ServiceStatus | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [iconMode, setIconMode] = useState<IconMode>(existingIconIsUrl ? "upload" : "emoji");
  const [emoji, setEmoji] = useState(!existingIconIsUrl ? (service?.icon ?? "") : "");

  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconUrl, setIconUrl] = useState<string | undefined>(existingIconIsUrl ? service?.icon : undefined);
  const [iconPreview, setIconPreview] = useState<string | null>(existingIconIsUrl ? (service?.icon ?? null) : null);
  const [iconUploading, setIconUploading] = useState(false);
  const [iconProgress, setIconProgress] = useState(0);
  const iconInputRef = useRef<HTMLInputElement>(null);

  const [techTags, setTechTags] = useState<Tag[]>([]);
  const [techLoading, setTechLoading] = useState(true);

  const originalTechIds = useMemo(
    () => new Set((service?.technologies ?? []).map((t) => t.id)),
    [service],
  );

  useEffect(() => {
    let cancelled = false;
    listTechStackItems()
      .then((tech) => {
        if (cancelled) return;
        setTechTags(tech.map((t) => ({ id: t.id, label: t.name, selected: originalTechIds.has(t.id) })));
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load tech stack items.");
      })
      .finally(() => {
        if (!cancelled) setTechLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- originalTechIds is derived once from the `service` prop, which doesn't change across this component's lifetime
  }, []);

  // Every blob: URL created for a preview, so it can be revoked on unmount
  // regardless of which render created it. Never revoke a real ImageKit URL.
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
        folder: "/services/icons",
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
    e.preventDefault(); // don't let the click bubble to the wrapping <label> and reopen the picker
    if (iconPreview) releaseObjectUrl(iconPreview);
    setIconFile(null);
    setIconUrl(undefined);
    setIconPreview(null);
    if (iconInputRef.current) iconInputRef.current.value = "";
  };

  const toggleTech = (id: string) => {
    setTechTags((prev) => prev.map((tag) => (tag.id === id ? { ...tag, selected: !tag.selected } : tag)));
  };

  const handleSubmit = async (targetStatus: ServiceStatus) => {
    if (submitting) return;

    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }
    if (iconMode === "upload" && iconUploading) {
      toast.error("Wait for the icon upload to finish before saving.");
      return;
    }

    setSubmitting(targetStatus);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
        seoTitle: seoTitle.trim() || undefined,
        icon: iconMode === "emoji" ? emoji.trim() || undefined : iconUrl,
        status: targetStatus,
        sortOrder,
      };

      if (isEdit && service) {
        await updateService(service.id, payload);

        const currentTechIds = new Set(techTags.filter((t) => t.selected).map((t) => t.id));
        const toAttach = [...currentTechIds].filter((id) => !originalTechIds.has(id));
        const toDetach = [...originalTechIds].filter((id) => !currentTechIds.has(id));
        await Promise.all([
          ...toAttach.map((techId) => attachServiceTechnology(service.id, techId)),
          ...toDetach.map((techId) => detachServiceTechnology(service.id, techId)),
        ]);

        toast.success(targetStatus === "published" ? "Service published." : "Draft saved.");
      } else {
        await createService({
          ...payload,
          techStackItemIds: techTags.filter((t) => t.selected).map((t) => t.id),
        });
        toast.success(targetStatus === "published" ? "Service published." : "Draft saved.");
      }

      router.push("/admin/services");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the service.");
    } finally {
      setSubmitting(null);
    }
  };

  const handleDelete = async () => {
    if (!service || deleting) return;
    if (!window.confirm(`Delete "${service.name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteService(service.id);
      toast.success("Service deleted.");
      router.push("/admin/services");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the service.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/services" className={shared.crumbLink}>Services</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? service!.name : "New Service"}</span>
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
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Service" : "New Service"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>services</code> and <code>service_technologies</code> — Save
          Draft/Publish {isEdit ? "update" : "create"} the row via{" "}
          <code>{isEdit ? "PATCH" : "POST"} /api/admin/services</code>, icon uploads go straight to
          ImageKit.
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Service details</div>
            <div className={shared.cardHint}>
              The name and slug drive the /services card and its detail URL.
            </div>

            <div className={shared.field}>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                placeholder="e.g. Web Development"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <div className={shared.slugRow}>
                <span className={shared.slugPrefix}>kvuli.dev/services/</span>
                <input
                  type="text"
                  id="slug"
                  placeholder="web-development"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div className={shared.help}>
                Auto-generated from the name — edit if you need a different URL. Also drives the{" "}
                <code>/work?service=:slug</code> filter.
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="description">
                Description <span className={shared.opt}>shown on the directory card and detail page</span>
              </label>
              <textarea
                id="description"
                maxLength={DESCRIPTION_MAX}
                placeholder="What this service covers, in plain terms."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className={shared.charCount}>{description.length} / {DESCRIPTION_MAX}</div>
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="seoTitle">
                SEO title <span className={shared.opt}>optional — falls back to the name</span>
              </label>
              <input
                type="text"
                id="seoTitle"
                placeholder="e.g. Web Development Services — Kvuli"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
              />
              <div className={shared.help}>
                Used as the page &lt;title&gt; on /services/[slug] — the crawlable landing page for a
                search like &quot;web development agency.&quot;
              </div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Icon</div>
            <div className={shared.cardHint}>
              An emoji or an uploaded image both work — pick whichever fits this service.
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
            <div className={shared.cardTitle}>Linked case studies</div>
            <div className={shared.cardHint}>
              Read-only — attach a case study to this service from its own Service tags field on{" "}
              <code>/work/[id]</code>, not here.
            </div>
            {service?.caseStudies && service.caseStudies.length > 0 ? (
              <ul className={styles.linkedList}>
                {service.caseStudies.map((cs) => (
                  <li key={cs.id}>
                    <Link href={`/admin/work/${cs.id}`} className="text-primary hover:underline">
                      {cs.projectName}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.linkedEmpty}>No projects tagged with this service yet.</div>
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
              <div className={shared.cardTitle}>Technologies</div>
              <div className={shared.cardHint}>
                Which technologies typically deliver this service — same list used on /work/[id] and
                /admin/tech-stack.
              </div>
              <div className={shared.tagPicker}>
                {techLoading && <span className={shared.opt}>Loading…</span>}
                {!techLoading && techTags.length === 0 && (
                  <span className={shared.opt}>None yet — add some on /admin/tech-stack.</span>
                )}
                {techTags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={cn(shared.tagChip, tag.selected && shared.tagChipSelected)}
                    onClick={() => toggleTech(tag.id)}
                    aria-pressed={tag.selected}
                  >
                    <span className={shared.dot} />
                    {tag.label}
                  </button>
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
                <div className={shared.help}>Lower numbers appear first on the /services grid.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{service?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{service?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ServiceForm;
