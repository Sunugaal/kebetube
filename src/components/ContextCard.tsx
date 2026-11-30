export default function ContextCard({ points, hashtags = [] }: { points: string[]; hashtags?: string[] }) {
  if (points.length === 0) return null;
  return (
    <section className="mb-6 rounded-xl border border-amber-100 bg-amber-50 p-4">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-amber-900">
        <svg className="h-5 w-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Le contexte
      </h2>
      <ul className="space-y-2">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-sm text-amber-950/80">
            <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-400" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      {hashtags.length > 0 && <p className="mt-3 text-sm font-medium text-amber-900">{hashtags.join(' ')}</p>}
    </section>
  );
}
