

import WorkCardMeta from './WorkCardMeta';
import WorkCardMedia from './WorkCardMedia';
import { WorkItem } from '../../types';


type Props = {
  item: WorkItem;
};

export default function WorkCard({ item }: Props) {
  return (
    <article className="group cursor-pointer">
      <WorkCardMedia
        coverImage={item.coverImage}
        gallery={item.gallery}
      />
      <WorkCardMeta title={item.title} />
    </article>
  );
}
