import AdminPagePlaceholder from "@/components/admin/AdminPagePlaceholder";

// /admin/careers/[id] — edit one job opening: title, location, employment
// type, description, apply target. See INFORMATION ARCHITECTURE.md §2.
const JobOpeningDetailPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  return (
    <AdminPagePlaceholder
      title={`Job Opening — ${id}`}
      purpose="Edit one job opening — title, location, employment type, description, apply target."
      states={["loading", "save success/error"]}
    />
  );
};

export default JobOpeningDetailPage;
