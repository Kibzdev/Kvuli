import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { Vertical } from "@/lib/api/verticals";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import VerticalRowActions from "./VerticalRowActions";

// /admin/verticals — the 8 industry cards shown on the public site as a
// trust signal. See "VERTICALS AND STACKS.md" §2 (Verticals tab).
//
// Split out from the combined "Verticals & Stack" page the doc §0
// describes into its own route, by explicit request — see the note in
// constants/index.ts. `verticals` and `tech_stack_items` still have no FK
// relationship to each other (doc §0).
//
// Server Component: fetches straight from the NestJS API per
// INFORMATION ARCHITECTURE.md §0 ("Server Components call the NestJS API
// directly ... for initial render"). `cache: "no-store"` since this is
// mutable admin data. Search + pagination are server-rendered over the
// full fetched list — same approach as /admin/work.
async function fetchVerticals(): Promise<Vertical[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/verticals`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load verticals (${res.status})`);
  return (await res.json()) as Vertical[];
}

const PAGE_SIZE = 10;

const matchesQuery = (vertical: Vertical, query: string) =>
  [vertical.name, vertical.examples].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase());

const VerticalsList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchVerticals();
  const filtered = q ? all.filter((vertical) => matchesQuery(vertical, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Verticals</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/verticals/new">
            + Add Vertical
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/verticals" q={q} placeholder="Search by name or examples…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No verticals yet — seed the initial 8, or add one.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No verticals match &quot;{q}&quot;. <Link href="/admin/verticals" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Icon</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Examples</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((vertical) => (
                <tr key={vertical.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4 text-lg">
                    {vertical.icon?.startsWith("http") ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                      <img src={vertical.icon} alt="" className="size-6 rounded object-cover" />
                    ) : (
                      vertical.icon || "—"
                    )}
                  </td>
                  <td className="py-3 pr-4 font-medium text-dark-400">{vertical.name}</td>
                  <td className="py-3 pr-4 text-light-500">{vertical.examples || "—"}</td>
                  <td className="py-3 pr-4">
                    <VerticalRowActions id={vertical.id} name={vertical.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/verticals"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="verticals"
        />
      )}
    </section>
  );
};

export default VerticalsList;
