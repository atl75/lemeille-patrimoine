import { NextResponse, type NextRequest } from 'next/server';
import { isAdmin } from '@/lib/adminGuard';
import { signPropertyVideo } from '@/lib/cloudinary';
import { getClientIp, rateLimit } from '@/lib/rateLimit';
import { videoFileError } from '@/lib/propertyMedia';

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Connexion requise.' }, { status: 401 });
  const limit = rateLimit('upload-video:' + getClientIp(req), 20, 10 * 60 * 1000);
  if (!limit.allowed) return NextResponse.json({ error: 'Trop de transferts. Réessayez dans quelques minutes.' },
    { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });
  const file = await req.json().catch(() => null);
  const error = videoFileError(typeof file?.name === 'string' ? file.name : '', file?.size);
  if (error) return NextResponse.json({ error }, { status: 400 });
  try {
    return NextResponse.json(signPropertyVideo(), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Le service vidéo est indisponible.' }, { status: 503 });
  }
}
