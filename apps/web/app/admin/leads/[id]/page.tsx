import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/leads/[id] — lead detail: tier override, owner reassignment,
// notes, stage history. See INFORMATION ARCHITECTURE.md §2.
const LeadDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  return (
    <AdminPagePlaceholder
      title={`Lead — ${id}`}
      purpose="Lead detail — tier override, owner reassignment, notes, stage history."
      states={["loading", "save success/error"]}
    />
  );
};

export default LeadDetailPage;
