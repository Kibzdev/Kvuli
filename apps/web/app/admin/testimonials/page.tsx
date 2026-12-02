import Link from "next/link";
import config from "@/lib/config";
import type { TestimonialWithClient } from "@/lib/api/testimonials";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import QuickAddTestimonialCta from "./QuickAddTestimonialCta";
import TestimonialRowActions from "./TestimonialRowActions";

// /admin/testimonials — the read-only cross-client list the nav
// placeholder always anticipated ("this cross-client view"). See
// "TESTIMONIAL INFORMATION ARCHITECTURE.md" §0/§4: creation/editing still
// only happens from a client's own Testimonials tab
// (TestimonialForm.tsx) — this page is a *view* across every client's
// testimonials plus a "quick add" CTA that still routes into that same
// per-client create flow, not a second way to create one. Server
// Component: fetches straight from the NestJS API, `cache: "no-store"` —
// same pattern as every other admin list page.
async function fetchTestimonials(): Promise<TestimonialWithClient[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/testimonials`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load testimonials (${res.status})`);
  return (await res.json()) as TestimonialWithClient[];
}

const PAGE_SIZE = 10;

const matchesQuery = (testimonial: TestimonialWithClient, query: string) =>
  [testimonial.authorName, testimonial.authorTitle, testimonial.client.displayName, testimonial.quoteContent, testimonial.caseStudyName]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());

const TestimonialsList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchTestimonials();
  const filtered = q ? all.filter((testimonial) => matchesQuery(testimonial, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Testimonials</h2>
        <QuickAddTestimonialCta />
      </div>

      <AdminSearchForm action="/admin/testimonials" q={q} placeholder="Search by author, client, or quote…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">
            No testimonials yet — use &quot;+ New Testimonial&quot; above, or open a client and use its
            Testimonials card.
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No testimonials match &quot;{q}&quot;. <Link href="/admin/testimonials" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Author</th>
                <th className="py-2 pr-4 font-medium">Client</th>
                <th className="py-2 pr-4 font-medium">Case study</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Featured</th>
                <th className="py-2 pr-4 font-medium">Sort</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((testimonial) => (
                <tr key={testimonial.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      {testimonial.authorPhotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                        <img src={testimonial.authorPhotoUrl} alt="" className="size-7 rounded-full object-cover" />
                      ) : (
                        <span className="flex size-7 items-center justify-center rounded-full bg-light-300 text-xs text-light-500">
                          {testimonial.authorName.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <div className="font-medium text-dark-400">{testimonial.authorName}</div>
                        {testimonial.authorTitle && (
                          <div className="text-xs text-light-500">{testimonial.authorTitle}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-light-500">
                    <Link href={`/admin/clients/${testimonial.client.id}`} className="hover:underline">
                      {testimonial.client.displayName}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{testimonial.caseStudyName ?? "—"}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                        testimonial.status === "published"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {testimonial.status ?? "draft"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{testimonial.isFeatured ? "★" : "—"}</td>
                  <td className="py-3 pr-4 text-light-500">{testimonial.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <TestimonialRowActions id={testimonial.id} clientId={testimonial.client.id} authorName={testimonial.authorName} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/testimonials"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="testimonials"
        />
      )}
    </section>
  );
};

export default TestimonialsList;
