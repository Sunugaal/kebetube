import React from 'react';

interface ContextBadgeProps {
  label: string;
  className?: string;
}

export default function ContextBadge({ label, className = '' }: ContextBadgeProps) {
  return (
    <span
      className={`inline-block px-2 py-0.5 text-xs font-bold uppercase tracking-wider rounded-sm bg-red-100 text-red-600 ${className}`}
    >
      {label}
    </span>
  );
}
