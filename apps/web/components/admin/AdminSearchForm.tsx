import Link from "next/link";
import { Button } from "@/components/ui/button";

// Shared search bar for admin list pages — server-rendered (a plain GET
// form), no client JS needed. First built for /admin/work, extracted here
// once other list pages (Services, Feature Matrix, Categories, Clients,
// Verticals, Tech Stack) needed the identical bar rather than copy-pasting
// it six times.
const AdminSearchForm = ({
  action,
  q,
  placeholder,
}: {
  action: string;
  q: string;
  placeholder: string;
}) => (
  <form action={action} method="GET" className="mt-5 flex max-w-md gap-2">
    <input
      type="text"
      name="q"
      defaultValue={q}
      placeholder={placeholder}
      className="w-full rounded-lg border border-light-400 px-3 py-2 text-sm outline-none focus:border-primary"
    />
    <Button type="submit" variant="outline" className="shrink-0">
      Search
    </Button>
    {q && (
      <Link href={action} className="flex shrink-0 items-center text-sm text-light-500 hover:underline">
        Clear
      </Link>
    )}
  </form>
);

export default AdminSearchForm;
