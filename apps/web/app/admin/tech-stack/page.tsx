import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { TechStackItem } from "@/lib/api/tech-stack-items";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import TechStackRowActions from "./TechStackRowActions";

// /admin/tech-stack — the technology registry, single source of truth
// reused by the Work and Services modules' <TechStackPicker>. See
// "VERTICALS AND STACKS.md" §2. Server Component: fetches straight from
// the NestJS API, `cache: "no-store"` — same pattern as /admin/work.
// Search + pagination are server-rendered over the full fetched list, same
// approach and same caveat as /admin/work (revisit if this table ever gets
// large).
async function fetchTechStackItems(): Promise<TechStackItem[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/tech-stack-items`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load tech stack items (${res.status})`);
  return (await res.json()) as TechStackItem[];
}

const PAGE_SIZE = 10;

const LAYER_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  data: "Data",
  realtime_payments: "Realtime & Payments",
  maps_storage: "Maps & Storage",
  deploy: "Deploy",
  ai: "AI",
};

const matchesQuery = (item: TechStackItem, query: string) =>
  [item.name, item.slug, item.layer].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase());

const TechStackList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchTechStackItems();
  const filtered = q ? all.filter((item) => matchesQuery(item, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Tech Stack</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/tech-stack/new">
            + Add Tech Item
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/tech-stack" q={q} placeholder="Search by name, slug, or layer…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No tech stack items yet — add one to get started.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No items match &quot;{q}&quot;. <Link href="/admin/tech-stack" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Slug</th>
                <th className="py-2 pr-4 font-medium">Layer</th>
                <th className="py-2 pr-4 font-medium">Add-on</th>
                <th className="py-2 pr-4 font-medium">Sort</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item) => (
                <tr key={item.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4 font-medium text-dark-400">{item.name}</td>
                  <td className="py-3 pr-4 text-light-500">{item.slug}</td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-primary-admin/15 px-2.5 py-1 text-xs font-medium text-primary">
                      {LAYER_LABELS[item.layer] ?? item.layer}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{item.isAddon ? "Yes" : "—"}</td>
                  <td className="py-3 pr-4 text-light-500">{item.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <TechStackRowActions id={item.id} name={item.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/tech-stack"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="tech stack items"
        />
      )}
    </section>
  );
};

export default TechStackList;
