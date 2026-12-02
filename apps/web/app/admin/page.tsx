import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin — landing screen after login, at-a-glance snapshot.
// See INFORMATION ARCHITECTURE.md §2 (/dashboard).
const AdminDashboardPage = () => (
  <AdminPagePlaceholder
    title="Dashboard"
    purpose="At-a-glance snapshot: lead tiers, category engagement, draft content awaiting review."
    states={["loading skeleton", "empty (no leads yet)", "error toast on fetch failure"]}
  />
);

export default AdminDashboardPage;
