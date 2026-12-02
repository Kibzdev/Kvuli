import { request } from "./client";

// Client for the NestJS features API (apps/api/src/features) — the feature
// library + the category comparison-grid cells. See
// "FEATURES INFORMATION ARCHITECTURE.md" §1/§2/§6.

export type CategoryFeatureValue = "core" | "optional" | "na";

export interface MatrixCell {
  id: string;
  featureId: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  value: CategoryFeatureValue;
}

export interface CreateFeaturePayload {
  name: string;
  slug: string;
  // Free text, grouped client-side — doc §2: "groups aren't a separate
  // table, just a free-text field".
  group?: string;
  description?: string;
  // Nullable at the schema level, but required before this feature is
  // attached to any *published* case study (doc §1) — enforced server-side
  // in CaseStudiesService, not here.
  seoTitle?: string;
  sortOrder?: number;
}

export type UpdateFeaturePayload = Partial<CreateFeaturePayload>;

export interface Feature extends CreateFeaturePayload {
  id: string;
  createdAt: string;
  updatedAt: string;
  // Present on GET /admin/features and GET /api/feature-matrix — doc §2:
  // "library + matrix values joined". Absent isn't meaningful here; every
  // read path that returns a Feature includes it.
  cells: MatrixCell[];
}

export const listFeatures = () => request<Feature[]>("/features");
export const getFeature = (id: string) => request<Feature>(`/features/${id}`);

export const createFeature = (payload: CreateFeaturePayload) =>
  request<Feature>("/features", { method: "POST", body: JSON.stringify(payload) });

export const updateFeature = (id: string, payload: UpdateFeaturePayload) =>
  request<Feature>(`/features/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const deleteFeature = (id: string) =>
  request<{ id: string }>(`/features/${id}`, { method: "DELETE" });

// ─── Matrix cells (<MatrixCellSelect>, doc §2) ─────────────────────────────
// Creating a feature auto-provisions one cell per existing category
// (defaulted 'na') — these are for editing an existing cell from the grid.

export const createMatrixCell = (categoryId: string, featureId: string, value?: CategoryFeatureValue) =>
  request<MatrixCell>("/matrix", { method: "POST", body: JSON.stringify({ categoryId, featureId, value }) });

export const updateMatrixCell = (id: string, value: CategoryFeatureValue) =>
  request<MatrixCell>(`/matrix/${id}`, { method: "PATCH", body: JSON.stringify({ value }) });

export const removeMatrixCell = (id: string) =>
  request<{ id: string }>(`/matrix/${id}`, { method: "DELETE" });
