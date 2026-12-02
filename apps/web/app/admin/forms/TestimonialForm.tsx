"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit, type UploadedAsset } from "@/lib/imagekit";
import {
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  type Testimonial,
  type TestimonialStatus,
} from "@/lib/api/testimonials";
import { listCaseStudies, type CaseStudy } from "@/lib/api/case-studies";
import type { Client } from "@/lib/api/clients";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewTestimonialForm.module.css";

// /admin/clients/[id]/testimonials/new and .../testimonials/[testimonialId]
// — create or edit one testimonials row. See
// "TESTIMONIAL INFORMATION ARCHITECTURE.md" §0/§2/§4: "Testimonials are
// created and edited from /clients/[id]'s second tab, never from a
// standalone route" — this form is always mounted nested under a specific
// client (the `client` prop), never with a free client picker of its own,
// same as the doc's "creation always starts from which client is this
// about." Layout follows ClientForm.tsx (AdminEditorShell.module.css) —
// same topbar/breadcrumb/card/sidebar chrome, Save Draft/Publish footer
// borrowed from ServiceForm.tsx (the other status-enum form).
//
// One component, two modes: pass a `testimonial` prop to edit an existing
// row (adds Delete, switches Save to PATCH); omit it to create.
//
// Doc §1, the two-person problem: author_name/author_title/author_photo_url
// are independent fields from the client's own contact_*/display_name —
// pre-filled here as a *starting default* only, in create mode, and never
// re-applied afterward (editing the client later doesn't retroactively
// touch an existing testimonial, doc §1).
//
// Doc §4's <CaseStudyLinkPicker> is meant to be "restricted to that
// client's own case studies" — case_studies.client_id doesn't exist yet
// (see lib/api/clients.ts's header comment), so this offers every case
// study instead; the API only validates the id exists at all, not that it
// belongs to this client. Flagged here rather than silently narrowed.
//
// Doc §5, the anonymization gate: publish is rejected server-side when the
// client is non-public and anonymized_byline is empty — surfaced here as
// both a standing warning banner (whenever the client isn't public) and a
// client-side check before the request goes out, so the editor sees the
// requirement immediately rather than only after a rejected Publish.

const RATING_OPTIONS = [5, 4, 3, 2, 1] as const;

interface TestimonialFormProps {
  /** The client this testimonial belongs to — always known, this form is
   *  never reachable without one (doc §0/§4). */
  client: Client;
  /** Present => edit mode (PATCH + Delete). Absent => create mode (POST). */
  testimonial?: Testimonial;
}

