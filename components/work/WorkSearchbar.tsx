export default function WorkSearchBar() {
  return (
    <div className="relative max-w-xl">
      <input
        type="search"
        placeholder="Search work by name, industry, or feature..."
        className="w-full rounded-lg border px-4 py-3 text-sm outline-none focus:border-black"
      />
    </div>
  );
}
