import Link from "next/link";
import { Button } from "@/components/ui/button";
import config from "@/lib/config";
import type { Client } from "@/lib/api/clients";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import AdminPagination from "@/components/admin/AdminPagination";
import ClientRowActions from "./ClientRowActions";

// /admin/clients — lists all clients: logo/photo thumbnail, name,
// public/NDA status. See "CLIENT INFORMATION ARCHITECTURE.md" §2. Server
// Component: fetches straight from the NestJS API, `cache: "no-store"` —
// same pattern as /admin/work. Case study count isn't shown yet —
// case_studies.client_id doesn't exist as a real column (see doc §0/§7;
// same note as ClientForm.tsx), so there's nothing to count against.
async function fetchClients(): Promise<Client[]> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/clients`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Could not load clients (${res.status})`);
  return (await res.json()) as Client[];
}

const PAGE_SIZE = 10;

const matchesQuery = (client: Client, query: string) =>
  [client.displayName, client.slug, client.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());

const ClientsList = async ({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) => {
  const { q: rawQuery, page: rawPage } = await searchParams;
  const q = rawQuery?.trim() ?? "";

  const all = await fetchClients();
  const filtered = q ? all.filter((client) => matchesQuery(client, q)) : all;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(rawPage) || 1), totalPages);
  const start = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  return (
    <section className="w-full rounded-2xl bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Clients</h2>
        <Button className="bg-primary-admin asChild text-primary">
          <Link href="/admin/clients/new">
            + Add Client
          </Link>
        </Button>
      </div>

      <AdminSearchForm action="/admin/clients" q={q} placeholder="Search by name, slug, or description…" />

      <div className="mt-5 w-full overflow-x-auto">
        {all.length === 0 ? (
          <p className="text-sm text-light-500">No clients yet — add one to get started.</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-light-500">
            No clients match &quot;{q}&quot;. <Link href="/admin/clients" className="text-primary hover:underline">Clear search</Link>
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-light-400 text-xs uppercase tracking-wide text-light-500">
                <th className="py-2 pr-4 font-medium">Logo/Photo</th>
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Type</th>
                <th className="py-2 pr-4 font-medium">Visibility</th>
                <th className="py-2 pr-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((client) => (
                <tr key={client.id} className="border-b border-light-400/60">
                  <td className="py-3 pr-4">
                    {client.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL
                      <img src={client.avatarUrl} alt="" className="size-10 rounded-full object-cover" />
                    ) : (
                      <div className="flex size-10 items-center justify-center rounded-full bg-light-300 text-light-500">
                        —
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-dark-400">{client.displayName}</div>
                    <div className="text-xs text-light-500">{client.slug}</div>
                  </td>
                  <td className="py-3 pr-4 text-light-500 capitalize">{client.clientType}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        client.isPublic ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {client.isPublic ? "Public" : "NDA / private"}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <ClientRowActions id={client.id} displayName={client.displayName} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <AdminPagination
          basePath="/admin/clients"
          q={q}
          page={page}
          totalPages={totalPages}
          start={start + 1}
          end={Math.min(start + PAGE_SIZE, filtered.length)}
          total={filtered.length}
          itemLabel="clients"
        />
      )}
    </section>
  );
};

export default ClientsList;
