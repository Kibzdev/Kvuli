import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Feature } from "@/lib/api/features";
import FeatureForm from "../../forms/FeatureForm";

// /admin/matrix/[id] — edit one feature, including its per-category matrix
// cells. See "FEATURES INFORMATION ARCHITECTURE.md" §2. Server Component:
// fetches straight from the NestJS API, `cache: "no-store"`.
async function fetchFeature(id: string): Promise<Feature | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/features/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load feature (${res.status})`);
  return (await res.json()) as Feature;
}

const EditFeaturePage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const feature = await fetchFeature(id);
  if (!feature) notFound();

  return <FeatureForm feature={feature} />;
};

export default EditFeaturePage;
