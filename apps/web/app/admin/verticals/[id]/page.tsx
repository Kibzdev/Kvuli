import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { Vertical } from "@/lib/api/verticals";
import VerticalForm from "../../forms/VerticalForm";

// /admin/verticals/[id] — edit one verticals row. Server Component: fetches
// straight from the NestJS API per INFORMATION ARCHITECTURE.md §0
// ("Server Components call the NestJS API directly ... for initial
// render"). `cache: "no-store"` since this is mutable admin data, not a
// cacheable public read.
async function fetchVertical(id: string): Promise<Vertical | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/verticals/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load vertical (${res.status})`);
  return (await res.json()) as Vertical;
}

const EditVerticalPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const vertical = await fetchVertical(id);
  if (!vertical) notFound();

  return <VerticalForm vertical={vertical} />;
};

export default EditVerticalPage;
