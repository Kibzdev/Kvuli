"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteTechStackItem } from "@/lib/api/tech-stack-items";

// Row-level Edit/Delete for the /admin/tech-stack list — same pattern as
// VerticalRowActions/WorkRowActions: the list page is a Server Component,
// so deleting here just calls the API and asks Next to re-fetch it via
// router.refresh().
const TechStackRowActions = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteTechStackItem(id);
      toast.success("Tech stack item deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the tech stack item.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/tech-stack/${id}`} className="text-primary hover:underline">
        Edit
      </Link>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="text-red-500 hover:underline disabled:opacity-50"
      >
        {deleting ? "Deleting…" : "Delete"}
      </button>
    </div>
  );
};

export default TechStackRowActions;
