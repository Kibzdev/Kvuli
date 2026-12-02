import Link from "next/link";

// Shared pagination footer for admin list pages — see AdminSearchForm.tsx's
// header comment for why this was extracted (first built for /admin/work).
const buildHref = (basePath: string, q: string, page: number) => {
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (page > 1) search.set("page", String(page));
  const qs = search.toString();
  return qs ? `${basePath}?${qs}` : basePath;
};

const AdminPagination = ({
  basePath,
  q,
  page,
  totalPages,
  start,
  end,
  total,
  itemLabel = "items",
}: {
  basePath: string;
  q: string;
  page: number;
  totalPages: number;
  start: number;
  end: number;
  total: number;
  itemLabel?: string;
}) => (
  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-light-500">
    <span>
      Showing {start}–{end} of {total} {itemLabel}
      {q ? ` matching "${q}"` : ""}
    </span>
    <div className="flex items-center gap-2">
      {page > 1 ? (
        <Link href={buildHref(basePath, q, page - 1)} className="rounded-md border border-light-400 px-3 py-1 hover:bg-light-300">
          ← Prev
        </Link>
      ) : (
        <span className="rounded-md border border-light-400 px-3 py-1 opacity-40">← Prev</span>
      )}
      <span className="px-1">Page {page} of {totalPages}</span>
      {page < totalPages ? (
        <Link href={buildHref(basePath, q, page + 1)} className="rounded-md border border-light-400 px-3 py-1 hover:bg-light-300">
          Next →
        </Link>
      ) : (
        <span className="rounded-md border border-light-400 px-3 py-1 opacity-40">Next →</span>
      )}
    </div>
  </div>
);

export default AdminPagination;
