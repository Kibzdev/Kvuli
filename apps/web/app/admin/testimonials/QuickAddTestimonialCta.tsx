"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listClients, type Client } from "@/lib/api/clients";

// The "+ New Testimonial" CTA for /admin/testimonials — same button
// treatment as Services' "+ Add Service" (doc'd request: "quick add ...
// design layout as the new service design"), but a testimonial can't
// jump straight to a fixed /new route the way Services can: doc §0/§4
// requires a client to already be picked ("creation always starts from
// which client is this about"). This pairs the same-styled button with a
// compact client picker, then routes into the real per-client create form
// (TestimonialForm.tsx) — the picker exists here only for "quick add"
// convenience; it doesn't create anything itself.
const QuickAddTestimonialCta = () => {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    listClients()
      .then((rows) => {
        if (!cancelled) setClients(rows);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        toast.error(error instanceof Error ? error.message : "Could not load clients.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAdd = () => {
    if (!clientId) {
      toast.error("Pick a client first — every testimonial belongs to one (doc §0).");
      return;
    }
    router.push(`/admin/clients/${clientId}/testimonials/new`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={clientId}
        onChange={(e) => setClientId(e.target.value)}
        disabled={loading}
        className="rounded-lg border border-light-400 px-3 py-2 text-sm outline-none focus:border-primary"
      >
        <option value="">{loading ? "Loading clients…" : "Choose a client…"}</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>{c.displayName}</option>
        ))}
      </select>
      <Button className="bg-primary-admin text-primary" onClick={handleAdd} disabled={loading}>
        + New Testimonial
      </Button>
    </div>
  );
};

export default QuickAddTestimonialCta;
