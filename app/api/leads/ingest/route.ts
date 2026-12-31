import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { rapprocher } from '@/lib/demandesPortails';
import { readJSON, updateJSON, uid, SANS_ECRITURE } from '@/lib/utils';
import { isAdmin } from '@/lib/adminGuard';
import { isConnected, gmailSearch, gmailGetMessage } from '@/lib/googleMail';
import { parseLeadEmail } from '@/lib/leadParsers';

// Ingestion automatique des leads reçus par email (SeLoger, LeBonCoin…).
// Autorisé à l'admin (bouton) OU via l'en-tête x-ingest-secret (tâche planifiée).
// ?dryRun=1 : analyse sans créer (pour valider le parsing).
const PROCESSED_FILE = 'ingested-emails.json';
// Capte les mails reçus directement (from portail) ET transférés (sujet/contenu).
const DEFAULT_QUERY = 'newer_than:30d (from:leboncoin.fr OR from:seloger.com OR from:bienici.com OR from:pap.fr OR subject:leboncoin OR "un acquéreur est intéressé par un de vos biens" OR "Nouveau message pour")';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-ingest-secret') || '';
  const authorized = isAdmin(req) || (!!process.env.INGEST_SECRET && secret === process.env.INGEST_SECRET);
  if (!authorized) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!(await isConnected())) return NextResponse.json({ error: 'Gmail non connecté.' }, { status: 400 });

  const dryRun = req.nextUrl.searchParams.get('dryRun') === '1';
  const query = req.nextUrl.searchParams.get('q') || DEFAULT_QUERY;

  let ids: string[] = [];
  try { ids = await gmailSearch(query, 40); }
  catch (e: any) {
    const msg = String(e?.message || e);
    const scope = /401|403|insufficient|permission|scope/i.test(msg);
    return NextResponse.json({ error: scope ? 'Accès lecture Gmail non autorisé — reconnectez Google.' : msg }, { status: 200 });
  }

  const [processedRaw,properties,existants]=await Promise.all([readJSON(PROCESSED_FILE),readJSON('properties.json'),readJSON('leads.json')]);
  const processed: string[] = Array.isArray(processedRaw) ? processedRaw : [];
  const connus=new Set([...processed,...existants.map((l:any)=>l.emailMessageId).filter(Boolean)]);
  const toProcess = Array.from(new Set(ids)).filter(id=>!connus.has(id));

  const created: any[] = [];
  const preview: any[] = [];
  const newlyProcessed: string[] = [];

  let rattaches=0;
  for (const id of toProcess) {
    let parsed = null, subject = '';
    try {
      const m = await gmailGetMessage(id);
      subject = m.subject;
      parsed = parseLeadEmail(m);
    } catch { console.error('Ingest lecture message échouée'); continue; }

    if (!parsed) { newlyProcessed.push(id); continue; } // email sans données exploitables : marqué traité
    preview.push({ id, subject, ...parsed });
    if (dryRun) continue;

    const lead = {
      id: uid('L'),
      createdAt: new Date().toISOString(),
      status: 'new',
      role: 'ACHETEUR' as const,
      category: 'immobilier' as const,
      source: parsed.source,
      firstName: parsed.firstName || '',
      lastName: parsed.lastName || '',
      email: parsed.email || '',
      phone: parsed.phone || '',
      topic: parsed.topic || '',
      message: parsed.message || '',
      emailMessageId: id,
      annonceMail: parsed.annonceMail,
    };
    const insere=await updateJSON('leads.json', data=>{
      if(data.some(l=>l.emailMessageId===id))return SANS_ECRITURE;
      const decision=rapprocher(lead,properties,data);
      data.push(decision.id?{...lead,interestPropertyId:decision.id,statutRapprochement:decision.motif}:lead);
      return {lie:!!decision.id};
    });
    if(insere!==SANS_ECRITURE){
      created.push(lead);
      if(insere.lie)rattaches++;
    }
    newlyProcessed.push(id);
  }

  if (!dryRun && newlyProcessed.length) {
    await updateJSON(PROCESSED_FILE, (data: any[]) => {
      const list = Array.isArray(data) ? data : [];
      for (const id of newlyProcessed) if (!list.includes(id)) list.push(id);
      return list.slice(-2000); // borne la taille
    });
  }

  return NextResponse.json({ ok: true, scanned: ids.length, rattaches, new: toProcess.length, created: created.length, dryRun, preview: dryRun ? preview : undefined });
}