const TestimonialForm = ({ client, testimonial }: TestimonialFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(testimonial);
  const isCompany = client.clientType === "company";

  // Doc §1 defaults — company: the point of contact; individual: the
  // client themselves. Only used to seed create-mode state below.
  const defaultAuthorName = isCompany ? (client.contactName ?? "") : client.displayName;
  const defaultAuthorTitle = isCompany ? (client.contactTitle ?? "") : "";
  const defaultAuthorPhoto = isCompany ? client.contactPhotoUrl : client.avatarUrl;

  const [caseStudyId, setCaseStudyId] = useState(testimonial?.caseStudyId ?? "");
  const [authorName, setAuthorName] = useState(testimonial?.authorName ?? defaultAuthorName);
  const [authorTitle, setAuthorTitle] = useState(testimonial?.authorTitle ?? defaultAuthorTitle);
  const [quoteContent, setQuoteContent] = useState(testimonial?.quoteContent ?? "");
  const [videoUrl, setVideoUrl] = useState(testimonial?.videoUrl ?? "");
  const [videoThumbnailUrl, setVideoThumbnailUrl] = useState(testimonial?.videoThumbnailUrl ?? "");
  const [anonymizedByline, setAnonymizedByline] = useState(testimonial?.anonymizedByline ?? "");
  const [rating, setRating] = useState<number | "">(testimonial?.rating ?? "");
  const [isFeatured, setIsFeatured] = useState(testimonial?.isFeatured ?? false);
  const [sortOrder, setSortOrder] = useState(testimonial?.sortOrder ?? 0);
  const [status, setStatus] = useState<TestimonialStatus>(testimonial?.status ?? "draft");
  const [submitting, setSubmitting] = useState<TestimonialStatus | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [authorPhotoFile, setAuthorPhotoFile] = useState<File | null>(null);
  const [authorPhotoUrl, setAuthorPhotoUrl] = useState<string | undefined>(
    testimonial?.authorPhotoUrl ?? defaultAuthorPhoto ?? undefined,
  );
  const [authorPhotoPreview, setAuthorPhotoPreview] = useState<string | null>(
    testimonial?.authorPhotoUrl ?? defaultAuthorPhoto ?? null,
  );
  const [authorPhotoUploading, setAuthorPhotoUploading] = useState(false);
  const [authorPhotoProgress, setAuthorPhotoProgress] = useState(0);
  const authorPhotoInputRef = useRef<HTMLInputElement>(null);

  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [caseStudiesLoading, setCaseStudiesLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listCaseStudies()
      .then((rows) => {
        if (!cancelled) setCaseStudies(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load case studies.");
      })
      .finally(() => {
        if (!cancelled) setCaseStudiesLoading(false);
      });
    return () => {
      cancelled = true;
    };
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

  const handleAuthorPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (authorPhotoPreview) releaseObjectUrl(authorPhotoPreview);
    setAuthorPhotoFile(file);
    setAuthorPhotoUrl(undefined);
    setAuthorPhotoPreview(trackedObjectUrl(file));
    setAuthorPhotoUploading(true);
    setAuthorPhotoProgress(0);

    try {
      const asset: UploadedAsset = await uploadToImageKit(file, {
        folder: "/testimonials/authors",
        onProgress: setAuthorPhotoProgress,
      });
      setAuthorPhotoUrl(asset.url);
      setAuthorPhotoPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
      setAuthorPhotoPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return null;
      });
      setAuthorPhotoFile(null);
      if (authorPhotoInputRef.current) authorPhotoInputRef.current.value = "";
    } finally {
      setAuthorPhotoUploading(false);
    }
  };

  const handleAuthorPhotoReset = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // don't let the click bubble to the wrapping <label> and reopen the picker
    if (authorPhotoPreview) releaseObjectUrl(authorPhotoPreview);
    setAuthorPhotoFile(null);
    setAuthorPhotoUrl(undefined);
    setAuthorPhotoPreview(null);
    if (authorPhotoInputRef.current) authorPhotoInputRef.current.value = "";
  };

  const handleSubmit = async (targetStatus: TestimonialStatus) => {
    if (submitting) return;

    if (!authorName.trim()) {
      toast.error("Author name is required.");
      return;
    }
    // Doc §2: at least one of quote/video — checked here too so the editor
    // sees it before the request round-trips, not just from the API's 400.
    if (!quoteContent.trim() && !videoUrl.trim()) {
      toast.error("Add a written quote, a video, or both — a testimonial can't have neither.");
      return;
    }
    // Doc §5 — same client-side pre-check as above, mirroring the API's
    // own publish-gate message.
    if (targetStatus === "published" && !client.isPublic && !anonymizedByline.trim()) {
      toast.error("This client is confidential — write a public-safe byline before publishing.");
      return;
    }
    if (authorPhotoUploading) {
      toast.error("Wait for the photo upload to finish before saving.");
      return;
    }

    setSubmitting(targetStatus);
    try {
      const payload = {
        caseStudyId: caseStudyId || undefined,
        authorName: authorName.trim(),
        authorTitle: authorTitle.trim() || undefined,
        authorPhotoUrl,
        quoteContent: quoteContent.trim() || undefined,
        videoUrl: videoUrl.trim() || undefined,
        videoThumbnailUrl: videoThumbnailUrl.trim() || undefined,
        anonymizedByline: anonymizedByline.trim() || undefined,
        rating: rating === "" ? undefined : rating,
        isFeatured,
        sortOrder,
        status: targetStatus,
      };

      if (isEdit && testimonial) {
        await updateTestimonial(testimonial.id, payload);
        toast.success(targetStatus === "published" ? "Testimonial published." : "Draft saved.");
      } else {
        await createTestimonial(client.id, payload);
        toast.success(targetStatus === "published" ? "Testimonial published." : "Draft saved.");
      }

      router.push(`/admin/clients/${client.id}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the testimonial.");
    } finally {
      setSubmitting(null);
    }
  };

  const handleDelete = async () => {
    if (!testimonial || deleting) return;
    if (!window.confirm(`Delete this testimonial from ${authorName || "this author"}? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteTestimonial(testimonial.id);
      toast.success("Testimonial deleted.");
      router.push(`/admin/clients/${client.id}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the testimonial.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/clients" className={shared.crumbLink}>Clients</Link>
          <span className={shared.sep}>/</span>
          <Link href={`/admin/clients/${client.id}`} className={shared.crumbLink}>{client.displayName}</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? testimonial!.authorName : "New Testimonial"}</span>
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
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Testimonial" : "New Testimonial"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>testimonials</code> — Save Draft/Publish {isEdit ? "update" : "create"} the
          row via <code>{isEdit ? "PATCH /api/admin/testimonials" : `POST /api/admin/clients/${client.id}/testimonials`}</code>,
          scoped to <strong>{client.displayName}</strong>.
        </p>

        {/* MAIN COLUMN */}
        <div>
          {!client.isPublic && (
            <div className={styles.warningBanner}>
              <span>⚠️</span>
              <span>
                <strong>{client.displayName}</strong> is confidential — this testimonial can&apos;t
                publish showing the real author name/title. Set a public-safe byline below (e.g.
                &quot;Operations Director, Hospitality Client&quot;) before publishing.
              </span>
            </div>
          )}

          <div className={shared.card}>
            <div className={shared.cardTitle}>Who&apos;s quoted</div>
            <div className={shared.cardHint}>
              Independent from {client.displayName}&apos;s own contact info (doc §1) — usually the
              same person, but not always. Pre-filled from the client&apos;s{" "}
              {isCompany ? "point of contact" : "profile"} as a starting point only; editing it here
              never changes anything on the client record.
            </div>

            <div className={shared.row2}>
              <div className={shared.field}>
                <label htmlFor="authorName">Name</label>
                <input
                  type="text"
                  id="authorName"
                  placeholder="e.g. Amara Chen"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
              </div>
              <div className={shared.field}>
                <label htmlFor="authorTitle">
                  Title <span className={shared.opt}>optional</span>
                </label>
                <input
                  type="text"
                  id="authorTitle"
                  placeholder="e.g. Operations Director"
                  value={authorTitle}
                  onChange={(e) => setAuthorTitle(e.target.value)}
                />
              </div>
            </div>

            <label className={cn(shared.uploader, authorPhotoPreview && shared.uploaderHasImage)} style={{ marginBottom: 0 }}>
              <input
                ref={authorPhotoInputRef}
                type="file"
                accept="image/*"
                className={shared.uploaderFileInput}
                onChange={handleAuthorPhotoChange}
                disabled={authorPhotoUploading}
              />
              {authorPhotoPreview ? (
                <>
                  <div className={shared.uploaderPreviewWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads) */}
                    <img src={authorPhotoPreview} alt="Author photo preview" className={shared.uploaderPreview} />
                    {authorPhotoUploading && (
                      <div className={shared.uploadOverlay}>Uploading… {authorPhotoProgress}%</div>
                    )}
                  </div>
                  <div className={shared.uploaderReplace}>
                    <span className={shared.uploaderFilename}>
                      {authorPhotoUploading ? "Uploading to ImageKit…" : (authorPhotoFile?.name ?? "Current photo")}
                    </span>
                    <button
                      type="button"
                      className={shared.linkBtn}
                      onClick={handleAuthorPhotoReset}
                      disabled={authorPhotoUploading}
                    >
                      Replace
                    </button>
                  </div>
                </>
              ) : (
                <div className={shared.uploaderEmpty}>
                  <div className={shared.uploaderIcon}>＋</div>
                  <div className={shared.uploaderLabel}>
                    <strong>Click to upload</strong> a photo <span className={shared.opt}>optional</span>
                  </div>
                  <div className={shared.uploaderSub}>Square, PNG or JPG</div>
                </div>
              )}
            </label>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Quote</div>
            <div className={shared.cardHint}>
              Plain text only, deliberately not rich text (doc §3) — headings or bullet lists in a
              client&apos;s pull-quote would look manufactured. Needs at least this or a video below.
            </div>
            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="quoteContent">
                Quote <span className={shared.opt}>optional if a video is set</span>
              </label>
              <textarea
                id="quoteContent"
                placeholder="What did they actually say?"
                value={quoteContent}
                onChange={(e) => setQuoteContent(e.target.value)}
                rows={5}
              />
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Video</div>
            <div className={shared.cardHint}>
              ImageKit-hosted or an external embed. Needs at least a quote above or a video here.
            </div>
            <div className={shared.row2} style={{ marginBottom: 0 }}>
              <div className={shared.field}>
                <label htmlFor="videoUrl">
                  Video URL <span className={shared.opt}>optional if a quote is set</span>
                </label>
                <input
                  type="text"
                  id="videoUrl"
                  placeholder="https://…"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>
              <div className={shared.field}>
                <label htmlFor="videoThumbnailUrl">
                  Thumbnail URL <span className={shared.opt}>optional</span>
                </label>
                <input
                  type="text"
                  id="videoThumbnailUrl"
                  placeholder="https://…"
                  value={videoThumbnailUrl}
                  onChange={(e) => setVideoThumbnailUrl(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>
              Anonymized byline <span className={shared.opt} style={{ fontWeight: 400 }}>required to publish only if the client is confidential</span>
            </div>
            <div className={shared.cardHint}>
              Doc §5: swapped in for the real name/title on every public surface when{" "}
              {client.displayName} isn&apos;t public — a rendering substitution, the real fields above
              stay untouched in the record either way.
            </div>
            <div className={shared.field} style={{ marginBottom: 0 }}>
              <input
                type="text"
                id="anonymizedByline"
                placeholder="e.g. Operations Director, Hospitality Client"
                value={anonymizedByline}
                onChange={(e) => setAnonymizedByline(e.target.value)}
              />
            </div>
          </div>

          <div className={shared.card} style={{ marginBottom: 0 }}>
            <div className={shared.cardTitle}>
              Linked case study <span className={shared.opt} style={{ fontWeight: 400 }}>optional</span>
            </div>
            <div className={shared.cardHint}>
              Leave unset for a general-relationship testimonial, not about one specific project (doc
              §0). Every case study is offered here, not just {client.displayName}&apos;s — see this
              form&apos;s header comment.
            </div>
            <div className={shared.field} style={{ marginBottom: 0 }}>
              <select
                id="caseStudyId"
                value={caseStudyId}
                onChange={(e) => setCaseStudyId(e.target.value)}
                disabled={caseStudiesLoading}
              >
                <option value="">— None, general relationship —</option>
                {caseStudies.map((cs) => (
                  <option key={cs.id} value={cs.id}>{cs.projectName}</option>
                ))}
              </select>
              {caseStudiesLoading && <div className={shared.help}>Loading case studies…</div>}
            </div>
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
                    ["published", "Published", "Eligible for the Home carousel / case study page immediately"],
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
              <div className={shared.cardTitle}>Featured</div>
              <label className={cn(shared.radioOption, isFeatured && shared.radioOptionChecked)} style={{ marginBottom: 0 }}>
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <div>
                  <div className={shared.rlabel}>Show on Home carousel</div>
                  <div className={shared.rdesc}>Doc §6 — mixes company and individual clients freely.</div>
                </div>
              </label>
            </div>

            <div className={shared.card}>
              <div className={shared.cardTitle}>
                Rating <span className={shared.opt} style={{ fontWeight: 400 }}>optional</span>
              </div>
              <div className={shared.field} style={{ marginBottom: 0 }}>
                <select
                  id="rating"
                  value={rating}
                  onChange={(e) => setRating(e.target.value ? Number(e.target.value) : "")}
                >
                  <option value="">— None —</option>
                  {RATING_OPTIONS.map((n) => (
                    <option key={n} value={n}>{"★".repeat(n)}{"☆".repeat(5 - n)} ({n})</option>
                  ))}
                </select>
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
                <div className={shared.help}>Lower numbers appear first wherever multiple testimonials show.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{testimonial?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>client_id</span><span>{client.id}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{testimonial?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default TestimonialForm;
