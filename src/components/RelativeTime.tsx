'use client';

import { useSyncExternalStore } from 'react';
import { relativeTime } from '@/lib/format';

const absolute = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const noop = () => () => {};

/**
 * Pages are prerendered at build time, so "il y a 3 heures" computed on the server would freeze.
 * The server renders the date ("30 novembre"); the browser swaps in the relative time, in the
 * reader's own clock (useful for the diaspora across time zones).
 */
export default function RelativeTime({ iso, prefix = '' }: { iso: string; prefix?: string }) {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const text = isClient ? relativeTime(iso) : `le ${absolute.format(new Date(iso))}`;
  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString('fr')}>
      {prefix}
      {text}
    </time>
  );
}
