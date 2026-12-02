import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { ProjectCategory } from "@/lib/api/categories";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import CategoryRowActions from "./CategoryRowActions";

// /admin/categories — lists the (normally exactly 4) project_categories.
// See "CATEGORIES INFORMATION ARCHITECTURE.md" §2. Server Component:
// fetches straight from the NestJS API, `cache: "no-store"` — same
// pattern as /admin/work. Search/pagination included for consistency with
// the other list pages even though this table is rarely more than 4 rows.
async function fetchCategories(): Promise<ProjectCategory[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/categories`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load categories (${res.status})`);
  return (await res.json()) as ProjectCategory[];
}

const PAGE_SIZE = 10;

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
};

const matchesQuery = (category: ProjectCategory, query: string) =>
  [category.name, category.slug, category.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());

const CategoriesList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchCategories();
  const filtered = q ? all.filter((category) => matchesQuery(category, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Categories</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/categories/new">
            + Add Category
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/categories" q={q} placeholder="Search by name, slug, or description…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No categories yet — seed the initial 4, or add one.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No categories match &quot;{q}&quot;. <Link href="/admin/categories" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Icon</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Slug</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Sort</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((category) => (
                <tr key={category.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4 text-lg">
                    {category.icon?.startsWith("http") ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                      <img src={category.icon} alt="" className="size-6 rounded object-cover" />
                    ) : (
                      category.icon || "—"
                    )}
                  </td>
                  <td className="py-3 pr-4 font-medium text-dark-400">{category.name}</td>
                  <td className="py-3 pr-4 text-light-500">{category.slug}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                        STATUS_STYLES[category.status ?? "draft"] ?? STATUS_STYLES.draft
                      }`}
                    >
                      {category.status ?? "draft"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{category.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <CategoryRowActions id={category.id} name={category.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/categories"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="categories"
        />
      )}
    </section>
  );
};

export default CategoriesList;
