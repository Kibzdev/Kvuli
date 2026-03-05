import Link from "next/link";
import { SERVICE_SPECS } from '../../../constants/services';
import ServicesHero from '../../../components/services/ServicesHero';


export default function ServicesPage() {
  return (
    <main className="py-16 px-6 md:px-12 lg:px-24">

      <ServicesHero/>
      <h1 className="text-3xl font-bold mb-12 text-center">
        Our Services
      </h1>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {SERVICE_SPECS.map((service) => (
          <Link
            key={service.id}
            href={`/services/${service.id}`}
            className="group block rounded-lg border border-gray-200 bg-white p-6 shadow hover:shadow-lg transition"
          >
            <h2 className="text-xl font-semibold mb-2 group-hover:text-primary-600">
              {service.title}
            </h2>
            <p className="text-gray-600">{service.positioning}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
