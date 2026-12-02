import { notFound } from "next/navigation";
import { getPublicCaseStudy } from "@/lib/api/public-case-studies";
import CaseStudyDetail from "@/components/work/CaseStudyDetail";

// /work/[slug] — despite the folder name, this param is the case study's
// slug (kvuli.dev/work/:slug, per the New Case Study form's own slug
// hint), not a uuid. Server Component: fetches straight from the NestJS
// public API — see "CASE STUDIES INFORMATION ARCHITECTURE.md" §4.
// Published only; a draft or unknown slug 404s rather than leaking
// unpublished content.
const WorkDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id: slug } = await params;
  const caseStudy = await getPublicCaseStudy(slug);
  if (!caseStudy) notFound();

  return <CaseStudyDetail caseStudy={caseStudy} />;
};

export default WorkDetailPage;
