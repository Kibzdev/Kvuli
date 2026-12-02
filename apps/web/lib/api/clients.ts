import { request } from "./client";

// Client for the NestJS clients API (apps/api/src/clients) — the client
// directory. See "CLIENT INFORMATION ARCHITECTURE.md" §0/§1/§2.
// Testimonials (Tab 2 of /clients/[id]) aren't built yet — this only
// covers Tab 1.

export type ClientType = "company" | "individual";

export interface CreateClientPayload {
  // Doc §0 "A client isn't always a company" — decides which fields apply
  // and how the form labels displayName/avatarUrl. Defaults to "company"
  // server-side when omitted.
  clientType?: ClientType;
  displayName: string; // company name, or a person's full name
  slug: string;
  avatarUrl?: string; // company logo, or a personal photo
  websiteUrl?: string;
  description?: string;
  // Read-only dropdown sourced from the Verticals & Stack module (doc §1).
  verticalId?: string;
  // Point of contact ≠ testimonial author (doc §0) — only applicable when
  // clientType = "company"; the form hides this section entirely otherwise.
  contactName?: string;
  contactTitle?: string;
  contactPhotoUrl?: string;
  // Doc §4/§5: the anonymization gate — defaults to false (opt-in to
  // public display), not true.
  isPublic?: boolean;
  sortOrder?: number;
}

export type UpdateClientPayload = Partial<CreateClientPayload>;

export interface Client extends CreateClientPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const listClients = () => request<Client[]>("/clients");
export const getClient = (id: string) => request<Client>(`/clients/${id}`);

export const createClient = (payload: CreateClientPayload) =>
  request<Client>("/clients", { method: "POST", body: JSON.stringify(payload) });

export const updateClient = (id: string, payload: UpdateClientPayload) =>
  request<Client>(`/clients/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteClient = (id: string) =>
  request<{ id: string }>(`/clients/${id}`, { method: "DELETE" });
