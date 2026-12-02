import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/leads — Kanban board, 7 columns (funnel stages), filterable.
// Editor role is view-only here (no drag/edit controls) once roles exist —
// see INFORMATION ARCHITECTURE.md §3 (RBAC matrix).
const LeadsPage = () => (
  <AdminPagePlaceholder
    title="Leads"
    purpose="Kanban board, 7 columns (funnel stages), filterable."
    states={[
      "loading",
      "empty column",
      "drag-in-flight optimistic update",
      "error rollback",
    ]}
  />
);

export default LeadsPage;
