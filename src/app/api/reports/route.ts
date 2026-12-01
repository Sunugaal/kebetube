import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { addReport } from '@/lib/data';
import { DEVICE_COOKIE_NAME, resolveDeviceIdentity } from '@/lib/device';
import { notifyN8n } from '@/lib/n8n';

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const targetType = body.targetType;
  const targetId = typeof body.targetId === 'string' ? body.targetId.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

  if ((targetType !== 'trend' && targetType !== 'video') || !targetId) {
    return NextResponse.json({ error: 'Paramètres invalides.' }, { status: 400 });
  }

  const { deviceHash, newCookieId } = resolveDeviceIdentity(req);
  const result = await addReport(targetType, targetId, reason, deviceHash);

  if (result.hidden) {
    revalidatePath('/app');
    revalidatePath(`/app/video/${targetId}`);
    await notifyN8n({
      event: 'report.threshold_reached',
      videoId: targetId,
      reportCount: result.reportCount,
      note: reason || undefined,
    });
  }

  const response = NextResponse.json({
    ok: true,
    reportCount: result.reportCount,
    hidden: result.hidden,
  });
  if (newCookieId) {
    response.cookies.set(DEVICE_COOKIE_NAME, newCookieId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
    });
  }
  return response;
}
