const FOOTER_LINKS = [
  {
    title: "Company",
    links: ["About", "Work", "Career", "Contact"],
  },
  {
    title: "Services",
    links: ["Web Development", "Dashboards", "CRM", "Ecommerce"],
  },
  {
    title: "Resources",
    links: ["Blog", "Guides", "Case Studies", "Docs"],
  },
];

export default function FooterLinks() {
  return (
    <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
      {FOOTER_LINKS.map((group) => (
        <div key={group.title}>
          <h4 className="mb-4 text-sm font-semibold">
            {group.title}
          </h4>
          <ul className="space-y-3 text-sm text-gray-600">
            {group.links.map((link) => (
              <li key={link} className="hover:text-black cursor-pointer">
                {link}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
