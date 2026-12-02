import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Service } from "@/lib/api/services";
import ServiceForm from "../../forms/ServiceForm";

// /admin/services/[id] — edit one service. See
// " SERVICES INFORMATION ARCHITECTURE.MD" §2 (/services/[id]). Server
// Component: fetches straight from the NestJS API, `cache: "no-store"` —
// same pattern as /admin/verticals/[id]. The enriched shape includes
// technologies and linked case studies, both used by ServiceForm.
async function fetchService(id: string): Promise<Service | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/services/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load service (${res.status})`);
  return (await res.json()) as Service;
}

const EditServicePage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const service = await fetchService(id);
  if (!service) notFound();

  return <ServiceForm service={service} />;
};

export default EditServicePage;
