import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/careers — list job_openings. See INFORMATION ARCHITECTURE.md §2.
const CareersPage = () => (
  <AdminPagePlaceholder
    title="Careers"
    purpose="List job_openings."
    states={["loading", "empty", "error"]}
  />
);

export default CareersPage;
