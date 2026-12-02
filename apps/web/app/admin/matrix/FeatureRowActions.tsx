"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteFeature } from "@/lib/api/features";

const FeatureRowActions = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${name}"? This removes it from every category's matrix row.`)) return;

    setDeleting(true);
    try {
      await deleteFeature(id);
      toast.success("Feature deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the feature.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/matrix/${id}`} className="text-primary hover:underline">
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

export default FeatureRowActions;
