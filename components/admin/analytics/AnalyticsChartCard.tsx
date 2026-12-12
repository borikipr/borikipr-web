export function AnalyticsChartCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="surface-card min-w-0 p-5">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#765d17]">
          {eyebrow}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-[#000000]">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#4d4d4d]">
          {description}
        </p>
      </div>
      <div className="min-w-0 [&_.recharts-wrapper]:max-w-full [&_.recharts-surface]:max-w-full">{children}</div>
    </section>
  );
}

