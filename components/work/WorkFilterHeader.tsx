import WorkFilters from './WorkFilters';
import WorkSearchBar from './WorkSearchbar';



export default function WorkFilterHeader() {
  return (
    <section className="border-b bg-white">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex flex-col gap-6">
          <WorkSearchBar />
          <WorkFilters />
        </div>
      </div>
    </section>
  );
}
