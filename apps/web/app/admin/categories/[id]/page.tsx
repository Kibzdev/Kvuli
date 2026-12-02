import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { ProjectCategory } from "@/lib/api/categories";
import CategoryForm from "../../forms/CategoryForm";

// /admin/categories/[id] — edit one category. See
// "CATEGORIES INFORMATION ARCHITECTURE.md" §2. Server Component: fetches
// straight from the NestJS API, `cache: "no-store"`.
async function fetchCategory(id: string): Promise<ProjectCategory | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/categories/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load category (${res.status})`);
  return (await res.json()) as ProjectCategory;
}

const EditCategoryPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const category = await fetchCategory(id);
  if (!category) notFound();

  return <CategoryForm category={category} />;
};

export default EditCategoryPage;
