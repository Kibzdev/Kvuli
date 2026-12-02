import config from "@/lib/config";
import type {
  CaseStudyImage,
  CaseStudyFeatureRow,
  LinkedRef,
  RichTextContent,
} from "./case-studies";

// Public (unauthenticated) reads for the case-studies API — GET
// /api/case-studies and /api/case-studies/:slug, published only. See
// "CASE STUDIES INFORMATION ARCHITECTURE.md" §4. Distinct from
// lib/api/case-studies.ts, which is the *admin* client (goes through
// request()'s /api/admin base) — these hit the NestJS API directly, the
// same "Server Components call the NestJS API directly" pattern used by
// every admin list page's own fetch helper.

export interface PublicCategoryRef {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
}

export interface PublicHeadlineFeature {
  id: string;
  name: string | null;
}

// The GET /api/case-studies (list) shape — flat row + category +
// is_headline features only (doc §4: "case_study_features where
// is_headline = true for grid teasers"), not the full narrative/gallery.
export interface PublicCaseStudyListItem {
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
  category: PublicCategoryRef | null;
  headlineFeatures: PublicHeadlineFeature[];
  sortOrder: number;
  publishedAt: string | null;
}

// The GET /api/case-studies/:slug (detail) shape — everything.
export interface PublicCaseStudyDetail {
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
  category: PublicCategoryRef | null;
  images: CaseStudyImage[];
  features: CaseStudyFeatureRow[];
  technologies: LinkedRef[];
  services: LinkedRef[];
  sortOrder: number;
  publishedAt: string | null;
}

// `cache: "no-store"` — a case study needs to reflect an admin publish
// immediately, not after a 60s ISR window. This used to be
// `next: { revalidate: 60 }`, which made both /work and /work/[slug]
// static/ISR routes: the *first* visitor after the 60s window still got
// the stale version (ISR's stale-while-revalidate only regenerates in the
// background for the *next* request), so a just-published edit could sit
// unseen far longer than 60s on a page without steady traffic — reported
// as "rehydration after update is slow and using the old cache even after
// publishing." Same `cache: "no-store"` every admin page already uses for
// exactly this reason (mutable data that must be instantly fresh); the
// throughput trade-off is worth it here since this is a portfolio site,
// not high-traffic content.
export async function listPublicCaseStudies(): Promise<PublicCaseStudyListItem[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/case-studies`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load case studies (${res.status})`);
  return (await res.json()) as PublicCaseStudyListItem[];
}

export async function getPublicCaseStudy(slug: string): Promise<PublicCaseStudyDetail | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/case-studies/${slug}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load case study (${res.status})`);
  return (await res.json()) as PublicCaseStudyDetail;
}
