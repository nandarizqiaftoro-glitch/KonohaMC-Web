interface Props {
  title: string;
}

export default function Placeholder({ title }: Props) {
  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-bold mb-2">{title}</h2>
      <p className="text-text-muted mb-6">
        This editor will be built in a later phase.
      </p>
      <div className="glass rounded-2xl p-8 text-center text-text-muted">
        Coming soon
      </div>
    </div>
  );
}