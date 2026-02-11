import WorkGrid from './WorkGrid';


export default function WorkShowcase() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-6">
        <header className="mb-12 max-w-xl">
          <h2 className="text-3xl font-semibold text-primary">
            Selected Work
          </h2>
          <p className="mt-2 text-gray-600">
            A snapshot of platforms, dashboards, and digital products
            we’ve designed and built.
          </p>
        </header>

        <WorkGrid />
      </div>
    </section>
  );
}
