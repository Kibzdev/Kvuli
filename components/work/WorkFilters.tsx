const FILTERS = {
  category: ["Dashboard", "CRM", "Ecommerce", "Platform"],
  industry: ["Finance", "Healthcare", "Education", "Retail"],
  technology: ["Next.js", "React", "Node.js", "PostgreSQL"],
};

export default function WorkFilters() {
  return (
    <div className="flex flex-wrap gap-4">
      {/* Category */}
      <select className="rounded-md border px-3 py-2 text-sm">
        <option value="">Category</option>
        {FILTERS.category.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      {/* Industry */}
      <select className="rounded-md border px-3 py-2 text-sm">
        <option value="">Industry</option>
        {FILTERS.industry.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      {/* Technology */}
      <select className="rounded-md border px-3 py-2 text-sm">
        <option value="">Technology</option>
        {FILTERS.technology.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      {/* Clear */}
      <button
        type="button"
        className="text-sm font-medium text-gray-600 hover:text-black"
      >
        Clear filters
      </button>
    </div>
  );
}
