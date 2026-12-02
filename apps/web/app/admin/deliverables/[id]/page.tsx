import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/deliverables/[id] — edit one deliverable: code, name, description,
// accent, optional icon image. See INFORMATION ARCHITECTURE.md §2.
const DeliverableDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  return (
    <AdminPagePlaceholder
      title={`Deliverable — ${id}`}
      purpose="Edit one deliverable — code, name, description, accent, optional icon image."
      states={["loading", "save success/error"]}
    />
  );
};

export default DeliverableDetailPage;
