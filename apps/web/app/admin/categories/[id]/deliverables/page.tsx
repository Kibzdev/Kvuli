import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/categories/[id]/deliverables — attach/detach deliverables to this
// category via the join table. See INFORMATION ARCHITECTURE.md §2.
const CategoryDeliverablesPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  return (
    <AdminPagePlaceholder
      title={`Category ${id} — Deliverables`}
      purpose="Attach/detach deliverables to this category via the join table."
      states={["loading", "empty (no deliverables attached yet)", "error"]}
    />
  );
};

export default CategoryDeliverablesPage;
