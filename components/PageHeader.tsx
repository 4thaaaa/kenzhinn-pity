export default function PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-6">
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-xl text-white shadow-md shadow-amber-500/30"
        >
          ★
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      </div>
      {subtitle && <p className="mt-2 text-slate">{subtitle}</p>}
    </header>
  );
}