const TAGS = ["Dashboard", "CRM", "Ecommerce", "Analytics", "Automation"];

export default function HeroTags() {
  return (
    <ul className="flex flex-wrap gap-3">
      {TAGS.map((tag) => (
        <li
          key={tag}
          className="rounded-full border border-secondary px-4 py-1 text-xs font-medium text-gray-700"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
