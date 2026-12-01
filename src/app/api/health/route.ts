import { NextResponse } from 'next/server';
import { ensureSchema, getPool, isDatabaseConfigured } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (isDatabaseConfigured()) {
      await ensureSchema();
      await getPool().query('SELECT 1');
    }
    return NextResponse.json({ ok: true, database: isDatabaseConfigured() });
  } catch (err) {
    console.error('Healthcheck error:', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
