import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/settings — account settings + managed-service status (Neon,
// Upstash, ImageKit) for admin visibility only, no credential editing here.
// Admin-only route (see INFORMATION ARCHITECTURE.md §3 RBAC matrix).
const SettingsPage = () => (
  <AdminPagePlaceholder
    title="Settings"
    purpose="Account settings and managed-service status (Neon, Upstash, ImageKit) for admin visibility only — no credential editing here."
    states={["loading", "degraded/down indicator per service"]}
  />
);

export default SettingsPage;
