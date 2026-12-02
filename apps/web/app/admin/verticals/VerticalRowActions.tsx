"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteVertical } from "@/lib/api/verticals";

// Row-level Edit/Delete for the /admin/verticals list — the list page
// itself is a Server Component, so deleting here just calls the API and
// asks Next to re-fetch it via router.refresh() rather than managing any
// client-side list state.
const VerticalRowActions = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteVertical(id);
      toast.success("Vertical deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the vertical.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/verticals/${id}`} className="text-primary hover:underline">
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

export default VerticalRowActions;
