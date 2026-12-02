import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/blog — list blog_posts. See INFORMATION ARCHITECTURE.md §2 (/blog).
const BlogPage = () => (
  <AdminPagePlaceholder
    title="Blog"
    purpose="List blog_posts."
    states={["loading", "empty", "error"]}
  />
);

export default BlogPage;
