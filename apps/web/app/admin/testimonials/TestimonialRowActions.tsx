"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteTestimonial } from "@/lib/api/testimonials";

// Edit routes into the same per-client edit screen TestimonialForm.tsx
// renders (/admin/clients/[id]/testimonials/[testimonialId]) — there's no
// separate cross-client edit page, this list only links out to it.
const TestimonialRowActions = ({
  id,
  clientId,
  authorName,
}: {
  id: string;
  clientId: string;
  authorName: string;
}) => {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (!window.confirm(`Delete this testimonial from ${authorName}? This can't be undone.`)) return;

    setDeleting(true);
    try {
      await deleteTestimonial(id);
      toast.success("Testimonial deleted.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the testimonial.");
      setDeleting(false);
    }
  };

  return (
    <div className="flex justify-end gap-3 text-xs font-medium">
      <Link href={`/admin/clients/${clientId}/testimonials/${id}`} className="text-primary hover:underline">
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

export default TestimonialRowActions;
