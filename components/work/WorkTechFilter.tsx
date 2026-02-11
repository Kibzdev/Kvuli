const TECH_STACK = [
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "PostgreSQL",
];

export default function WorkTechFilter() {
  return (
    <div>
      <h4 className="mb-4 text-sm font-semibold">
        Technology
      </h4>

      <ul className="flex flex-wrap gap-2">
        {TECH_STACK.map((tech) => (
          <li
            key={tech}
            className="cursor-pointer rounded-full border px-3 py-1 text-xs text-gray-600 hover:border-black hover:text-black"
          >
            {tech}
          </li>
        ))}
      </ul>
    </div>
  );
}
