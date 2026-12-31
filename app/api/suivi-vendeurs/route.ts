import { isAdmin } from '@/lib/adminGuard';
import { readJSON, updateJSON, SANS_ECRITURE } from '@/lib/utils';
import { bilanVendeurs, validerDates, vendeur } from '@/lib/suiviVendeur';

const json = (body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
export async function GET(req:Request) {
  if (!isAdmin(req)) return json({error:'Accès réservé.'},401);
  try {
    const [leads,biens,mandats]=await Promise.all(['leads.json','properties.json','mandats.json'].map(f=>readJSON(f)));
    const bilan=bilanVendeurs(leads,biens,mandats,Date.now());
    return json(new URL(req.url).searchParams.has('resume')?bilan.resume:bilan);
  } catch { return json({error:'Suivi indisponible.'},503); }
}
export async function PATCH(req:Request) {
  if (!isAdmin(req)) return json({error:'Accès réservé.'},401);
  const body=await req.json().catch(()=>null);
  if (typeof body?.id!=='string' || !Number.isSafeInteger(body.version) || typeof body.status!=='string')
    return json({error:'Demande incomplète.'},400);
  let dates;
  try { dates=validerDates(body.dates,Date.now()); }
  catch(e) { return json({error:(e as Error).message},400); }
  const suiviVendeur={...dates,version:body.version+1};
  let code=404;
  try {
    const resultat=await updateJSON('leads.json',rows=>{
      const l=rows.find(x=>x.id===body.id && vendeur(x));
      if (!l) {code=404; return SANS_ECRITURE;}
      if ((l.suiviVendeur?.version ?? 0)!==body.version || (l.status || 'new')!==body.status) {
        code=409; return SANS_ECRITURE;
      }
      l.suiviVendeur=suiviVendeur;
      if (!['mandate','closed'].includes(l.status)) {
        if (suiviVendeur.visite) l.status='estimation';
        else if (suiviVendeur.appel && (!l.status || l.status==='new')) l.status='contacted';
      }
      return {suiviVendeur,status:l.status || 'new'};
    });
    if (resultat===SANS_ECRITURE) return json({error:code===409?'Dossier modifié ailleurs. Rechargez avant de reprendre.':'Vendeur introuvable.'},code);
    return json(resultat);
  } catch {return json({error:'Échec de l’enregistrement. Réessayez.'},503);}
}
