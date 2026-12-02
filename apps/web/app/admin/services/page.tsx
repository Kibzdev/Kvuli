import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { Service } from "@/lib/api/services";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import ServiceRowActions from "./ServiceRowActions";

// /admin/services — lists all Services Directory entries. See
// " SERVICES INFORMATION ARCHITECTURE.MD" §2 (/services). Server
// Component: fetches straight from the NestJS API, `cache: "no-store"` —
// same pattern as /admin/work.
async function fetchServices(): Promise<Service[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/services`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load services (${res.status})`);
  return (await res.json()) as Service[];
}

const PAGE_SIZE = 10;

const STATUS_STYLES: Record<string, string> = {
  published: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
};

const matchesQuery = (service: Service, query: string) =>
  [service.name, service.slug, service.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());

const ServicesList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchServices();
  const filtered = q ? all.filter((service) => matchesQuery(service, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Services</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/services/new">
            + Add Service
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/services" q={q} placeholder="Search by name, slug, or description…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No services yet — add one to get started.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No services match &quot;{q}&quot;. <Link href="/admin/services" className="text-primary hover:underline">Clear search</Link>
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
              {pageItems.map((service) => (
                <tr key={service.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4 text-lg">
                    {service.icon?.startsWith("http") ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                      <img src={service.icon} alt="" className="size-6 rounded object-cover" />
                    ) : (
                      service.icon || "—"
                    )}
                  </td>
                  <td className="py-3 pr-4 font-medium text-dark-400">{service.name}</td>
                  <td className="py-3 pr-4 text-light-500">{service.slug}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                        STATUS_STYLES[service.status ?? "draft"] ?? STATUS_STYLES.draft
                      }`}
                    >
                      {service.status ?? "draft"}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-light-500">{service.sortOrder ?? 0}</td>
                  <td className="py-3 pr-4">
                    <ServiceRowActions id={service.id} name={service.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/services"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="services"
        />
      )}
    </section>
  );
};

export default ServicesList;
