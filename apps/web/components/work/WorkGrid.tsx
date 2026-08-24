import { WorkItem } from '../../types';
import WorkCard from './WorkCard';


const WORK_ITEMS: WorkItem[] = [
  {
    id: "1",
    title: "Ecommerce Platform",
    coverImage: "/work/ecommerce/cover.jpg",
    gallery: [
      "/work/ecommerce/1.jpg",
      "/work/ecommerce/2.jpg",
      "/work/ecommerce/3.jpg",
    ],
  },
  {
    id: "2",
    title: "CRM Dashboard",
    coverImage: "/work/crm/cover.jpg",
    gallery: [
      "/work/crm/1.jpg",
      "/work/crm/2.jpg",
    ],
  },
  // more items
];

export default function WorkGrid() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {WORK_ITEMS.map((item) => (
        <WorkCard key={item.id} item={item} />
      ))}
    </div>
  );
}
