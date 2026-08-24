import { WorkItem } from '../../types';
import WorkCard from "./WorkCard";


const WORK_ITEMS: WorkItem[] = [
  {
    id: "1",
    title: "Finance Dashboard",
    coverImage: "/work/dashboard/cover.jpg",
    gallery: [],
  },
  {
    id: "2",
    title: "CRM Platform",
    coverImage: "/work/crm/cover.jpg",
    gallery: [],
  },
  // more
];

export default function WorkResults() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {WORK_ITEMS.map((item) => (
        <WorkCard key={item.id} item={item} />
      ))}
    </div>
  );
}
