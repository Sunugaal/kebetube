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
