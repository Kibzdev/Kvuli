"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteCaseStudy } from "@/lib/api/case-studies";

// Row-level Preview/Edit/Delete for the /admin/work list — the list page
// itself is a Server Component, so deleting here just calls the API and
// asks Next to re-fetch it via router.refresh() rather than managing any
// client-side list state (same pattern as VerticalRowActions).
const WorkRowActions = ({
  id,
  slug,
  projectName,
}: {
  id: string;
  slug: string;
  projectName: string;
}) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete "${projectName}"? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteCaseStudy(id);
      toast.success("Case study deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the case study.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      {/* The public detail page (kvuli.dev/work/:slug) — new tab so the
       * admin table/filters stay intact. Note: (root)/work/[id]/page.tsx is
       * currently a static mockup that doesn't yet fetch by slug, so this
       * previews the route, not this specific case study's live content. */}
      <Link href={`/work/${slug}`} target="_blank" rel="noopener noreferrer" className="text-dark-400 hover:underline">
        Preview
      </Link>
      <Link href={`/admin/work/${id}`} className="text-primary hover:underline">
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

export default WorkRowActions;
