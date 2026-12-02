"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit, type UploadedAsset } from "@/lib/imagekit";
import { createClient, updateClient, deleteClient, type ClientType, type Client } from "@/lib/api/clients";
import { listVerticals, type Vertical } from "@/lib/api/verticals";
import { listTestimonialsForClient, deleteTestimonial, type Testimonial } from "@/lib/api/testimonials";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./NewClientForm.module.css";

// /admin/clients/new and /admin/clients/[id] — create or edit one clients
// row (Tab 1 — Details, per "CLIENT INFORMATION ARCHITECTURE.md" §0/§2).
// One component, two modes: pass a `client` prop to edit an existing row
// (adds a Delete action and switches Save to PATCH); omit it to create.
// Uses the same editor layout as New Service (AdminEditorShell.module.css).
//
// A client isn't always a company (doc §0): the client_type toggle below
// decides which fields apply and relabels displayName/avatarUrl
// contextually ("Company name"/"Logo" vs "Full name"/"Photo"). The
// "Point of contact" section (contact_name/contact_title/contact_photo_url)
// only renders for client_type = "company" — hidden entirely, not
// disabled, since it doesn't apply to an individual (doc §2). Toggling
// client_type never clears whichever section is currently hidden, so an
// editor can flip back without losing anything already typed (doc §2).
//
// Logo/photo uploads go straight to ImageKit — a single image, not the
// emoji-or-image picker Services/Verticals/Categories use, since doc §2
// specifically calls this an <ImageUploader> like the rest of the app's
// logo/cover fields, not an icon. Vertical is fetched live from
// GET /api/admin/verticals (read-only source, doc §1 — this module never
// writes to `verticals`). Save calls POST or PATCH /api/admin/clients (see
// lib/api/clients.ts) and Delete calls DELETE — both redirect back to
// /admin/clients on success.
//
// Testimonials (Tab 2 of /clients/[id], see "TESTIMONIAL INFORMATION
// ARCHITECTURE.md") live at their own nested routes
// (/admin/clients/[id]/testimonials/new, .../testimonials/[testimonialId],
// see TestimonialForm.tsx) rather than inline on this page — the
// "Testimonials" card below is just a lightweight list + links into those,
// fetched client-side once a client actually exists to scope it to.
// case_studies.client_id still doesn't exist — case_studies still uses the
// free-text client_name column; wiring the Work module over to this
// directory is a later task (doc §0/§7).

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const DESCRIPTION_MAX = 320;

interface ClientFormProps {
  /** Present => edit mode (PATCH + Delete). Absent => create mode (POST). */
  client?: Client;
}

