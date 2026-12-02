type Props = {
  title: string;
  purpose: string;
  /** States called for in INFORMATION ARCHITECTURE.md §2 for this route. */
  states?: string[];
};

/**
 * Stand-in for routes scaffolded straight from the IA doc whose API/entity
 * don't exist yet (see INFORMATION ARCHITECTURE.md §2). Replace with the
 * real page once the backing NestJS endpoint + Drizzle schema land —
 * deliberately doesn't fake data or a fetch so it can't be mistaken for a
 * working page.
 */
const AdminPagePlaceholder = ({ title, purpose, states = [] }: Props) => (
  <section className="w-full rounded-2xl bg-white p-7">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="mt-2 max-w-2xl text-sm text-slate-500">{purpose}</p>
    <div className="mt-6 rounded-lg border border-dashed border-light-400 p-5 text-sm text-light-500">
      <p className="font-medium text-slate-600">Not yet wired to data.</p>
      <p className="mt-1">
        Awaiting the API/schema described in INFORMATION ARCHITECTURE.md.
        {states.length > 0 && <> States to build: {states.join(", ")}.</>}
      </p>
    </div>
  </section>
);

export default AdminPagePlaceholder;
