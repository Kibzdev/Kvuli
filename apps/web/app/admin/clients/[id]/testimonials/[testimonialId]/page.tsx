import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Client } from "@/lib/api/clients";
import type { Testimonial } from "@/lib/api/testimonials";
import TestimonialForm from "../../../../forms/TestimonialForm";

// /admin/clients/[id]/testimonials/[testimonialId] — edit one testimonial.
// See "TESTIMONIAL INFORMATION ARCHITECTURE.md" §0/§4. Server Component:
// fetches both the client and the testimonial straight from the NestJS
// API, `cache: "no-store"`. 404s if either doesn't exist, or if the
// testimonial exists but belongs to a *different* client than `id` —
// there's no sensible edit screen for a testimonial reached via the wrong
// client's URL, even though the testimonial's own route
// (/api/admin/testimonials/:id) doesn't itself scope by client.
async function fetchClient(id: string): Promise<Client | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/clients/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load client (${res.status})`);
  return (await res.json()) as Client;
}

async function fetchTestimonial(id: string): Promise<Testimonial | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/testimonials/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load testimonial (${res.status})`);
  return (await res.json()) as Testimonial;
}

const EditTestimonialPage = async ({
  params,
}: {
  params: Promise<{ id: string; testimonialId: string }>;
}) => {
  const { id, testimonialId } = await params;
  const [client, testimonial] = await Promise.all([fetchClient(id), fetchTestimonial(testimonialId)]);
  if (!client || !testimonial || testimonial.clientId !== client.id) notFound();

  return <TestimonialForm client={client} testimonial={testimonial} />;
};

export default EditTestimonialPage;
