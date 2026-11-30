interface ContextBadgeProps {
  label: string;
  tone?: 'red' | 'gray';
  className?: string;
}

export default function ContextBadge({ label, tone = 'red', className = '' }: ContextBadgeProps) {
  const colors = tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700';
  return (
    <span className={`inline-block rounded-sm px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${colors} ${className}`}>
      {label}
    </span>
  );
}
