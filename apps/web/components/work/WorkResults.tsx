import { WorkItem } from '../../types';
import { listPublicCaseStudies } from '@/lib/api/public-case-studies';
import WorkCard from "./WorkCard";

// Server Component: pulls every published case study straight from the
// NestJS API (see "CASE STUDIES INFORMATION ARCHITECTURE.md" §4 — /work
// reads published case_studies). Replaces the old hardcoded WORK_ITEMS
// mock array.
export default async function WorkResults() {
  const caseStudies = await listPublicCaseStudies();

  const items: WorkItem[] = caseStudies.map((cs) => ({
    id: cs.id,
    title: cs.projectName,
    coverImage: cs.coverImageUrl,
    gallery: [],
    slug: cs.slug,
    summary: cs.summary ?? undefined,
    categoryName: cs.category?.name,
  }));

  if (items.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-light-500">
        No published case studies yet — check back soon.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <WorkCard key={item.id} item={item} />
      ))}
    </div>
  );
}
