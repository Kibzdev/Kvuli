import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Client } from "@/lib/api/clients";
import TestimonialForm from "../../../../forms/TestimonialForm";

// /admin/clients/[id]/testimonials/new — see
// "TESTIMONIAL INFORMATION ARCHITECTURE.md" §0/§4: creation always starts
// from "which client is this about," so this route is nested under the
// client rather than a standalone /admin/testimonials/new. Server
// Component: fetches the client straight from the NestJS API,
// `cache: "no-store"` — TestimonialForm needs it both to pre-fill the
// author defaults (doc §1) and to show the anonymization warning (doc §5).
async function fetchClient(id: string): Promise<Client | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/clients/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load client (${res.status})`);
  return (await res.json()) as Client;
}

const NewTestimonialPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const client = await fetchClient(id);
  if (!client) notFound();

  return <TestimonialForm client={client} />;
};

export default NewTestimonialPage;
