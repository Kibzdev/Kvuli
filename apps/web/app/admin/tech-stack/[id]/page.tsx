import { notFound } from "next/navigation";
import config from "@/lib/config";
import type { TechStackItem } from "@/lib/api/tech-stack-items";
import StackItemForm from "../../forms/StackItemForm";

// /admin/tech-stack/[id] — edit one tech_stack_items row. Server
// Component: fetches straight from the NestJS API, `cache: "no-store"`
// since this is mutable admin data — same pattern as /admin/verticals/[id].
async function fetchStackItem(id: string): Promise<TechStackItem | null> {
  const res = await fetch(`${config.env.nestApiUrl}/api/admin/tech-stack-items/${id}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Could not load tech stack item (${res.status})`);
  return (await res.json()) as TechStackItem;
}

const EditStackItemPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const item = await fetchStackItem(id);
  if (!item) notFound();

  return <StackItemForm item={item} />;
};

export default EditStackItemPage;
