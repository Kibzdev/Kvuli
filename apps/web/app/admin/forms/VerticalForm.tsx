"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit } from "@/lib/imagekit";
import { createVertical, updateVertical, deleteVertical, type Vertical } from "@/lib/api/verticals";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";

// /admin/verticals/new and /admin/verticals/[id] — create or edit one
// verticals row (the Verticals tab's <VerticalCardEditor>, per
// "VERTICALS AND STACKS.md" §2). One component, two modes: pass a
// `vertical` prop to edit an existing row (adds a Delete action and
// switches Save to PATCH); omit it to create.
//
// Verticals is its own top-level nav item/route, not the combined
// "Verticals & Stack" tabbed page the doc §0 describes — that's by
// explicit request; see the note in constants/index.ts.
//
// No status/draft field and no publish step (doc §1) — a saved vertical is
// live immediately, so there's a single Save action, not Save
// Draft/Publish. No slug either: unlike tech_stack_items, a vertical is
// "display-only, never filtered or linked against" (doc §4).
//
// Save calls POST or PATCH /api/admin/verticals (see lib/api/verticals.ts)
// and Delete calls DELETE — both redirect back to /admin/verticals on
// success, which is a Server Component that re-fetches the list, so no
// client-side cache to invalidate.

type IconMode = "emoji" | "upload";

const EMOJI_QUICK_PICKS = ["🏨", "🏥", "🏦", "🛍️", "🏗️", "🎓", "✈️", "🚗"];

const EXAMPLES_MAX = 200;

const looksLikeUrl = (value: string) => /^https?:\/\//.test(value);

interface VerticalFormProps {
  /** Present => edit mode (PATCH + Delete). Absent => create mode (POST). */
  vertical?: Vertical;
}

const VerticalForm = ({ vertical }: VerticalFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(vertical);

  const existingIconIsUrl = Boolean(vertical?.icon && looksLikeUrl(vertical.icon));

  const [name, setName] = useState(vertical?.name ?? "");
  const [examples, setExamples] = useState(vertical?.examples ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [iconMode, setIconMode] = useState<IconMode>(existingIconIsUrl ? "upload" : "emoji");
  const [emoji, setEmoji] = useState(!existingIconIsUrl ? (vertical?.icon ?? "") : "");

  const [iconFile, setIconFile] = useState<File | null>(null);
  // The resolved ImageKit URL to submit for upload mode — seeded from the
  // existing row when editing, replaced on a fresh upload, cleared on Replace.
  const [iconUrl, setIconUrl] = useState<string | undefined>(
    existingIconIsUrl ? vertical?.icon : undefined,
  );
  const [iconPreview, setIconPreview] = useState<string | null>(
    existingIconIsUrl ? (vertical?.icon ?? null) : null,
  );
  const [iconUploading, setIconUploading] = useState(false);
  const [iconProgress, setIconProgress] = useState(0);
  const iconInputRef = useRef<HTMLInputElement>(null);

  // Every blob: URL created for a preview, so it can be revoked on unmount
  // regardless of which render created it.
  const objectUrls = useRef<Set<string>>(new Set());
  const trackedObjectUrl = (file: File) => {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    return url;
  };
  const releaseObjectUrl = (url: string) => {
    if (!url.startsWith("blob:")) return; // never revoke a real ImageKit URL
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  };
  useEffect(() => {
    const urls = objectUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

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
        folder: "/verticals/icons",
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

  const handleSave = async () => {
    if (submitting) return;

    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }
    if (iconMode === "upload" && iconUploading) {
      toast.error("Wait for the icon upload to finish before saving.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        icon: iconMode === "emoji" ? emoji.trim() || undefined : iconUrl,
        examples: examples.trim() || undefined,
      };

      if (isEdit && vertical) {
        await updateVertical(vertical.id, payload);
        toast.success("Vertical updated.");
      } else {
        await createVertical(payload);
        toast.success("Vertical saved.");
      }

      router.push("/admin/verticals");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the vertical.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!vertical || deleting) return;
    if (!window.confirm(`Delete "${vertical.name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteVertical(vertical.id);
      toast.success("Vertical deleted.");
      router.push("/admin/verticals");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the vertical.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/verticals" className={shared.crumbLink}>Verticals</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? vertical!.name : "New Vertical"}</span>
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
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Vertical" : "New Vertical"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>verticals</code> — {isEdit ? "Save changes" : "Save"} {isEdit ? "updates" : "creates"} the row via{" "}
          <code>{isEdit ? "PATCH" : "POST"} /api/admin/verticals</code>, icon uploads go straight to
          ImageKit. No draft/publish step: once saved, it&apos;s immediately live as an industry trust
          signal.
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Vertical details</div>
            <div className={shared.cardHint}>
              Shown as an industry card on the public site (e.g. &quot;we&apos;ve built for hospitality
              before&quot;).
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="name">Name</label>
              <input
                type="text"
                id="name"
                placeholder="e.g. Hospitality"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Icon</div>
            <div className={shared.cardHint}>
              An emoji or an uploaded image both work — pick whichever fits this industry.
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
            <div className={shared.cardTitle}>Examples</div>
            <div className={shared.cardHint}>
              Free text, e.g. &quot;hotels, villas, tour operators&quot; — never filtered or linked
              against, so it&apos;s just a display string.
            </div>
            <div className={shared.field} style={{ marginBottom: 0 }}>
              <textarea
                id="examples"
                maxLength={EXAMPLES_MAX}
                placeholder="hotels, villas, tour operators"
                value={examples}
                onChange={(e) => setExamples(e.target.value)}
              />
              <div className={shared.charCount}>{examples.length} / {EXAMPLES_MAX}</div>
            </div>
          </div>
        </div>

        {/* SIDEBAR */}
        <div>
          <div className={shared.sideCard}>
            <div className={shared.card}>
              <div className={shared.cardTitle}>Meta</div>
              <div className={shared.metaRow}><span>id</span><span>{vertical?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{vertical?.createdAt ?? "—"}</span></div>
              {isEdit && (
                <div className={shared.metaRow}><span>updated_at</span><span>{vertical!.updatedAt}</span></div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default VerticalForm;
