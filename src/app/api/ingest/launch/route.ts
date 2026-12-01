import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import trendsSeed from '@/data/trends.json';
import { isAuthorizedApiRequest } from '@/lib/auth';
import { isDatabaseConfigured, syncLaunchData } from '@/lib/db';

/**
 * Synchronize seed trends/videos into an existing Postgres database and hide sample items.
 * Protected by the private ingest bearer token so operators can run launch sync without SSH.
 */
export async function POST(req: NextRequest) {
  if (!isAuthorizedApiRequest(req)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Base de données non configurée.' }, { status: 503 });
  }

  try {
    const result = await syncLaunchData();
    revalidatePath('/');
    revalidatePath('/app');
    revalidatePath('/app/tendances');
    revalidatePath('/app/createurs');
    for (const trend of trendsSeed) {
      revalidatePath(`/app/tendances/${trend.slug}`);
    }
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('syncLaunchData failed:', err instanceof Error ? err.message : String(err));
    return NextResponse.json({ error: 'Erreur de synchronisation.' }, { status: 500 });
  }
}
