import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { CaseStudy } from "@/lib/api/case-studies";
import WorkRowActions from "./WorkRowActions";

// /admin/work — lists case_studies. See INFORMATION ARCHITECTURE.md §2
// (/work). Server Component: fetches straight from the NestJS API per the
// doc's §0 ("Server Components call the NestJS API directly ... for
// initial render"), `cache: "no-store"` since this is mutable admin data —
// same pattern as /admin/verticals.
//
// Search and pagination are both server-rendered via `searchParams` (a
// plain GET form + <Link>s to page numbers) rather than client-side state —
// the case-studies API has no search/pagination query params of its own
// yet, so both are done here over the full fetched list. Revisit if the
// case-studies table ever grows large enough that fetching everything on
// every page load stops being reasonable.
async function fetchCaseStudies(): Promise<CaseStudy[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/case-studies`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load case studies (${res.status})`);
  return (await res.json()) as CaseStudy[];
}

const PAGE_SIZE = 10;

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
};

const matchesQuery = (caseStudy: CaseStudy, query: string) => {
  const haystack = [caseStudy.projectName, caseStudy.clientName, caseStudy.slug]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
};

const buildHref = (params: { q: string; page: number }) => {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.page > 1) search.set("page", String(params.page));
  const qs = search.toString();
  return qs ? `/admin/work?${qs}` : "/admin/work";
};

const WorkList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchCaseStudies();
  const filtered = q ? all.filter((cs) => matchesQuery(cs, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Work</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/work/new">
            + Add Case Study
          </Link>
        </Button>
      </div>

      <form action="/admin/work" method="GET" className="mt-5 flex max-w-md gap-2">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by project, client, or slug…"
          className="w-full rounded-lg border border-light-400 px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <Button type="submit" variant="outline" className="shrink-0">
          Search
        </Button>
        {q && (
          <Link
            href="/admin/work"
            className="flex shrink-0 items-center text-sm text-light-500 hover:underline"
          >
            Clear
          </Link>
        )}
      </form>

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No case studies yet — add one to get started.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No case studies match &quot;{q}&quot;. <Link href="/admin/work" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Cover</th>
                <th className="py-2 pr-4 font-medium">Project</th>
                <th className="py-2 pr-4 font-medium">Slug</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Sort</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((caseStudy) => (
                <tr key={caseStudy.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4">
                    {caseStudy.coverImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                      <img
                        src={caseStudy.coverImageUrl}
                        alt=""
                        className="size-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex size-12 items-center justify-center rounded-lg bg-light-300 text-light-500">
                        —
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-dark-400">{caseStudy.projectName}</div>
                    {caseStudy.clientName && (
                      <div className="text-xs text-light-500">{caseStudy.clientName}</div>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-light-500">{caseStudy.slug}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                        STATUS_STYLES[caseStudy.status ?? "draft"] ?? STATUS_STYLES.draft
                      }`}
                    >
                      {caseStudy.status ?? "draft"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{caseStudy.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <WorkRowActions
                      id={caseStudy.id}
                      slug={caseStudy.slug}
                      projectName={caseStudy.projectName}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-light-500">
          <span>
            Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}
            {q ? ` matching "${q}"` : ""}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Link href={buildHref({ q, page: page - 1 })} className="rounded-md border border-light-400 px-3 py-1 hover:bg-light-300">
                ← Prev
              </Link>
            ) : (
              <span className="rounded-md border border-light-400 px-3 py-1 opacity-40">← Prev</span>
            )}
            <span className="px-1">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={buildHref({ q, page: page + 1 })} className="rounded-md border border-light-400 px-3 py-1 hover:bg-light-300">
                Next →
              </Link>
            ) : (
              <span className="rounded-md border border-light-400 px-3 py-1 opacity-40">Next →</span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default WorkList;
