import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const revalidatePathMock = vi.fn();
const isDatabaseConfiguredMock = vi.fn<() => boolean>();
const syncLaunchDataMock = vi.fn();

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock('@/lib/db', () => ({
  isDatabaseConfigured: isDatabaseConfiguredMock,
  syncLaunchData: syncLaunchDataMock,
}));

describe('POST /api/ingest/launch', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('refuse les requetes sans bearer valide', async () => {
    vi.stubEnv('KEBETUBE_API_KEY', 'launch-secret');
    const { POST } = await import('./route');
    const req = new NextRequest('https://kebetube.dakhine.tech/api/ingest/launch', {
      method: 'POST',
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(syncLaunchDataMock).not.toHaveBeenCalled();
  });

  it('retourne 503 si DATABASE_URL est absent', async () => {
    vi.stubEnv('KEBETUBE_API_KEY', 'launch-secret');
    isDatabaseConfiguredMock.mockReturnValue(false);
    const { POST } = await import('./route');
    const req = new NextRequest('https://kebetube.dakhine.tech/api/ingest/launch', {
      method: 'POST',
      headers: { authorization: 'Bearer launch-secret' },
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
    expect(syncLaunchDataMock).not.toHaveBeenCalled();
  });

  it('synchronise et revalide les pages avec un bearer valide', async () => {
    vi.stubEnv('KEBETUBE_API_KEY', 'launch-secret');
    isDatabaseConfiguredMock.mockReturnValue(true);
    syncLaunchDataMock.mockResolvedValue({
      trendsInserted: 3,
      videosUpserted: 5,
      linksInserted: 5,
      sampleVideosHidden: 2,
      sampleTrendsHidden: 1,
    });
    const { POST } = await import('./route');
    const req = new NextRequest('https://kebetube.dakhine.tech/api/ingest/launch', {
      method: 'POST',
      headers: { authorization: 'Bearer launch-secret' },
    });

    const res = await POST(req);
    const body = (await res.json()) as Record<string, unknown>;

    expect(res.status).toBe(200);
    expect(body).toEqual({
      ok: true,
      trendsInserted: 3,
      videosUpserted: 5,
      linksInserted: 5,
      sampleVideosHidden: 2,
      sampleTrendsHidden: 1,
    });
    expect(syncLaunchDataMock).toHaveBeenCalledTimes(1);
    expect(revalidatePathMock).toHaveBeenCalledWith('/');
    expect(revalidatePathMock).toHaveBeenCalledWith('/app');
    expect(revalidatePathMock).toHaveBeenCalledWith('/app/tendances');
    expect(revalidatePathMock).toHaveBeenCalledWith('/app/createurs');
  });
});
