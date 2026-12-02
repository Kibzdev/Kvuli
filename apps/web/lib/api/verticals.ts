import { request } from "./client";

// Client for the NestJS verticals API (apps/api/src/verticals) — the 8
// industry cards shown on the public site as a trust signal. See
// "VERTICALS AND STACKS.md" §2 (Verticals tab). No status/draft field
// (doc §1) — a saved vertical is always live.

export interface CreateVerticalPayload {
  name: string;
  icon?: string; // emoji or an ImageKit URL
  examples?: string; // free text, e.g. "hotels, villas, tour operators"
}

export type UpdateVerticalPayload = Partial<CreateVerticalPayload>;

export interface Vertical extends CreateVerticalPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export const listVerticals = () => request<Vertical[]>("/verticals");
export const getVertical = (id: string) => request<Vertical>(`/verticals/${id}`);

export const createVertical = (payload: CreateVerticalPayload) =>
  request<Vertical>("/verticals", { method: "POST", body: JSON.stringify(payload) });

export const updateVertical = (id: string, payload: UpdateVerticalPayload) =>
  request<Vertical>(`/verticals/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteVertical = (id: string) =>
  request<{ id: string }>(`/verticals/${id}`, { method: "DELETE" });
