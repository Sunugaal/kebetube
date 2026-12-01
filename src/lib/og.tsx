import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Link-preview image (WhatsApp, X, Facebook…). Text only on purpose: no remote image fetch,
 * so it renders at build time even offline and stays light (WhatsApp drops heavy previews).
 */
export function renderOgImage({ kicker, title, footer }: { kicker: string; title: string; footer: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: '#dc2626',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              background: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#dc2626',
              fontSize: 36,
            }}
          >
            ▶
          </div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>Kebetube</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ fontSize: 30, textTransform: 'uppercase', letterSpacing: 2, opacity: 0.85 }}>{kicker}</div>
          <div style={{ fontSize: title.length > 60 ? 56 : 68, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
        </div>
        <div style={{ fontSize: 28, opacity: 0.85 }}>{footer}</div>
      </div>
    ),
    OG_SIZE,
  );
}

/**
 * 1080x1920 vertical card designed for WhatsApp Status sharing.
 */
export function renderStatusCard({
  slug,
  categoryLabel,
  statusLabel,
  title,
  summary,
  context,
  hashtags,
}: {
  slug: string;
  categoryLabel: string;
  statusLabel: string;
  title: string;
  summary: string;
  context: string[];
  hashtags: string[];
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '96px 80px',
          background: '#dc2626',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 18,
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#dc2626',
                fontSize: 44,
              }}
            >
              ▶
            </div>
            <div style={{ fontSize: 52, fontWeight: 700 }}>Kebetube</div>
          </div>
          <div
            style={{
              fontSize: 28,
              padding: '12px 24px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.18)',
            }}
          >
            {categoryLabel}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>
          <div style={{ display: 'flex', fontSize: 34, textTransform: 'uppercase', letterSpacing: 3, opacity: 0.9 }}>
            {`Tendance · ${statusLabel}`}
          </div>
          <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: 'flex', fontSize: 38, lineHeight: 1.35, opacity: 0.95 }}>{summary}</div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              marginTop: 16,
              padding: 40,
              borderRadius: 28,
              background: 'rgba(0,0,0,0.22)',
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2 }}>
              Ce qu’il faut savoir
            </div>
            {context.slice(0, 3).map((point, idx) => (
              <div key={idx} style={{ display: 'flex', fontSize: 32, lineHeight: 1.35 }}>
                {`• ${point}`}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', fontSize: 30, opacity: 0.9 }}>{hashtags.join('  ')}</div>
          <div style={{ display: 'flex', fontSize: 28, opacity: 0.75 }}>
            {`kebetube.dakhine.tech/app/tendances/${slug}`}
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );
}
