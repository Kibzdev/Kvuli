import WorkSystemsLinks from './WorkSystemsLinks';
import WorkTechFilter from './WorkTechFilter';

export default function WorkSidebar() {
  return (
    <div className="sticky top-24 space-y-10">
      <WorkSystemsLinks />
      <WorkTechFilter />
    </div>
  );
}
