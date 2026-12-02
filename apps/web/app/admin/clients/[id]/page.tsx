import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Client } from "@/lib/api/clients";
import ClientForm from "../../forms/ClientForm";

// /admin/clients/[id] — edit one client (Tab 1 — Details). Server
// Component: fetches straight from the NestJS API, `cache: "no-store"`.
async function fetchClient(id: string): Promise<Client | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/clients/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load client (${res.status})`);
  return (await res.json()) as Client;
}

const EditClientPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const client = await fetchClient(id);
  if (!client) notFound();

  return <ClientForm client={client} />;
};

export default EditClientPage;
