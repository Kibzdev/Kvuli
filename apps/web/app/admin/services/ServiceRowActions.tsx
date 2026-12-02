"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteService } from "@/lib/api/services";

// No Preview link here (unlike WorkRowActions) — (root)/services/[id]/page.tsx
// is still a static mockup keyed off a hardcoded SERVICE_SPECS constant,
// not real `services` table data, so a link to /services/:slug wouldn't
// actually show this service.
const ServiceRowActions = ({ id, name }: { id: string; name: string }) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteService(id);
      toast.success("Service deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the service.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/services/${id}`} className="text-primary hover:underline">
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

export default ServiceRowActions;
