import { request } from "./client";

// Client for the NestJS testimonials API (apps/api/src/testimonials) —
// see "TESTIMONIAL INFORMATION ARCHITECTURE.md". Always scoped to a
// client: list/create go through /admin/clients/:clientId/testimonials
// (doc §0/§4 — "creation always starts from which client is this about"),
// while a single testimonial's own id is enough for read/update/delete.

export type TestimonialStatus = "draft" | "published";

export interface CreateTestimonialPayload {
  // Doc §4: restricted (in the UI's <CaseStudyLinkPicker>) to this
  // client's own case studies — case_studies.client_id doesn't exist yet
  // (see clients.ts's own header comment), so the picker here just offers
  // every case study; the server only validates the id exists at all.
  caseStudyId?: string;

  // Doc §1: who's actually quoted — independent of the client's own
  // contact_* fields, even though this form pre-fills from them.
  authorName: string;
  authorTitle?: string;
  authorPhotoUrl?: string;

  // Plain text, not rich text (doc §3) — a quote with headings/bullet
  // lists would look manufactured.
  quoteContent?: string;
  videoUrl?: string;
  videoThumbnailUrl?: string;

  // Doc §5: required before *publish* only when the linked client is
  // non-public — the API enforces this at publish time, not on every save.
  anonymizedByline?: string;

  rating?: number; // optional, 1–5
  isFeatured?: boolean; // Home carousel (doc §6)
  sortOrder?: number;
  status?: TestimonialStatus;
}

export type UpdateTestimonialPayload = Partial<CreateTestimonialPayload>;

export interface Testimonial extends CreateTestimonialPayload {
  id: string;
  clientId: string;
  createdAt: string;
  updatedAt: string;
}

// GET /admin/testimonials — the read-only cross-client list for
// /admin/testimonials, added on top of the per-client CRUD above once
// that per-client tab existed to link out to (see
// TestimonialsService.findAll's own comment). Each row carries enough
// client/case-study context to render a useful table without an N+1
// client-side fetch per row.
export interface TestimonialWithClient extends Testimonial {
  client: { id: string; displayName: string; slug: string };
  caseStudyName: string | null;
}

export const listTestimonials = () => request<TestimonialWithClient[]>("/testimonials");

export const listTestimonialsForClient = (clientId: string) =>
  request<Testimonial[]>(`/clients/${clientId}/testimonials`);

export const createTestimonial = (clientId: string, payload: CreateTestimonialPayload) =>
  request<Testimonial>(`/clients/${clientId}/testimonials`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getTestimonial = (id: string) => request<Testimonial>(`/testimonials/${id}`);

export const updateTestimonial = (id: string, payload: UpdateTestimonialPayload) =>
  request<Testimonial>(`/testimonials/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteTestimonial = (id: string) =>
  request<{ id: string }>(`/testimonials/${id}`, { method: "DELETE" });
