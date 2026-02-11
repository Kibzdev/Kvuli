const SYSTEMS = [
  "Dashboards",
  "CRM",
  "Ecommerce",
  "Analytics",
  "Admin Panels",
];

export default function WorkSystemsLinks() {
  return (
    <div>
      <h4 className="mb-4 text-sm font-semibold">
        Systems
      </h4>
      <ul className="space-y-3 text-sm text-gray-600">
        {SYSTEMS.map((system) => (
          <li
            key={system}
            className="cursor-pointer hover:text-black"
          >
            {system}
          </li>
        ))}
      </ul>
    </div>
  );
}
