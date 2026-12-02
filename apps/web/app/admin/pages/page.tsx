import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/pages — edit fixed-structure page content blocks for Home,
// Services, About only (Work/Blog/Careers are their own modules, not here).
// See INFORMATION ARCHITECTURE.md §2 (/pages).
const PagesPage = () => (
  <AdminPagePlaceholder
    title="Pages"
    purpose="Edit fixed-structure page content blocks for Home, Services, and About."
    states={["loading", "unpublished-changes badge", "preview vs. published diff indicator"]}
  />
);

export default PagesPage;
