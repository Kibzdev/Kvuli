"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { uploadToImageKit, type ImageKitMediaType, type UploadedAsset } from "@/lib/imagekit";
import {
  createCaseStudy,
  updateCaseStudy,
  deleteCaseStudy,
  addCaseStudyImage,
  removeCaseStudyImage,
  addCaseStudyFeature,
  updateCaseStudyFeature,
  removeCaseStudyFeature,
  attachCaseStudyService,
  detachCaseStudyService,
  attachCaseStudyTechnology,
  detachCaseStudyTechnology,
  type CaseStudyStatus,
  type CaseStudyDetail,
} from "@/lib/api/case-studies";
import { listTechStackItems } from "@/lib/api/lookups";
import { listServices } from "@/lib/api/services";
import { listCategories, type ProjectCategory } from "@/lib/api/categories";
import { listFeatures, type Feature } from "@/lib/api/features";
import { listClients, type Client } from "@/lib/api/clients";
import RichTextEditor, { type JSONContent } from "@/components/editor/RichTextEditor";
import { syne, instrumentSans, jetbrainsMono } from "@/lib/fonts";
import shared from "./AdminEditorShell.module.css";
import styles from "./CaseStudyForm.module.css";

// /admin/work/new and /admin/work/[id] — create or edit one case_study. One
// component, two modes: pass a `caseStudy` prop (the enriched
// GET /admin/case-studies/:id shape, with nested images/features/services/
// technologies already joined) to edit an existing row; omit it to create.
// See INFORMATION ARCHITECTURE.md §2 (/work/[id]).
//
// Cover + gallery uploads go straight to ImageKit (see lib/imagekit.ts) and
// resolve to real CDN URLs. Three pickers are fetched live, each from the
// table that now owns it:
//   - Service tags  → `services` (the Services Directory), attached via
//     case_study_services — see " SERVICES INFORMATION ARCHITECTURE.MD" §0/
//     §1: "attachment happens from the Work module's <ServiceTagPicker>,
//     not from the Services module".
//   - Linked category → `project_categories` (at most one per case study,
//     see "CATEGORIES INFORMATION ARCHITECTURE.md" §0).
//   - Features → `features` (the library), search-first — see
//     "FEATURES INFORMATION ARCHITECTURE.md" §3/§4. A filled dot marks a
//     row that resolved to a library match.
//
// Client name suggests from the `clients` directory as you type (a
// <datalist>, same search-first spirit as Features above) but still saves
// as plain `case_studies.client_name` text — case_studies.client_id
// doesn't exist as a real column/FK yet, so a matched suggestion isn't
// linked by id, only pre-filled as text. Wiring a real FK is the
// "separate, later task" flagged in "CLIENT INFORMATION ARCHITECTURE.md"
// §0/§7 and in the clients module's own files.
//
// Create: one POST /api/admin/case-studies with everything nested inline
// (see CaseStudiesService.create).
//
// Edit: the case-studies API has no bulk-replace for nested resources, so
// Save here is a top-level PATCH /api/admin/case-studies/:id, plus a diff
// against the case study's original nested state — new gallery items/
// features are added, removed ones deleted, changed feature rows updated,
// and service/tech selections attached or detached — each its own request
// (see lib/api/case-studies.ts's sub-resource functions). Not atomic (same
// caveat as create — the neon-http driver doesn't support transactions), so
// a failure partway through can leave some of the diff applied and some
// not; the error toast names what actually failed.
//
// Publishing with a library-linked feature that has no seo_title is
// rejected by the API (doc §1) — surfaced as a plain error toast from
// whichever specific call it happened on, not a special-cased inline
// warning.
//
// Not wired here: the "promote a custom feature to the library" action
// (doc §3's <AddFeatureModal>, reused from /admin/matrix/new) — a custom
// row can still be typed and saved, it just isn't promotable from this
// form yet. Gallery/feature reordering (drag handles are decorative) isn't
// wired either — new items append at the end.

type Tag = { id: string; label: string; selected: boolean };
type FeatureRow = {
  id: string; // React key; equal to the case_study_features id when it already exists
  existingId?: string; // present => PATCH/DELETE this row on save; absent => it's new, POST it
  text: string; // library feature name (search-first) or a custom name
  descriptionOverride: string;
  isHeadline: boolean;
};
type UploadStatus = "uploading" | "done" | "error";

