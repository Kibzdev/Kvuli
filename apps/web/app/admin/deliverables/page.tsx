import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/deliverables — list/CRUD the 12 deliverables SKUs.
// See INFORMATION ARCHITECTURE.md §2 (/deliverables).
const DeliverablesPage = () => (
  <AdminPagePlaceholder
    title="Deliverables"
    purpose="List/CRUD the 12 deliverables SKUs."
    states={[
      "loading",
      "empty",
      "error",
      "duplicate-code validation error (KVULI-PB-### must be unique)",
    ]}
  />
);

export default DeliverablesPage;
