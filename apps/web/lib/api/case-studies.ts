import type { JSONContent } from "@tiptap/react";
import { request } from "./client";

// Client for the NestJS case-studies API (apps/api/src/case-studies).
// See INFORMATION ARCHITECTURE.md §2 (/work, /work/[id]). Lookups
// (service tags, tech stack items) live in ./lookups — shared with the New
// Service form.

// A TipTap/ProseMirror JSON document — see
// "CASE STUDIES INFORMATION ARCHITECTURE.md" §3. Re-exported here so
// callers don't need their own @tiptap/react import just to type a
// narrative field.
export type RichTextContent = JSONContent;

export type CaseStudyStatus = "draft" | "published";
export type CaseStudyMediaType = "image" | "video";

export interface CreateCaseStudyImageInput {
  url: string;
  mediaType?: CaseStudyMediaType;
  altText?: string;
  sortOrder?: number;
}

// See "FEATURES INFORMATION ARCHITECTURE.md" §1/§3 — either `featureId`
// (library-linked, search-first) or `customName` (project-only fallback)
// should be set; the API enforces "one of the two", not this type.
export interface CreateCaseStudyFeatureInput {
  featureId?: string;
  customName?: string;
  descriptionOverride?: string;
  isHeadline?: boolean;
  sortOrder?: number;
}

export interface CreateCaseStudyPayload {
  projectName: string;
  clientName?: string;
  slug: string;
  summary?: string;
  // The narrative — 3 separate TipTap documents, not one free-text field,
  // each rendered under a fixed heading ("The Challenge" / "The Build" /
  // "The Outcome"). See "CASE STUDIES INFORMATION ARCHITECTURE.md" §3.
  problemContent?: RichTextContent;
  buildContent?: RichTextContent;
  outcomeContent?: RichTextContent;
  coverImageUrl?: string;
  // Kvuli's build-pattern taxonomy — see "CATEGORIES INFORMATION
  // ARCHITECTURE.md" §0 (a case study links to at most one category).
  categoryId?: string;
  status?: CaseStudyStatus;
  sortOrder?: number;
  images?: CreateCaseStudyImageInput[];
  features?: CreateCaseStudyFeatureInput[];
  // The older flat service_tags list — kept for API completeness (see
  // service_tags.ts), but the New Case Study form submits `serviceIds`
  // (the Services Directory, see " SERVICES INFORMATION ARCHITECTURE.MD"
  // §0) instead.
  serviceTagIds?: string[];
  serviceIds?: string[];
  techStackItemIds?: string[];
}

// The flat row shape `GET /admin/case-studies` (findAll) returns — no
// nested resources. Used by the /admin/work list table.
export interface CaseStudy {
  id: string;
  projectName: string;
  clientName: string | null;
  slug: string;
  summary: string | null;
  problemContent: RichTextContent | null;
  buildContent: RichTextContent | null;
  outcomeContent: RichTextContent | null;
  coverImageUrl: string | null;
  categoryId: string | null;
  status: CaseStudyStatus;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CaseStudyImage {
  id: string;
  caseStudyId: string;
  url: string;
  mediaType: CaseStudyMediaType;
  altText: string | null;
  sortOrder: number;
  createdAt: string;
  // No updatedAt — case_study_images.ts has no such column (a gallery item
  // is added/removed, never edited in place).
}

export interface LinkedFeatureRef {
  id: string;
  name: string;
  slug: string;
  group: string | null;
  seoTitle: string | null;
}

export interface CaseStudyFeatureRow {
  id: string;
  caseStudyId: string;
  featureId: string | null;
  customName: string | null;
  descriptionOverride: string | null;
  isHeadline: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  feature: LinkedFeatureRef | null;
}

export interface LinkedRef {
  id: string;
  name: string;
  slug: string;
}

// The enriched shape `GET /admin/case-studies/:id` (findOne) returns — the
// flat row plus every nested resource, joined. Used by the edit page.
export interface CaseStudyDetail extends CaseStudy {
  images: CaseStudyImage[];
  features: CaseStudyFeatureRow[];
  serviceTags: LinkedRef[];
  technologies: LinkedRef[];
  services: LinkedRef[];
}

export type UpdateCaseStudyPayload = Partial<Omit<CreateCaseStudyPayload, "images" | "features">>;

export const listCaseStudies = () => request<CaseStudy[]>("/case-studies");
export const getCaseStudy = (id: string) => request<CaseStudyDetail>(`/case-studies/${id}`);

export const createCaseStudy = (payload: CreateCaseStudyPayload) =>
  request<CaseStudyDetail>("/case-studies", { method: "POST", body: JSON.stringify(payload) });

export const updateCaseStudy = (id: string, payload: UpdateCaseStudyPayload) =>
  request<CaseStudyDetail>(`/case-studies/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteCaseStudy = (id: string) =>
  request<{ id: string }>(`/case-studies/${id}`, { method: "DELETE" });

// ─── Images (gallery) ───────────────────────────────────────────────────────

export const addCaseStudyImage = (caseStudyId: string, payload: CreateCaseStudyImageInput) =>
  request<CaseStudyImage>(`/case-studies/${caseStudyId}/images`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const removeCaseStudyImage = (caseStudyId: string, imageId: string) =>
  request<{ id: string }>(`/case-studies/${caseStudyId}/images/${imageId}`, { method: "DELETE" });

// ─── Features ────────────────────────────────────────────────────────────
// See "FEATURES INFORMATION ARCHITECTURE.md" §1/§3.

export const addCaseStudyFeature = (caseStudyId: string, payload: CreateCaseStudyFeatureInput) =>
  request<CaseStudyFeatureRow>(`/case-studies/${caseStudyId}/features`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCaseStudyFeature = (
  caseStudyId: string,
  featureRowId: string,
  payload: Partial<CreateCaseStudyFeatureInput>,
) =>
  request<CaseStudyFeatureRow>(`/case-studies/${caseStudyId}/features/${featureRowId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const removeCaseStudyFeature = (caseStudyId: string, featureRowId: string) =>
  request<{ id: string }>(`/case-studies/${caseStudyId}/features/${featureRowId}`, {
    method: "DELETE",
  });

// ─── Service tags (Services Directory attachment) ──────────────────────────
// See " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1 — attaches via
// case_study_services, from here, not from the services module's own routes.

export const attachCaseStudyService = (caseStudyId: string, serviceId: string) =>
  request<{ caseStudyId: string; serviceId: string }>("/case-study-services", {
    method: "POST",
    body: JSON.stringify({ caseStudyId, serviceId }),
  });

export const detachCaseStudyService = (caseStudyId: string, serviceId: string) =>
  request<{ caseStudyId: string; serviceId: string }>(
    `/case-study-services/${caseStudyId}/${serviceId}`,
    { method: "DELETE" },
  );

// ─── Technologies ───────────────────────────────────────────────────────────

export const attachCaseStudyTechnology = (caseStudyId: string, techStackItemId: string) =>
  request<{ caseStudyId: string; techStackItemId: string }>("/case-study-technologies", {
    method: "POST",
    body: JSON.stringify({ caseStudyId, techStackItemId }),
  });

export const detachCaseStudyTechnology = (caseStudyId: string, techStackItemId: string) =>
  request<{ caseStudyId: string; techStackItemId: string }>(
    `/case-study-technologies/${caseStudyId}/${techStackItemId}`,
    { method: "DELETE" },
  );
