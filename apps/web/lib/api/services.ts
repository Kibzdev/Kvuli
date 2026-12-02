import { request } from "./client";

// Client for the NestJS services API (apps/api/src/services) — the
// Services Directory, distinct from the service_tags picker (see
// lib/api/lookups.ts). See " SERVICES INFORMATION ARCHITECTURE.MD" §2.

export type ServiceStatus = "draft" | "published";

export interface ServiceTechnology {
  id: string;
  name: string;
  slug: string;
}

export interface LinkedCaseStudy {
  id: string;
  projectName: string;
  slug: string;
  summary: string | null;
  coverImageUrl: string | null;
}

export interface CreateServicePayload {
  name: string;
  slug: string;
  description?: string;
  icon?: string; // emoji or an ImageKit URL
  seoTitle?: string;
  sortOrder?: number;
  status?: ServiceStatus;
  techStackItemIds?: string[];
}

export type UpdateServicePayload = Partial<Omit<CreateServicePayload, "techStackItemIds">>;

export interface Service extends Omit<CreateServicePayload, "techStackItemIds"> {
  id: string;
  createdAt: string;
  updatedAt: string;
  technologies?: ServiceTechnology[];
  caseStudies?: LinkedCaseStudy[];
}

export const listServices = () => request<Service[]>("/services");
export const getService = (id: string) => request<Service>(`/services/${id}`);

export const createService = (payload: CreateServicePayload) =>
  request<Service>("/services", { method: "POST", body: JSON.stringify(payload) });

export const updateService = (id: string, payload: UpdateServicePayload) =>
  request<Service>(`/services/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteService = (id: string) =>
  request<{ id: string }>(`/services/${id}`, { method: "DELETE" });

// ─── Service ↔ tech stack item attachment ──────────────────────────────────

export const attachServiceTechnology = (serviceId: string, techStackItemId: string) =>
  request<{ serviceId: string; techStackItemId: string }>("/service-technologies", {
    method: "POST",
    body: JSON.stringify({ serviceId, techStackItemId }),
  });

export const detachServiceTechnology = (serviceId: string, techStackItemId: string) =>
  request<{ serviceId: string; techStackItemId: string }>(
    `/service-technologies/${serviceId}/${techStackItemId}`,
    { method: "DELETE" },
  );
