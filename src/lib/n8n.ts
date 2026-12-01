export interface ModerationWebhookPayload {
  event: 'submission.created' | 'report.threshold_reached';
  videoId: string;
  platform?: string;
  title?: string;
  creatorName?: string;
  url?: string;
  category?: string;
  trendSlugs?: string[];
  note?: string;
  reportCount?: number;
}

/**
 * Sends a non-blocking moderation or alert event to n8n when configured.
 */
export async function notifyN8n(payload: ModerationWebhookPayload): Promise<void> {
  const webhookUrl = process.env.N8N_MODERATION_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim() || process.env.KEBETUBE_API_KEY?.trim();
  if (secret) {
    headers['X-Kebetube-Secret'] = secret;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      console.error(`n8n webhook returned ${res.status}`);
    }
  } catch (err) {
    console.error('n8n webhook failed:', err instanceof Error ? err.message : String(err));
  }
}
