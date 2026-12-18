import { referenceBienCourte, nouvelIdBien } from '@/lib/referenceBienCourte';
import { propertyInCatalog } from '@/lib/propertyVisibility';
import { NextResponse } from 'next/server';
import { envoyerLot } from '@/lib/envoiEmail';
import { readJSON, updateJSON, uid } from '@/lib/utils';
import type { NextRequest } from 'next/server';
import { isAdmin } from '@/lib/adminGuard';
import { toPublicProperty } from '@/lib/publicProperty';
import { revalidatePublicProperties } from '@/lib/revalidateProperties';
import { rememberNotaries } from '@/lib/rememberNotaries';
import { EMAIL_SIGNATURE_HTML } from '@/lib/emailSignature';
import { insertPropertySchema } from '@/shared/schema';
import { erreurPublicationBien } from '@/lib/publicationBien';

const FILE = 'properties.json';

// Prévient les abonnés à l'alerte « nouveaux biens » lorsqu'un bien visible
// est publié, selon leurs préférences (secteur / type). Silencieux si l'envoi
// échoue (ex. domaine Resend non encore vérifié).
async function notifySubscribers(item: any) {
  try {
    if (!propertyInCatalog(item) || !process.env.RESEND_API_KEY) return;
    const subs = await readJSON('subscribers.json');
    if (!Array.isArray(subs) || subs.length === 0) return;
    const matching = subs.filter(
      (s: any) =>
        (!s.region || s.region === item.region) &&
        (!s.propertyType || s.propertyType === item.type)
    );
    if (matching.length === 0) return;

    const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://lemeillepatrimoine.com';
    const url = `${base}/immobilier/biens/${referenceBienCourte(item.id)}`;
    const region = (item.region || '').toString().replaceAll('_', ' ');
    const price = item.price ? Number(item.price).toLocaleString('fr-FR') + ' €' : '';
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1F3B2C">
        <h2 style="color:#B89C6D">Nouveau bien — Lemeille Patrimoine</h2>
        <h3 style="margin:8px 0">${item.title || 'Bien'}</h3>
        <p style="color:#555">${item.city || ''}${region ? ' · ' + region : ''}${price ? ' — <strong>' + price + '</strong>' : ''}</p>
        <p><a href="${url}" style="background:#B89C6D;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Découvrir le bien</a></p>
        ${EMAIL_SIGNATURE_HTML}
        <p style="font-size:12px;color:#999;margin-top:24px">Vous recevez cet email car vous êtes inscrit à notre alerte nouveaux biens.</p>
      </div>`;

    // envoyerLot lit le résultat de CHAQUE envoi : Promise.allSettled ne
    // rejetait jamais, et Resend renvoie ses refus au lieu de les lever — une
    // alerte non distribuée passait donc totalement inaperçue.
    const { envoyes, echecs } = await envoyerLot(
      matching.map((s: any) => ({
        to: s.email,
        subject: `Nouveau bien à ${item.city || ''} — Lemeille Patrimoine`,
        html,
      })),
    );
    if (echecs.length) {
      console.error(`[abonnés] ${envoyes}/${matching.length} alertes envoyées. Échecs :`, echecs.join(' | '));
    }
  } catch (error) {
    console.error('Erreur notification abonnés:', error);
  }
}
export async function GET(req: NextRequest) {
  const data = await readJSON(FILE);
  if (isAdmin(req)) {
    return NextResponse.json(data);
  }
  return NextResponse.json(
    data.filter(propertyInCatalog).map(toPublicProperty)
  );
}
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const validation = insertPropertySchema.omit({ id: true }).safeParse(body);
  if (!validation.success) {
    return NextResponse.json({ error: 'Validation failed', details: validation.error }, { status: 400 });
  }
  const erreur = erreurPublicationBien(validation.data);
  if (erreur) return NextResponse.json({ error: erreur }, { status: 400 });
  const item = { ...validation.data, id: '' };
  await updateJSON(FILE, data => {
    item.id = nouvelIdBien(data.map((p: { id: string }) => p.id), () => uid('b'));
    data.push(item);
  });
  revalidatePublicProperties();
  await rememberNotaries(item);
  await notifySubscribers(item);
  return NextResponse.json(item);
}
