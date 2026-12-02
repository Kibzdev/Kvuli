import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/blog/[id] — edit one post: title, excerpt, body, cover image,
// author, publish. See INFORMATION ARCHITECTURE.md §2.
const BlogPostDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  return (
    <AdminPagePlaceholder
      title={`Blog Post — ${id}`}
      purpose="Edit one post — title, excerpt, body, cover image, author, publish."
      states={["loading", "autosave draft indicator", "publish confirmation"]}
    />
  );
};

export default BlogPostDetailPage;
