import {isAdmin} from '@/lib/adminGuard';
import {readJSON,updateJSON,SANS_ECRITURE} from '@/lib/utils';
import {compterDemandes,confirmerGroupe} from '@/lib/demandesPortails';

const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}});
export async function GET(req:Request) {
  if(!isAdmin(req)) return json({error:'Accès réservé.'},401);
  try {
    const leads=await readJSON('leads.json');
    return json(compterDemandes(leads));
  } catch {return json({error:'Demandes indisponibles.'},503);}
}
export async function PATCH(req:Request) {
  if(!isAdmin(req))return json({error:'Accès réservé.'},401);
  const b=await req.json().catch(()=>null);
  if(!Array.isArray(b?.ids)||!b.ids.length||b.ids.length>500||!b.ids.every((id:unknown)=>typeof id==='string')||typeof b.bien!=='string')
    return json({error:'Sélection invalide.'},400);
  try{
    const biens=await readJSON('properties.json',{fresh:true});
    const ok=await updateJSON('leads.json',ls=>confirmerGroupe(ls,biens,b.ids,b.bien)?true:SANS_ECRITURE);
    return ok===true?json({ok:true}):json({error:'La sélection a changé. Rechargez les demandes.'},409);
  }catch{return json({error:'Rattachement non confirmé.'},503);}
}
