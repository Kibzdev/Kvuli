export default function HeroSearch() {
  return (
    <form className="relative max-w-lg">
      <input
        type="search"
        placeholder="Search dashboards, CRMs, ecommerce..."
        className="w-full rounded-full text-secondary border px-6 py-3 text-sm outline-none border-secondary focus:border-secondary"
      />
      <button
        type="submit"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-secondary px-4 py-2 text-xs font-medium text-primary"
      >
        Search
      </button>
    </form>
  );
}
