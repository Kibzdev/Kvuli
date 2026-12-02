import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/users — invite teammates, assign roles, view audit log.
// Admin-only route (see INFORMATION ARCHITECTURE.md §3 RBAC matrix).
const UsersPage = () => (
  <AdminPagePlaceholder
    title="Users & Roles"
    purpose="Invite teammates, assign roles, view audit log."
    states={["loading", "invite-pending badge", "error (duplicate email)", "empty audit log"]}
  />
);

export default UsersPage;
