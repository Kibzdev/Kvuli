"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteCategory } from "@/lib/api/categories";

// Deleting a category is a "break-glass" action per doc §1 (there are
// always exactly 4 in normal operation) — the confirm copy says so, but
// the control still exists since the doc explicitly asks for it.
const CategoryRowActions = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${name}"? This can't be undone — it's one of the 4 build-pattern archetypes.`)) return;

    setDeleting(true);
    try {
      await deleteCategory(id);
      toast.success("Category deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the category.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/categories/${id}`} className="text-primary hover:underline">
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

export default CategoryRowActions;
