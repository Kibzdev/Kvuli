import { request } from "./client";

// Client for the NestJS tech-stack-items API (apps/api/src/tech-stack-items)
// — the technology registry, single source of truth reused by the Work and
// Services modules' <TechStackPicker>. See "VERTICALS AND STACKS.md" §2/§5.

export const TECH_STACK_LAYERS = [
  "frontend",
  "backend",
  "data",
  "realtime_payments",
  "maps_storage",
  "deploy",
  "ai",
] as const;
export type TechStackLayer = (typeof TECH_STACK_LAYERS)[number];

export interface CreateTechStackItemPayload {
  name: string;
  slug: string;
  layer: TechStackLayer;
  isAddon?: boolean;
  seoTitle?: string;
  sortOrder?: number;
}

export type UpdateTechStackItemPayload = Partial<CreateTechStackItemPayload>;

export interface TechStackItem extends CreateTechStackItemPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const listTechStackItems = () => request<TechStackItem[]>("/tech-stack-items");
export const getTechStackItem = (id: string) => request<TechStackItem>(`/tech-stack-items/${id}`);

export const createTechStackItem = (payload: CreateTechStackItemPayload) =>
  request<TechStackItem>("/tech-stack-items", { method: "POST", body: JSON.stringify(payload) });

export const updateTechStackItem = (id: string, payload: UpdateTechStackItemPayload) =>
  request<TechStackItem>(`/tech-stack-items/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteTechStackItem = (id: string) =>
  request<{ id: string }>(`/tech-stack-items/${id}`, { method: "DELETE" });
