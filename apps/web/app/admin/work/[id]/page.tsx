import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { CaseStudyDetail } from "@/lib/api/case-studies";
import CaseStudyForm from "../../forms/CaseStudyForm";

// /admin/work/[id] — edit one case study: project details, cover image,
// mockup gallery, service tags, technologies, feature list, optional linked
// category, publish toggle. See INFORMATION ARCHITECTURE.md §2 (/work/[id]).
//
// Server Component: fetches straight from the NestJS API per the doc's §0
// ("Server Components call the NestJS API directly ... for initial
// render"). `cache: "no-store"` since this is mutable admin data — same
// pattern as /admin/verticals/[id]. GET /admin/case-studies/:id returns the
// enriched shape (images/features/serviceTags/technologies/services all
// joined), which CaseStudyForm needs to pre-populate every picker.
async function fetchCaseStudy(id: string): Promise<CaseStudyDetail | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/case-studies/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load case study (${res.status})`);
  return (await res.json()) as CaseStudyDetail;
}

const CaseStudyDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const caseStudy = await fetchCaseStudy(id);
  if (!caseStudy) notFound();

  return <CaseStudyForm caseStudy={caseStudy} />;
};

export default CaseStudyDetailPage;
