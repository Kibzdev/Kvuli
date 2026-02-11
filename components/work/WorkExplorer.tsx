import WorkResults from './WorkResults';
import WorkSidebar from './WorkSidebar';


export default function WorkExplorer() {
  return (
    <section className="bg-white py-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 lg:grid-cols-4">
        {/* Sidebar (1/4) */}
        <aside className="lg:col-span-1">
          <WorkSidebar />
        </aside>

        {/* Results (3/4) */}
        <div className="lg:col-span-3">
          <WorkResults />
        </div>
      </div>
    </section>
  );
}
