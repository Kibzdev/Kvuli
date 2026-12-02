type Props = {
  title: string;
  summary?: string;
  categoryName?: string;
};

export default function WorkCardMeta({ title, summary, categoryName }: Props) {
  return (
    <div className="mt-3">
      {categoryName && (
        <span className="mb-1.5 inline-block rounded-sm bg-primary-admin/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-primary">
          {categoryName}
        </span>
      )}
      <h3 className="text-sm font-medium">
        {title}
      </h3>
      {summary && (
        <p className="mt-1 line-clamp-2 text-xs text-light-500">{summary}</p>
      )}
    </div>
  );
}
