import type { AdminMinRole } from "@/constants";

type Role = "USER" | "ADMIN" | "SUPER_ADMIN" | undefined;

/**
 * UI-side convenience check only — never the source of truth. The API must
 * enforce RBAC itself (see INFORMATION ARCHITECTURE.md §0: "RBAC is enforced
 * twice ... Never rely on the UI check alone").
 *
 * Today users.role is only USER | ADMIN | SUPER_ADMIN — there's no Editor or
 * Sales tier yet, so "editor+"/"sales+"/"all" all just mean "signed in" for
 * now. Once those roles exist, tighten this to match the doc's matrix.
 */
export function meetsMinRole(role: Role, minRole: AdminMinRole): boolean {
  if (minRole === "admin") return role === "ADMIN" || role === "SUPER_ADMIN";
  return true;
}

export function isAdminRole(role: Role): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}
