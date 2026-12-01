/** Validation of the subjects sent by the collection. Pure, so it is tested without a database. */
import type { TopicStatus } from '@/types';

export interface TopicInput {
  words: string[];
  sources: string[];
  titles: string[];
}

export const TOPIC_STATUSES: TopicStatus[] = ['new', 'used', 'ignored'];
const MAX_TOPICS = 50;

function strings(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  const clean = value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLength))
    .filter(Boolean);
  return [...new Set(clean)].slice(0, maxItems);
}

/** Null when the body is not usable: one invalid subject refuses the whole call. */
export function parseTopics(body: unknown): TopicInput[] | null {
  const list = body && typeof body === 'object' ? (body as { topics?: unknown }).topics : undefined;
  if (!Array.isArray(list) || list.length > MAX_TOPICS) return null;
  const topics: TopicInput[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') return null;
    const raw = item as Record<string, unknown>;
    const topic = {
      words: strings(raw.words, 10, 40),
      sources: strings(raw.sources, 30, 80),
      titles: strings(raw.titles, 30, 300),
    };
    // "Confirmed" means at least two different sources.
    if (topic.words.length < 2 || topic.sources.length < 2 || topic.titles.length < 1) return null;
    topics.push(topic);
  }
  return topics;
}
