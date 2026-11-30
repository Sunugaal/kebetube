import { PLATFORM_LABELS } from '@/lib/format';
import type { Platform } from '@/types';

export default function PlatformBadge({ platform, className = '' }: { platform: Platform; className?: string }) {
  const colors = platform === 'tiktok' ? 'bg-black text-white' : 'bg-red-600 text-white';
  return (
    <span className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${colors} ${className}`}>
      {PLATFORM_LABELS[platform]}
    </span>
  );
}
