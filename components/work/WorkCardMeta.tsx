type Props = {
  title: string;
};

export default function WorkCardMeta({ title }: Props) {
  return (
    <div className="mt-3">
      <h3 className="text-sm font-medium">
        {title}
      </h3>
    </div>
  );
}
