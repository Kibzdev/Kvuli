import Link from "next/link";

import WorkCardMeta from './WorkCardMeta';
import WorkCardMedia from './WorkCardMedia';
import { WorkItem } from '../../types';


type Props = {
  item: WorkItem;
};

export default function WorkCard({ item }: Props) {
  const content = (
    <article className="group cursor-pointer">
      <WorkCardMedia
        coverImage={item.coverImage}
        gallery={item.gallery}
      />
      <WorkCardMeta title={item.title} summary={item.summary} categoryName={item.categoryName} />
    </article>
  );

  // A landing-page teaser (no slug) isn't a real, published case study yet
  // — render it inert rather than linking to a page that 404s.
  if (!item.slug) return content;

  return <Link href={`/work/${item.slug}`}>{content}</Link>;
}