const ClientForm = ({ client }: ClientFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(client);

  const [clientType, setClientType] = useState<ClientType>(client?.clientType ?? "company");
  const [displayName, setDisplayName] = useState(client?.displayName ?? "");
  const [slug, setSlug] = useState(client?.slug ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(client?.websiteUrl ?? "");
  const [description, setDescription] = useState(client?.description ?? "");
  const [isPublic, setIsPublic] = useState(client?.isPublic ?? false);
  const [sortOrder, setSortOrder] = useState(client?.sortOrder ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(client?.avatarUrl ?? undefined);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(client?.avatarUrl ?? null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Point of contact — only rendered/used when clientType === "company",
  // but kept in state regardless so toggling back doesn't lose it (doc §2).
  const [contactName, setContactName] = useState(client?.contactName ?? "");
  const [contactTitle, setContactTitle] = useState(client?.contactTitle ?? "");
  const [contactPhotoFile, setContactPhotoFile] = useState<File | null>(null);
  const [contactPhotoUrl, setContactPhotoUrl] = useState<string | undefined>(client?.contactPhotoUrl ?? undefined);
  const [contactPhotoPreview, setContactPhotoPreview] = useState<string | null>(client?.contactPhotoUrl ?? null);
  const [contactPhotoUploading, setContactPhotoUploading] = useState(false);
  const [contactPhotoProgress, setContactPhotoProgress] = useState(0);
  const contactPhotoInputRef = useRef<HTMLInputElement>(null);

  const [verticals, setVerticals] = useState<Vertical[]>([]);
  const [verticalId, setVerticalId] = useState(client?.verticalId ?? "");
  const [verticalsLoading, setVerticalsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listVerticals()
      .then((rows) => {
        if (!cancelled) setVerticals(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load verticals.");
      })
      .finally(() => {
        if (!cancelled) setVerticalsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(isEdit);
  const [deletingTestimonialId, setDeletingTestimonialId] = useState<string | null>(null);

  const loadTestimonials = () => {
    if (!client) return;
    setTestimonialsLoading(true);
    listTestimonialsForClient(client.id)
      .then(setTestimonials)
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "Could not load testimonials.");
      })
      .finally(() => setTestimonialsLoading(false));
  };

  useEffect(() => {
    if (!client) return; // create mode — nothing to fetch until this client is saved
    let cancelled = false;
    listTestimonialsForClient(client.id)
      .then((rows) => {
        if (!cancelled) setTestimonials(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load testimonials.");
      })
      .finally(() => {
        if (!cancelled) setTestimonialsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only client.id ever changes this
  }, [client?.id]);

  const handleDeleteTestimonial = async (testimonial: Testimonial) => {
    if (deletingTestimonialId) return;
    if (!window.confirm(`Delete this testimonial from ${testimonial.authorName}? This can't be undone.`)) return;

    setDeletingTestimonialId(testimonial.id);
    try {
      await deleteTestimonial(testimonial.id);
      toast.success("Testimonial deleted.");
      loadTestimonials();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the testimonial.");
    } finally {
      setDeletingTestimonialId(null);
    }
  };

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

  const handleDisplayNameChange = (value: string) => {
    setDisplayName(value);
    setSlug(slugify(value));
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (avatarPreview) releaseObjectUrl(avatarPreview);
    setAvatarFile(file);
    setAvatarUrl(undefined);
    setAvatarPreview(trackedObjectUrl(file));
    setAvatarUploading(true);
    setAvatarProgress(0);

    try {
      const asset: UploadedAsset = await uploadToImageKit(file, {
        folder: "/clients/avatars",
        onProgress: setAvatarProgress,
      });
      setAvatarUrl(asset.url);
      setAvatarPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
      setAvatarPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return null;
      });
      setAvatarFile(null);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleAvatarReset = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault(); // don't let the click bubble to the wrapping <label> and reopen the picker
    if (avatarPreview) releaseObjectUrl(avatarPreview);
    setAvatarFile(null);
    setAvatarUrl(undefined);
    setAvatarPreview(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  };

  const handleContactPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (contactPhotoPreview) releaseObjectUrl(contactPhotoPreview);
    setContactPhotoFile(file);
    setContactPhotoUrl(undefined);
    setContactPhotoPreview(trackedObjectUrl(file));
    setContactPhotoUploading(true);
    setContactPhotoProgress(0);

    try {
      const asset: UploadedAsset = await uploadToImageKit(file, {
        folder: "/clients/contacts",
        onProgress: setContactPhotoProgress,
      });
      setContactPhotoUrl(asset.url);
      setContactPhotoPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
      setContactPhotoPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return null;
      });
      setContactPhotoFile(null);
      if (contactPhotoInputRef.current) contactPhotoInputRef.current.value = "";
    } finally {
      setContactPhotoUploading(false);
    }
  };

  const handleContactPhotoReset = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (contactPhotoPreview) releaseObjectUrl(contactPhotoPreview);
    setContactPhotoFile(null);
    setContactPhotoUrl(undefined);
    setContactPhotoPreview(null);
    if (contactPhotoInputRef.current) contactPhotoInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (submitting) return;

    if (!displayName.trim() || !slug.trim()) {
      toast.error(`${clientType === "company" ? "Company name" : "Full name"} and slug are required.`);
      return;
    }
    if (avatarUploading || contactPhotoUploading) {
      toast.error("Wait for uploads to finish before saving.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientType,
        displayName: displayName.trim(),
        slug: slug.trim(),
        websiteUrl: websiteUrl.trim() || undefined,
        description: description.trim() || undefined,
        avatarUrl,
        verticalId: verticalId || undefined,
        contactName: clientType === "company" ? contactName.trim() || undefined : undefined,
        contactTitle: clientType === "company" ? contactTitle.trim() || undefined : undefined,
        contactPhotoUrl: clientType === "company" ? contactPhotoUrl : undefined,
        isPublic,
        sortOrder,
      };

      if (isEdit && client) {
        await updateClient(client.id, payload);
        toast.success("Client updated.");
      } else {
        await createClient(payload);
        toast.success("Client saved.");
      }

      router.push("/admin/clients");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the client.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!client || deleting) return;
    if (!window.confirm(`Delete "${client.displayName}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteClient(client.id);
      toast.success("Client deleted.");
      router.push("/admin/clients");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the client.");
    } finally {
      setDeleting(false);
    }
  };

  const isCompany = clientType === "company";

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/clients" className={shared.crumbLink}>Clients</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? client!.displayName : "New Client"}</span>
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
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create Client"}
          </button>
        </div>
      </div>

      <form className={shared.page} onSubmit={(e) => e.preventDefault()}>
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Client" : "New Client"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>clients</code> — {isEdit ? "Save changes updates" : "Create Client inserts"}{" "}
          the row via <code>{isEdit ? "PATCH" : "POST"} /api/admin/clients</code>, uploads go straight
          to ImageKit. Replaces the old free-text <code>client_name</code> on a case study with a real
          directory entry.
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Client type</div>
            <div className={shared.cardHint}>
              A client isn&apos;t always a company — switching this relabels the fields below and
              won&apos;t clear anything you&apos;ve already typed on either side.
            </div>
            <div className={shared.iconModeTabs} style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={cn(shared.iconModeTab, isCompany && shared.iconModeTabActive)}
                onClick={() => setClientType("company")}
              >
                Company
              </button>
              <button
                type="button"
                className={cn(shared.iconModeTab, !isCompany && shared.iconModeTabActive)}
                onClick={() => setClientType("individual")}
              >
                Individual
              </button>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Client details</div>
            <div className={shared.cardHint}>
              {isCompany
                ? "The company behind a project — one client can have many case studies."
                : "The person behind a project — one client can have many case studies."}
            </div>

            <div className={shared.field}>
              <label htmlFor="displayName">{isCompany ? "Company name" : "Full name"}</label>
              <input
                type="text"
                id="displayName"
                placeholder={isCompany ? "e.g. Northbound Hospitality Group" : "e.g. Jane Mwangi"}
                value={displayName}
                onChange={(e) => handleDisplayNameChange(e.target.value)}
              />
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <div className={shared.slugRow}>
                <span className={shared.slugPrefix}>clients/</span>
                <input
                  type="text"
                  id="slug"
                  placeholder="northbound-hospitality-group"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div className={shared.help}>
                Auto-generated from the name — the stable key case studies and testimonials will
                link against.
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="websiteUrl">
                Website URL <span className={shared.opt}>optional</span>
              </label>
              <input
                type="text"
                id="websiteUrl"
                placeholder="https://northboundhospitality.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
              />
              <div className={shared.help}>
                The client&apos;s {isCompany ? "logo" : "name"} links here wherever it&apos;s shown
                publicly.
              </div>
            </div>

            <div className={shared.field} style={{ marginBottom: 0 }}>
              <label htmlFor="description">
                Description <span className={shared.opt}>optional, admin reference only</span>
              </label>
              <textarea
                id="description"
                maxLength={DESCRIPTION_MAX}
                placeholder="Internal notes about this client — not shown publicly."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className={shared.charCount}>{description.length} / {DESCRIPTION_MAX}</div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>{isCompany ? "Logo" : "Photo"}</div>
            <div className={shared.cardHint}>
              Shown in the &quot;Trusted by&quot; strip and near the top of a linked case study — only
              when this client is public (see Visibility, right).
            </div>
            <label className={cn(shared.uploader, avatarPreview && shared.uploaderHasImage)}>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className={shared.uploaderFileInput}
                onChange={handleAvatarChange}
                disabled={avatarUploading}
              />
              {avatarPreview ? (
                <>
                  <div className={shared.uploaderPreviewWrap}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads) */}
                    <img src={avatarPreview} alt={isCompany ? "Logo preview" : "Photo preview"} className={shared.uploaderPreview} />
                    {avatarUploading && (
                      <div className={shared.uploadOverlay}>Uploading… {avatarProgress}%</div>
                    )}
                  </div>
                  <div className={shared.uploaderReplace}>
                    <span className={shared.uploaderFilename}>
                      {avatarUploading ? "Uploading to ImageKit…" : (avatarFile?.name ?? `Current ${isCompany ? "logo" : "photo"}`)}
                    </span>
                    <button
                      type="button"
                      className={shared.linkBtn}
                      onClick={handleAvatarReset}
                      disabled={avatarUploading}
                    >
                      Replace
                    </button>
                  </div>
                </>
              ) : (
                <div className={shared.uploaderEmpty}>
                  <div className={shared.uploaderIcon}>＋</div>
                  <div className={shared.uploaderLabel}>
                    <strong>Click to upload</strong> a {isCompany ? "logo" : "photo"}
                  </div>
                  <div className={shared.uploaderSub}>
                    {isCompany ? "PNG or SVG, transparent background recommended" : "Square, PNG or JPG"}
                  </div>
                </div>
              )}
            </label>
          </div>

          {isCompany && (
            <div className={shared.card}>
              <div className={shared.cardTitle}>Point of contact</div>
              <div className={shared.cardHint}>
                Who Kvuli actually worked with — separate from who&apos;s quoted in a testimonial
                (doc §0). Only shown for company clients.
              </div>

              <div className={shared.row2}>
                <div className={shared.field}>
                  <label htmlFor="contactName">
                    Name <span className={shared.opt}>optional</span>
                  </label>
                  <input
                    type="text"
                    id="contactName"
                    placeholder="e.g. Amara Chen"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </div>
                <div className={shared.field}>
                  <label htmlFor="contactTitle">
                    Title <span className={shared.opt}>optional</span>
                  </label>
                  <input
                    type="text"
                    id="contactTitle"
                    placeholder="e.g. Operations Director"
                    value={contactTitle}
                    onChange={(e) => setContactTitle(e.target.value)}
                  />
                </div>
              </div>

              <label className={cn(shared.uploader, styles.contactPhotoUploader, contactPhotoPreview && shared.uploaderHasImage)} style={{ marginBottom: 0 }}>
                <input
                  ref={contactPhotoInputRef}
                  type="file"
                  accept="image/*"
                  className={shared.uploaderFileInput}
                  onChange={handleContactPhotoChange}
                  disabled={contactPhotoUploading}
                />
                {contactPhotoPreview ? (
                  <>
                    <div className={shared.uploaderPreviewWrap}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads) */}
                      <img src={contactPhotoPreview} alt="Contact photo preview" className={shared.uploaderPreview} />
                      {contactPhotoUploading && (
                        <div className={shared.uploadOverlay}>Uploading… {contactPhotoProgress}%</div>
                      )}
                    </div>
                    <div className={shared.uploaderReplace}>
                      <span className={shared.uploaderFilename}>
                        {contactPhotoUploading ? "Uploading to ImageKit…" : (contactPhotoFile?.name ?? "Current photo")}
                      </span>
                      <button
                        type="button"
                        className={shared.linkBtn}
                        onClick={handleContactPhotoReset}
                        disabled={contactPhotoUploading}
                      >
                        Replace
                      </button>
                    </div>
                  </>
                ) : (
                  <div className={shared.uploaderEmpty}>
                    <div className={shared.uploaderIcon}>＋</div>
                    <div className={shared.uploaderLabel}><strong>Click to upload</strong> a contact photo <span className={shared.opt}>optional</span></div>
                  </div>
                )}
              </label>
            </div>
          )}

          <div className={shared.card} style={{ marginBottom: 0 }}>
            <div className={shared.cardTitle}>
              Testimonials
              {isEdit && (
                <Link href={`/admin/clients/${client!.id}/testimonials/new`} className={shared.linkBtn} style={{ float: "right", fontWeight: 500 }}>
                  + Add testimonial
                </Link>
              )}
            </div>
            <div className={shared.cardHint}>
              Doc §0/§4 — always about {isCompany ? "this company" : "this person"}, created and
              edited from here rather than a standalone route.
            </div>
            {!isEdit ? (
              <div className={styles.linkedEmpty}>Save this client first — testimonials attach here once it exists.</div>
            ) : testimonialsLoading ? (
              <span className={shared.opt}>Loading testimonials…</span>
            ) : testimonials.length === 0 ? (
              <div className={styles.linkedEmpty}>No testimonials yet for {client!.displayName}.</div>
            ) : (
              <ul className={styles.testimonialList}>
                {testimonials.map((t) => (
                  <li key={t.id} className={styles.testimonialRow}>
                    <div>
                      <div className={styles.testimonialAuthor}>
                        {t.authorName}
                        {t.authorTitle && <span className={styles.testimonialTitle}> — {t.authorTitle}</span>}
                      </div>
                      <div className={styles.testimonialMeta}>
                        <span className={cn(styles.testimonialStatus, t.status === "published" && styles.testimonialStatusPublished)}>
                          {t.status === "published" ? "Published" : "Draft"}
                        </span>
                        {t.isFeatured && <span>Featured</span>}
                      </div>
                    </div>
                    <div className={styles.testimonialActions}>
                      <Link href={`/admin/clients/${client!.id}/testimonials/${t.id}`} className={shared.linkBtn}>
                        Edit
                      </Link>
                      <button
                        type="button"
                        className={styles.testimonialDelete}
                        onClick={() => handleDeleteTestimonial(t)}
                        disabled={deletingTestimonialId === t.id}
                      >
                        {deletingTestimonialId === t.id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* SIDEBAR */}
        <div>
          <div className={shared.sideCard}>
            <div className={shared.card}>
              <div className={shared.cardTitle}>Visibility</div>
              <label className={cn(shared.radioOption, isPublic && shared.radioOptionChecked)} style={{ marginBottom: 0 }}>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                <div>
                  <div className={shared.rlabel}>Public</div>
                  <div className={shared.rdesc}>
                    Shown by name/{isCompany ? "logo" : "photo"} on the site. Off by default — an
                    NDA&apos;d client stays unnamed (falls back to a vertical-based label like
                    &quot;Confidential Hospitality Client&quot;) until this is deliberately turned on.
                  </div>
                </div>
              </label>
            </div>

            <div className={shared.card}>
              <div className={shared.cardTitle}>
                Vertical <span className={shared.opt} style={{ fontWeight: 400 }}>optional</span>
              </div>
              <div className={shared.cardHint}>
                Read-only source from the Verticals module — used for the anonymized fallback label
                above when this client isn&apos;t public.
              </div>
              <div className={shared.field} style={{ marginBottom: 0 }}>
                <select
                  id="verticalId"
                  value={verticalId}
                  onChange={(e) => setVerticalId(e.target.value)}
                  disabled={verticalsLoading}
                >
                  <option value="">— None —</option>
                  {verticals.map((vertical) => (
                    <option key={vertical.id} value={vertical.id}>{vertical.name}</option>
                  ))}
                </select>
                {verticalsLoading && <div className={shared.help}>Loading verticals…</div>}
                {!verticalsLoading && verticals.length === 0 && (
                  <div className={shared.help}>
                    None yet — add one via <Link href="/admin/verticals/new">/admin/verticals/new</Link>.
                  </div>
                )}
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
                <div className={shared.help}>Lower numbers appear first in the client directory.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{client?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{client?.createdAt ?? "—"}</span></div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ClientForm;