type GalleryItem = {
  id: string;
  existingId?: string; // present => this came from the case study already; absent => newly added this session
  file: File | null; // null for an existing item (nothing to (re-)upload)
  previewUrl: string; // blob: while uploading, an ImageKit URL once done or for an existing item
  mediaType: ImageKitMediaType;
  status: UploadStatus;
  progress: number;
  asset?: UploadedAsset;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const INITIAL_FEATURES: FeatureRow[] = [
  { id: "feature-1", text: "Real-time booking sync", descriptionOverride: "", isHeadline: true },
  { id: "feature-2", text: "Multi-currency pricing", descriptionOverride: "", isHeadline: false },
];

const SUMMARY_MAX = 320;

interface CaseStudyFormProps {
  /** Present => edit mode (PATCH/diff + Delete). Absent => create mode (POST). */
  caseStudy?: CaseStudyDetail;
}

const CaseStudyForm = ({ caseStudy }: CaseStudyFormProps) => {
  const router = useRouter();
  const isEdit = Boolean(caseStudy);

  const [projectName, setProjectName] = useState(caseStudy?.projectName ?? "");
  const [clientName, setClientName] = useState(caseStudy?.clientName ?? "");
  const [slug, setSlug] = useState(caseStudy?.slug ?? "");
  const [summary, setSummary] = useState(caseStudy?.summary ?? "");
  // The narrative — 3 separate TipTap documents under fixed headings, not
  // one free-text field. See "CASE STUDIES INFORMATION ARCHITECTURE.md" §3.
  const [problemContent, setProblemContent] = useState<JSONContent | undefined>(
    caseStudy?.problemContent ?? undefined,
  );
  const [buildContent, setBuildContent] = useState<JSONContent | undefined>(
    caseStudy?.buildContent ?? undefined,
  );
  const [outcomeContent, setOutcomeContent] = useState<JSONContent | undefined>(
    caseStudy?.outcomeContent ?? undefined,
  );
  const [status, setStatus] = useState<CaseStudyStatus>(caseStudy?.status ?? "draft");
  const [submitting, setSubmitting] = useState<CaseStudyStatus | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [coverFile, setCoverFile] = useState<File | null>(null);
  // The resolved ImageKit URL to submit — seeded from the existing row when
  // editing, replaced on a fresh upload, cleared on Replace (removes the cover).
  const [coverUrl, setCoverUrl] = useState<string | undefined>(caseStudy?.coverImageUrl ?? undefined);
  const [coverPreview, setCoverPreview] = useState<string | null>(caseStudy?.coverImageUrl ?? null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverProgress, setCoverProgress] = useState(0);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [gallery, setGallery] = useState<GalleryItem[]>(
    (caseStudy?.images ?? []).map((img) => ({
      id: img.id,
      existingId: img.id,
      file: null,
      previewUrl: img.url,
      mediaType: img.mediaType,
      status: "done" as UploadStatus,
      progress: 100,
      asset: { url: img.url, name: img.url.split("/").pop() || "image", mediaType: img.mediaType },
    })),
  );
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [features, setFeatures] = useState<FeatureRow[]>(
    caseStudy
      ? caseStudy.features.map((f) => ({
          id: f.id,
          existingId: f.id,
          text: f.feature?.name ?? f.customName ?? "",
          descriptionOverride: f.descriptionOverride ?? "",
          isHeadline: f.isHeadline,
        }))
      : INITIAL_FEATURES,
  );
  const [serviceItems, setServiceItems] = useState<Tag[]>([]);
  const [techTags, setTechTags] = useState<Tag[]>([]);
  const [tagsLoading, setTagsLoading] = useState(true);

  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [categoryId, setCategoryId] = useState(caseStudy?.categoryId ?? "");
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [featureLibrary, setFeatureLibrary] = useState<Feature[]>([]);

  // Search-first suggestions for the Client name field (see doc note at
  // that field below) — sourced from the client directory, not a separate
  // catalogue.
  const [clientDirectory, setClientDirectory] = useState<Client[]>([]);

  const [sortOrder, setSortOrder] = useState(caseStudy?.sortOrder ?? 0);

  // What the case study was already attached to, so the save step can diff
  // the current selection against it (attach the new ones, detach the rest).
  const originalServiceIds = useMemo(
    () => new Set((caseStudy?.services ?? []).map((s) => s.id)),
    [caseStudy],
  );
  const originalTechIds = useMemo(
    () => new Set((caseStudy?.technologies ?? []).map((t) => t.id)),
    [caseStudy],
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all([listServices(), listTechStackItems()])
      .then(([services, tech]) => {
        if (cancelled) return;
        setServiceItems(
          services.map((s) => ({ id: s.id, label: s.name, selected: originalServiceIds.has(s.id) })),
        );
        setTechTags(
          tech.map((t) => ({ id: t.id, label: t.name, selected: originalTechIds.has(t.id) })),
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load services/tech stack items.");
      })
      .finally(() => {
        if (!cancelled) setTagsLoading(false);
      });

    listCategories()
      .then((cats) => {
        if (!cancelled) setCategories(cats);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load categories.");
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });

    // Non-critical — search-first suggestions just stay empty without it,
    // typed rows still save fine as custom features.
    listFeatures()
      .then((library) => {
        if (!cancelled) setFeatureLibrary(library);
      })
      .catch(() => undefined);

    // Same non-critical pattern for the Client name suggestions below —
    // GET /api/admin/clients so drafts/NDA'd clients suggest too, not just
    // the public directory.
    listClients()
      .then((directory) => {
        if (!cancelled) setClientDirectory(directory);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- originalServiceIds/originalTechIds are derived once from the `caseStudy` prop, which doesn't change across this component's lifetime
  }, []);

  // Search-first matching (doc §3/§4): a row's typed text resolves to a
  // library feature by exact name match, case-insensitive.
  const featureByName = useMemo(() => {
    const map = new Map<string, Feature>();
    for (const feature of featureLibrary) {
      map.set(feature.name.trim().toLowerCase(), feature);
    }
    return map;
  }, [featureLibrary]);

  // Every blob: URL created for a preview, so it can be revoked on unmount
  // regardless of which render created it. Never revoke a real ImageKit URL
  // (an existing item's previewUrl in edit mode).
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

  const handleProjectNameChange = (value: string) => {
    setProjectName(value);
    setSlug(slugify(value));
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
        folder: "/case-studies/covers",
        onProgress: setCoverProgress,
      });
      setCoverUrl(asset.url);
      setCoverPreview((prev) => {
        if (prev) releaseObjectUrl(prev);
        return asset.url;
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Cover upload failed.");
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
    e.preventDefault(); // don't let the click bubble to the wrapping <label> and reopen the picker
    if (coverPreview) releaseObjectUrl(coverPreview);
    setCoverFile(null);
    setCoverUrl(undefined);
    setCoverPreview(null);
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  const updateGalleryItem = (id: string, patch: Partial<GalleryItem>) => {
    setGallery((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleGalleryAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const newItems: GalleryItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: trackedObjectUrl(file),
      mediaType: file.type.startsWith("video/") ? "video" : "image",
      status: "uploading",
      progress: 0,
    }));
    setGallery((prev) => [...prev, ...newItems]);

    for (const item of newItems) {
      uploadToImageKit(item.file!, {
        folder: "/case-studies/gallery",
        onProgress: (progress) => updateGalleryItem(item.id, { progress }),
      })
        .then((asset) => {
          // No-op if the item was removed while its upload was in flight —
          // `prev` just won't have a matching id to update.
          setGallery((prev) =>
            prev.map((g) => {
              if (g.id !== item.id) return g;
              releaseObjectUrl(g.previewUrl);
              return { ...g, status: "done", progress: 100, previewUrl: asset.url, asset };
            }),
          );
        })
        .catch((error: unknown) => {
          toast.error(error instanceof Error ? error.message : "Mockup upload failed.");
          updateGalleryItem(item.id, { status: "error" });
        });
    }
  };

  const handleGalleryRemove = (id: string) => {
    setGallery((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) releaseObjectUrl(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const updateFeature = (
    id: string,
    field: "text" | "descriptionOverride",
    value: string
  ) => {
    setFeatures((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [field]: value } : f))
    );
  };

  const toggleFeatureHeadline = (id: string) => {
    setFeatures((prev) =>
      prev.map((f) => (f.id === id ? { ...f, isHeadline: !f.isHeadline } : f))
    );
  };

  const addFeature = () => {
    setFeatures((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: "", descriptionOverride: "", isHeadline: false },
    ]);
  };

  const removeFeature = (id: string) => {
    setFeatures((prev) => prev.filter((f) => f.id !== id));
  };

  const toggleTag = (
    setter: React.Dispatch<React.SetStateAction<Tag[]>>,
    id: string
  ) => {
    setter((prev) =>
      prev.map((tag) => (tag.id === id ? { ...tag, selected: !tag.selected } : tag))
    );
  };

  const handleDelete = async () => {
    if (!caseStudy || deleting) return;
    if (!window.confirm(`Delete "${caseStudy.projectName}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteCaseStudy(caseStudy.id);
      toast.success("Case study deleted.");
      router.push("/admin/work");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the case study.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (targetStatus: CaseStudyStatus) => {
    if (submitting) return;

    if (!projectName.trim() || !slug.trim()) {
      toast.error("Project name and slug are required.");
      return;
    }
    if (coverUploading || gallery.some((item) => item.status === "uploading")) {
      toast.error("Wait for uploads to finish before saving.");
      return;
    }

    setSubmitting(targetStatus);
    try {
      // Search-first (doc §4): a row whose typed text matches a library
      // feature's name links `featureId`; otherwise it falls back to a
      // project-only `customName`. The API rejects publishing with a
      // library-linked feature that has no seo_title yet (doc §1) — that
      // surfaces as the catch below's error toast, not a special case here.
      const featurePayloads = features
        .filter((f) => f.text.trim())
        .map((f, idx) => {
          const match = featureByName.get(f.text.trim().toLowerCase());
          return {
            existingId: f.existingId,
            payload: {
              ...(match ? { featureId: match.id } : { customName: f.text.trim() }),
              descriptionOverride: f.descriptionOverride.trim() || undefined,
              isHeadline: f.isHeadline,
              sortOrder: idx,
            },
          };
        });

      if (isEdit && caseStudy) {
        await updateCaseStudy(caseStudy.id, {
          projectName: projectName.trim(),
          clientName: clientName.trim() || undefined,
          slug: slug.trim(),
          summary: summary.trim() || undefined,
          problemContent,
          buildContent,
          outcomeContent,
          coverImageUrl: coverUrl,
          categoryId: categoryId || undefined,
          status: targetStatus,
          sortOrder,
        });

        // Diff every nested resource against what the case study already
        // had — there's no bulk-replace endpoint (see class comment above).
        const currentImageIds = new Set(gallery.filter((g) => g.existingId).map((g) => g.existingId!));
        const removedImageIds = caseStudy.images
          .filter((img) => !currentImageIds.has(img.id))
          .map((img) => img.id);
        const newImages = gallery.filter((g) => !g.existingId && g.status === "done" && g.asset);

        const currentFeatureIds = new Set(
          featurePayloads.filter((f) => f.existingId).map((f) => f.existingId!),
        );
        const removedFeatureIds = caseStudy.features
          .filter((f) => !currentFeatureIds.has(f.id))
          .map((f) => f.id);

        const currentServiceIds = new Set(serviceItems.filter((s) => s.selected).map((s) => s.id));
        const servicesToAttach = [...currentServiceIds].filter((id) => !originalServiceIds.has(id));
        const servicesToDetach = [...originalServiceIds].filter((id) => !currentServiceIds.has(id));

        const currentTechIds = new Set(techTags.filter((t) => t.selected).map((t) => t.id));
        const techToAttach = [...currentTechIds].filter((id) => !originalTechIds.has(id));
        const techToDetach = [...originalTechIds].filter((id) => !currentTechIds.has(id));

        await Promise.all([
          ...removedImageIds.map((imageId) => removeCaseStudyImage(caseStudy.id, imageId)),
          ...newImages.map((item) =>
            addCaseStudyImage(caseStudy.id, { url: item.asset!.url, mediaType: item.mediaType }),
          ),
          ...removedFeatureIds.map((featureRowId) => removeCaseStudyFeature(caseStudy.id, featureRowId)),
          ...featurePayloads.map(({ existingId, payload }) =>
            existingId
              ? updateCaseStudyFeature(caseStudy.id, existingId, payload)
              : addCaseStudyFeature(caseStudy.id, payload),
          ),
          ...servicesToAttach.map((serviceId) => attachCaseStudyService(caseStudy.id, serviceId)),
          ...servicesToDetach.map((serviceId) => detachCaseStudyService(caseStudy.id, serviceId)),
          ...techToAttach.map((techStackItemId) => attachCaseStudyTechnology(caseStudy.id, techStackItemId)),
          ...techToDetach.map((techStackItemId) => detachCaseStudyTechnology(caseStudy.id, techStackItemId)),
        ]);

        toast.success(targetStatus === "published" ? "Case study published." : "Draft saved.");
      } else {
        await createCaseStudy({
          projectName: projectName.trim(),
          clientName: clientName.trim() || undefined,
          slug: slug.trim(),
          summary: summary.trim() || undefined,
          problemContent,
          buildContent,
          outcomeContent,
          coverImageUrl: coverUrl,
          categoryId: categoryId || undefined,
          status: targetStatus,
          sortOrder,
          images: gallery
            .filter((item) => item.status === "done" && item.asset)
            .map((item, idx) => ({
              url: item.asset!.url,
              mediaType: item.mediaType,
              sortOrder: idx,
            })),
          features: featurePayloads.map(({ payload }) => payload),
          serviceIds: serviceItems.filter((s) => s.selected).map((s) => s.id),
          techStackItemIds: techTags.filter((t) => t.selected).map((t) => t.id),
        });

        toast.success(targetStatus === "published" ? "Case study published." : "Draft saved.");
      }

      router.push("/admin/work");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the case study.");
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className={cn(shared.shell, syne.variable, instrumentSans.variable, jetbrainsMono.variable)}>
      <div className={shared.topbar}>
        <div className={shared.crumb}>
          <span className={shared.wordmark}>Kvuli</span>
          <Link href="/admin/work" className={shared.crumbLink}>Work</Link>
          <span className={shared.sep}>/</span>
          <span className={shared.current}>{isEdit ? caseStudy!.projectName : "New Case Study"}</span>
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
        <h1 className={shared.pageTitle}>{isEdit ? "Edit Case Study" : "New Case Study"}</h1>
        <p className={shared.pageSub}>
          Fields map to <code>case_studies</code>, <code>case_study_images</code>, and{" "}
          <code>case_study_features</code> — {isEdit ? "Save Draft/Publish update" : "Save Draft/Publish create"}{" "}
          the row via <code>{isEdit ? "PATCH" : "POST"} /api/admin/case-studies</code>, cover/gallery
          uploads go straight to ImageKit. Services, category, and features are picked live from their
          own tables, not hardcoded.
        </p>

        {/* MAIN COLUMN */}
        <div>
          <div className={shared.card}>
            <div className={shared.cardTitle}>Project details</div>
            <div className={shared.cardHint}>
              The project name and slug drive the /work card and its detail URL.
            </div>

            <div className={shared.row2}>
              <div className={shared.field}>
                <label htmlFor="projectName">Project name</label>
                <input
                  type="text"
                  id="projectName"
                  placeholder="e.g. Northbound Villas Booking Platform"
                  value={projectName}
                  onChange={(e) => handleProjectNameChange(e.target.value)}
                />
              </div>
              <div className={shared.field}>
                <label htmlFor="clientName">
                  Client name <span className={shared.opt}>optional, if different from project name</span>
                </label>
                <input
                  type="text"
                  id="clientName"
                  list="client-name-options"
                  placeholder="e.g. Northbound Hospitality Group"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <datalist id="client-name-options">
                  {clientDirectory.map((client) => (
                    <option key={client.id} value={client.displayName} />
                  ))}
                </datalist>
                <div className={shared.help}>
                  Suggests from the <Link href="/admin/clients">client directory</Link> as you type —
                  still saved as plain text here, not yet linked by id (see doc §0/§7).
                </div>
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="slug">Slug</label>
              <div className={shared.slugRow}>
                <span className={shared.slugPrefix}>kvuli.dev/work/</span>
                <input
                  type="text"
                  id="slug"
                  placeholder="northbound-villas-booking-platform"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div className={shared.help}>
                Auto-generated from the project name — edit if you need a different URL.
              </div>
            </div>

            <div className={shared.field}>
              <label htmlFor="summary">
                Summary <span className={shared.opt}>card blurb, shown on the /work grid</span>
              </label>
              <textarea
                id="summary"
                maxLength={SUMMARY_MAX}
                placeholder="One or two sentences — what this project is, in plain terms."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
              <div className={shared.charCount}>{summary.length} / {SUMMARY_MAX}</div>
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Narrative</div>
            <div className={shared.cardHint}>
              Three fixed sections, not one free-text field — every case study gets the same
              structure. Headings below are the page template&apos;s; use H3/H4 only for sub-headings
              within a section (e.g. &quot;Backend&quot; / &quot;Frontend&quot; inside The Build).
            </div>

            <div className={styles.narrativeSection}>
              <div className={styles.narrativeHeading}>The Challenge</div>
              <RichTextEditor
                value={problemContent}
                onChange={setProblemContent}
                placeholder="What the client needed, and why it mattered."
              />
            </div>

            <div className={styles.narrativeSection}>
              <div className={styles.narrativeHeading}>The Build</div>
              <RichTextEditor
                value={buildContent}
                onChange={setBuildContent}
                placeholder="What we built, and how."
              />
            </div>

            <div className={styles.narrativeSection} style={{ marginBottom: 0 }}>
              <div className={styles.narrativeHeading}>The Outcome</div>
              <RichTextEditor
                value={outcomeContent}
                onChange={setOutcomeContent}
                placeholder="What changed as a result."
              />
            </div>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Cover image</div>
            <div className={shared.cardHint}>
              Shown as the thumbnail on the /work grid. Uploads go to ImageKit — this record only stores the returned URL.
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
                    {/* eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads), not a static import */}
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
                  <div className={shared.uploaderSub}>PNG or JPG, 1200×800 recommended</div>
                </div>
              )}
            </label>
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Mockup gallery</div>
            <div className={shared.cardHint}>
              Additional screenshots or short video clips shown on the case study detail page.
            </div>
            <div className={styles.galleryGrid}>
              {gallery.map((item, idx) => (
                <div key={item.id} className={styles.galleryItem}>
                  {item.mediaType === "video" ? (
                    <video src={item.previewUrl} muted controls className={styles.galleryMedia} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL (or a local blob: preview while it uploads)
                    <img src={item.previewUrl} alt={`Mockup ${idx + 1}`} className={styles.galleryMedia} />
                  )}
                  {item.status === "uploading" && (
                    <div className={shared.uploadOverlay}>{item.progress}%</div>
                  )}
                  {item.status === "error" && (
                    <div className={cn(shared.uploadOverlay, shared.uploadOverlayError)}>Upload failed</div>
                  )}
                  {item.mediaType === "video" && item.status === "done" && (
                    <span className={cn(styles.orderNum, styles.mediaTypeBadge)}>▶ video</span>
                  )}
                  <span className={styles.orderNum}>{idx + 1}</span>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    aria-label="Remove mockup"
                    onClick={() => handleGalleryRemove(item.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <label className={styles.galleryAdd}>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className={shared.uploaderFileInput}
                  onChange={handleGalleryAdd}
                />
                <div className={styles.plus}>＋</div>
                <div className={styles.lbl}>Add mockup</div>
              </label>
            </div>
            {gallery.length === 0 && (
              <div className={styles.galleryEmptyHint}>
                No mockups added yet — add at least one screenshot for the detail page.
              </div>
            )}
          </div>

          <div className={shared.card}>
            <div className={shared.cardTitle}>Features</div>
            <div className={shared.cardHint}>
              Search-first: type a name that matches the <code>features</code> library to link it
              (filterable via <code>/work?feature=</code>, marked with a filled dot) — anything else
              saves as a custom, project-only entry. Star a row to feature it in the /work grid card
              teaser (doc: capped at 3–4).
            </div>
            <div className={styles.featureTable}>
              <div className={styles.featureTableHead}>
                <span>Feature</span>
                <span>Description override <span className={shared.opt}>optional</span></span>
                <span />
                <span />
              </div>
              {features.map((feature) => {
                const libraryMatch = featureByName.get(feature.text.trim().toLowerCase());
                return (
                  <div key={feature.id} className={styles.featureRow}>
                    <div className={styles.featureNameCell}>
                      <span className={styles.dragHandle}>⠿</span>
                      {libraryMatch && (
                        <span
                          className={styles.libraryDot}
                          title={`Library-linked to "${libraryMatch.name}" — filterable via /work?feature=${libraryMatch.slug}`}
                        />
                      )}
                      <input
                        type="text"
                        list="feature-library-options"
                        placeholder="Search the feature library or type a new one"
                        value={feature.text}
                        onChange={(e) => updateFeature(feature.id, "text", e.target.value)}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Project-specific phrasing (optional)"
                      value={feature.descriptionOverride}
                      onChange={(e) => updateFeature(feature.id, "descriptionOverride", e.target.value)}
                    />
                    <button
                      type="button"
                      className={cn(styles.headlineToggle, feature.isHeadline && styles.headlineToggleOn)}
                      aria-pressed={feature.isHeadline}
                      aria-label="Toggle grid-card headline feature"
                      title="Show in the /work grid card teaser"
                      onClick={() => toggleFeatureHeadline(feature.id)}
                    >
                      ★
                    </button>
                    <button
                      type="button"
                      className={styles.featureRemove}
                      aria-label="Remove feature"
                      onClick={() => removeFeature(feature.id)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
            <datalist id="feature-library-options">
              {featureLibrary.map((feature) => (
                <option key={feature.id} value={feature.name} />
              ))}
            </datalist>
            <button type="button" className={styles.addFeatureBtn} onClick={addFeature}>
              <span style={{ fontSize: 15 }}>＋</span> Add feature
            </button>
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
                    ["published", "Published", "Live on /work immediately on save"],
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
              <div className={shared.cardTitle}>Service tags</div>
              <div className={shared.cardHint}>
                Pulled from the Services Directory (<code>services</code>) — powers the filter bar on
                /work and attaches via <code>case_study_services</code>. Select all that apply.
              </div>
              <div className={shared.tagPicker}>
                {tagsLoading && <span className={shared.opt}>Loading…</span>}
                {!tagsLoading && serviceItems.length === 0 && (
                  <span className={shared.opt}>None yet — add some via &quot;Manage services&quot;.</span>
                )}
                {serviceItems.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={cn(shared.tagChip, tag.selected && shared.tagChipSelected)}
                    onClick={() => toggleTag(setServiceItems, tag.id)}
                    aria-pressed={tag.selected}
                  >
                    <span className={shared.dot} />
                    {tag.label}
                  </button>
                ))}
              </div>
              <Link href="/admin/services" className={shared.tagManage}>
                + Manage services
              </Link>
            </div>

            <div className={shared.card}>
              <div className={shared.cardTitle}>Technologies used</div>
              <div className={shared.cardHint}>
                Drawn from the same stack registry used on /services. Drives search intent like &quot;Next.js developers&quot; via per-tech landing metadata.
              </div>
              <div className={shared.tagPicker}>
                {tagsLoading && <span className={shared.opt}>Loading…</span>}
                {!tagsLoading && techTags.length === 0 && (
                  <span className={shared.opt}>None yet — add some via &quot;Manage stack items&quot;.</span>
                )}
                {techTags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    className={cn(shared.tagChip, tag.selected && shared.tagChipSelected)}
                    onClick={() => toggleTag(setTechTags, tag.id)}
                    aria-pressed={tag.selected}
                  >
                    <span className={shared.dot} />
                    {tag.label}
                  </button>
                ))}
              </div>
              <Link href="/admin/tech-stack" className={shared.tagManage}>
                + Manage stack items
              </Link>
            </div>

            <div className={shared.card}>
              <div className={shared.cardTitle}>
                Linked category <span className={shared.opt} style={{ fontWeight: 400 }}>optional</span>
              </div>
              <div className={shared.cardHint}>
                Kvuli&apos;s internal build-pattern taxonomy (<code>project_categories</code>) — a
                strict 1:1, separate from the service tags above. Pulled live; at most one per case
                study.
              </div>
              <div className={shared.field} style={{ marginBottom: 0 }}>
                <select
                  id="categoryId"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={categoriesLoading}
                >
                  <option value="">— None —</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                {categoriesLoading && <div className={shared.help}>Loading categories…</div>}
                {!categoriesLoading && categories.length === 0 && (
                  <div className={shared.help}>
                    None yet — add one via <Link href="/admin/categories/new">/admin/categories/new</Link>.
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
                <div className={shared.help}>Lower numbers appear first on the /work grid.</div>
              </div>
              <hr className={shared.divider} />
              <div className={shared.metaRow}><span>id</span><span>{caseStudy?.id ?? "—, assigned on save"}</span></div>
              <div className={shared.metaRow}><span>created_at</span><span>{caseStudy?.createdAt ?? "—"}</span></div>
              {isEdit && (
                <div className={shared.metaRow}><span>updated_at</span><span>{caseStudy!.updatedAt}</span></div>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CaseStudyForm;
