import { request } from "./client";

// Client for the NestJS categories API (apps/api/src/categories) —
// project_categories, the 4 build-pattern archetypes. See
// "CATEGORIES INFORMATION ARCHITECTURE.md" §1/§2. Distinct from
// service_tags/tech_stack_items (see lib/api/lookups.ts) and from `services`
// (lib/api/services.ts) — see doc §0's taxonomy table.

export type CategoryStatus = "draft" | "published";
export type CategoryComponentGroup = "core" | "deliverable" | "stack";

export interface CategoryTag {
  id: string;
  categoryId: string;
  label: string;
  color: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryComponent {
  id: string;
  categoryId: string;
  group: CategoryComponentGroup;
  label: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryTagInput {
  label: string;
  color?: string;
  sortOrder?: number;
}

export interface CreateCategoryComponentInput {
  group: CategoryComponentGroup;
  label: string;
  sortOrder?: number;
}

export interface CreateCategoryPayload {
  name: string;
  slug: string;
  icon?: string; // emoji or an ImageKit URL
  coverImageUrl?: string;
  briefSource?: string;
  description?: string;
  // Doc §1 names these fields but never enumerates their value sets — free
  // text until the real taxonomy is confirmed (see project_categories.ts).
  complexity?: string;
  deliverableTier?: string;
  billingModel?: string;
  isCrossCutting?: boolean;
  sortOrder?: number;
  status?: CategoryStatus;
  tags?: CreateCategoryTagInput[];
  components?: CreateCategoryComponentInput[];
}

export type UpdateCategoryPayload = Partial<
  Omit<CreateCategoryPayload, "tags" | "components">
>;

export interface ProjectCategory
  extends Omit<CreateCategoryPayload, "tags" | "components"> {
  id: string;
  createdAt: string;
  updatedAt: string;
  tags?: CategoryTag[];
  components?: CategoryComponent[];
}

export const listCategories = () => request<ProjectCategory[]>("/categories");
export const getCategory = (id: string) => request<ProjectCategory>(`/categories/${id}`);

export const createCategory = (payload: CreateCategoryPayload) =>
  request<ProjectCategory>("/categories", { method: "POST", body: JSON.stringify(payload) });

export const updateCategory = (id: string, payload: UpdateCategoryPayload) =>
  request<ProjectCategory>(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteCategory = (id: string) =>
  request<{ id: string }>(`/categories/${id}`, { method: "DELETE" });

// ─── Tags (<TagEditor>, doc §2 — edit-page only) ───────────────────────────

export const addCategoryTag = (categoryId: string, payload: CreateCategoryTagInput) =>
  request<CategoryTag>(`/categories/${categoryId}/tags`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCategoryTag = (
  categoryId: string,
  tagId: string,
  payload: Partial<CreateCategoryTagInput>,
) =>
  request<CategoryTag>(`/categories/${categoryId}/tags/${tagId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const removeCategoryTag = (categoryId: string, tagId: string) =>
  request<{ id: string }>(`/categories/${categoryId}/tags/${tagId}`, { method: "DELETE" });

// ─── Components (<ComponentGroupEditor>, doc §2 — edit-page only) ─────────

export const addCategoryComponent = (
  categoryId: string,
  payload: CreateCategoryComponentInput,
) =>
  request<CategoryComponent>(`/categories/${categoryId}/components`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCategoryComponent = (
  categoryId: string,
  componentId: string,
  payload: Partial<CreateCategoryComponentInput>,
) =>
  request<CategoryComponent>(`/categories/${categoryId}/components/${componentId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const removeCategoryComponent = (categoryId: string, componentId: string) =>
  request<{ id: string }>(`/categories/${categoryId}/components/${componentId}`, {
    method: "DELETE",
  });
