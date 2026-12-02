import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { Feature } from "@/lib/api/features";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import FeatureRowActions from "./FeatureRowActions";

// /admin/matrix — the feature library, one row per `features` entry with
// its per-category cell counts. See "FEATURES INFORMATION ARCHITECTURE.md"
// §2. This is a flat library table, not the full interactive
// core/optional/n-a <MatrixGrid> — that scoping decision was made when the
// Feature Matrix API was first built (this page was a bare placeholder
// until now); per-cell values are edited from each feature's own edit page
// (/admin/matrix/[id]) instead of a spreadsheet-style grid here.
//
// Server Component: fetches straight from the NestJS API, `cache:
// "no-store"` — same pattern as /admin/work.
async function fetchFeatures(): Promise<Feature[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/features`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load features (${res.status})`);
  return (await res.json()) as Feature[];
}

const PAGE_SIZE = 10;

const matchesQuery = (feature: Feature, query: string) =>
  [feature.name, feature.slug, feature.group, feature.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());

const cellSummary = (feature: Feature) => {
  const core = feature.cells.filter((c) => c.value === "core").length;
  const optional = feature.cells.filter((c) => c.value === "optional").length;
  if (feature.cells.length === 0) return "—";
  return `${core} core · ${optional} optional`;
};

const FeatureMatrixList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchFeatures();
  const filtered = q ? all.filter((feature) => matchesQuery(feature, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Feature Matrix</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/matrix/new">
            + Add Feature
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/matrix" q={q} placeholder="Search by name, slug, or group…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No features yet — add the first one to the library.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No features match &quot;{q}&quot;. <Link href="/admin/matrix" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Slug</th>
                <th className="py-2 pr-4 font-medium">Group</th>
                <th className="py-2 pr-4 font-medium">Matrix cells</th>
                <th className="py-2 pr-4 font-medium">Sort</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((feature) => (
                <tr key={feature.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4 font-medium text-dark-400">{feature.name}</td>
                  <td className="py-3 pr-4 text-light-500">{feature.slug}</td>
                  <td className="py-3 pr-4 text-light-500">{feature.group || "—"}</td>
                  <td className="py-3 pr-4 text-light-500">{cellSummary(feature)}</td>
                  <td className="py-3 pr-4 text-light-500">{feature.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <FeatureRowActions id={feature.id} name={feature.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/matrix"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="features"
        />
      )}
    </section>
  );
};

export default FeatureMatrixList;
