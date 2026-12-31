
export type AnnonceMail={ref?:string;prix?:number;titre?:string;location?:boolean};
type Demande={id?:string;source?:string;role?:string;category?:string;topic?:string;emailMessageId?:string;
  annonceMail?:AnnonceMail;interestPropertyId?:string|null;statutRapprochement?:string};
type Bien={id:string;city?:string;price?:number;surface?:number;rooms?:number;type?:string;title?:string;visible?:boolean;status?:string;sold?:boolean;unlisted?:boolean};
export const normaliser=(s?:string)=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
export const portail=(l:Demande)=>['seloger','leboncoin'].includes(l.source||'') && l.role==='ACHETEUR' && (l.category||'immobilier')==='immobilier';
export const sujetPortail=(s:string)=>s.replace(/\s+/g,' ').trim();
export function annonceMail(source:string,subject:string,texte:string):AnnonceMail {
  const t=sujetPortail(texte);
  if(source==='seloger')return {ref:t.match(/r[ée]f\.?\s*(?:de l['’]annonce)?\s*:?\s*(\d{6,12})\b/i)?.[1],location:/€\s*\/\s*mois/i.test(t)};
  const lien=t.match(/leboncoin\.fr\/ad\/(ventes_immobilieres|locations)\/(\d{6,12})\b/i);
  const prix=t.match(/(\d[\d ]{0,10})\s*€\s*Lien\s*:/i);
  return {titre:subject.match(/pour\s+["“«](.+?)["”»]/i)?.[1]?.trim().slice(0,200),
    ref:lien?.[2],location:lien?.[1]==='locations',prix:prix?Number(prix[1].replace(/ /g,'')):undefined};
}
export function referencePortail(l:Demande) {
  return l.annonceMail?.ref || (l.source==='seloger'?l.topic?.match(/R[ée]f\.?\s*:?[ ]*(\d{6,12})\b/i)?.[1]:undefined);
}
type Decision={id?:string;motif:string;propositions:string[]};
const attente=(motif:string,candidats:Bien[]=[]):Decision=>({motif,propositions:candidats.map(p=>p.id)});
const correspond=(p:Bien,motif:string):Decision=>({id:p.id,motif,propositions:[]});
function actif(p:Bien){return p.visible!==false && !p.unlisted && !p.sold && p.status!=='SOLD';}

// Les coordonnées et la ville de résidence du demandeur ne permettent pas d’identifier une annonce.
export function rapprocher(l:Demande,biens:Bien[],historique:Demande[]=[]):Decision {
  if (!portail(l) || l.interestPropertyId || l.interestPropertyId===null || l.statutRapprochement==='manuel') return attente('Affectation conservée');
  const sujet=sujetPortail(l.topic||'');
  if (l.annonceMail?.location || /€\s*\/\s*mois|\blocation\b/i.test(sujet))return attente('Location à vérifier');
  const ref=referencePortail(l);
  const connus=new Set(ref?historique.filter(x=>portail(x) && x.source===l.source && referencePortail(x)===ref && x.interestPropertyId).map(x=>x.interestPropertyId):[]);
  if( connus.size>1 ) return attente('Référence associée à plusieurs biens');
  const precedent=biens.find(p=>connus.has(p.id));
  const titre=normaliser(l.annonceMail?.titre || sujet.replace(/^leboncoin\s*—?\s*/i,''));
  if(l.source==='leboncoin'){
    const exacts=biens.filter(p=>{
      const nom=normaliser(p.title);
      return nom.length>=24 && (nom===titre || (!l.annonceMail?.titre && sujet.toLowerCase().startsWith('leboncoin — ') && normaliser(sujet.split(' — ').slice(1,1+(p.title||'').split(' — ').length).join(' — '))===nom));
    });
    if(exacts.length===1 && actif(exacts[0]) && (!connus.size||precedent===exacts[0]) && (!l.annonceMail?.prix||exacts[0].price===l.annonceMail.prix))
      return correspond(exacts[0],'Titre complet unique');
    if(precedent && actif(precedent) && !exacts.length && l.annonceMail?.prix && precedent.price===l.annonceMail.prix && (!titre || historique.some(o=>o.interestPropertyId===precedent.id && o.source===l.source && referencePortail(o)===ref && normaliser(o.annonceMail?.titre)===titre)))
      return correspond(precedent,'Même annonce Leboncoin et même prix');
    const indices=biens.filter(p=>actif(p) && ((l.annonceMail?.prix&&p.price===l.annonceMail.prix) ||
      (normaliser(p.city).length>=4 && titre.includes(normaliser(p.city)) && titre.includes(normaliser(p.type)))));
    return attente('Titre ou prix à confirmer',exacts.length?exacts:indices);
  }
  const m=sujet.match(/(\d[\d ]{0,10})\s*€\s*([\p{L} ’'-]+?)\s*,\s*\d{5}\s+(Maison|Appartement|Immeuble)\s*•\s*(\d+)\s*pièces?\s*•\s*(\d+(?:[.,]\d+)?)\s*m²/iu);
  if(!m)return attente('Annonce incomplète');
  const prix=Number(m[1].replace(/ /g,'')),surface=Number(m[5].replace(',','.'));
  const proches=biens.filter(p=>normaliser(p.city)===normaliser(m[2]) && normaliser(p.type)===normaliser(m[3]) && Math.abs(Number(p.surface)-surface)<=0.5);
  const exacts=proches.filter(p=>Number(p.rooms)===Number(m[4]) && Number(p.surface)===surface);
  const concordants=exacts.filter(p=>Number(p.price)===prix && prix>0);
  if(connus.size && (!precedent || !exacts.includes(precedent)))return attente('Référence en conflit',proches);
  if(concordants.length===1 && actif(concordants[0]) && (!precedent || precedent===concordants[0]))
    return correspond(concordants[0],'Ville, type, pièces, surface et prix identiques');
  if(precedent && actif(precedent) && !concordants.length && exacts.includes(precedent))
    return correspond(precedent,'Même référence SeLoger et caractéristiques identiques');
  return attente(proches.length?'Caractéristiques à confirmer':'Bien à identifier',proches);
}

export function compterDemandes(leads:Demande[]){
  const messages=new Map<string,Set<string>>();
  const sansLien=new Set<string>();
  for (const l of leads) {
    if(!portail(l) || !l.id)continue;
    const id=l.emailMessageId||l.id;
    if(!l.interestPropertyId){sansLien.add(id);continue;}
    const set=messages.get(l.interestPropertyId)||new Set<string>();
    set.add(id);messages.set(l.interestPropertyId,set);
  }
  return {parBien:Array.from(messages,([id,ids])=>({id,total:ids.size})),sansLien:sansLien.size};
}

export function lier(l:Demande,id:string,motif:string){
  return {...l,interestPropertyId:id,statutRapprochement:motif};
}

// L’unité de comptage est le mail. On conserve les fiches historiques en double.
export function groupesPortails(leads:Demande[],biens:Bien[]){
  const groupes=new Map<string,{ids:string[];source:string;ref?:string;topic:string;motif:string;propositions:string[];messages:Set<string>}>();
  for (const l of leads) {
    if(!portail(l) || l.interestPropertyId || !l.id)continue;
    const d=rapprocher(l,biens,leads);
    const ref=referencePortail(l);
    const key=JSON.stringify([l.source,ref || l.emailMessageId || l.id,d.id,d.propositions,d.motif,normaliser(l.annonceMail?.titre),l.source==='seloger'?normaliser(l.topic):'']);
    const g=groupes.get(key)||{ids:[] as string[],source:l.source!,ref,topic:l.topic||'',motif:d.motif,propositions:d.id?[d.id]:d.propositions,messages:new Set<string>()};
    g.ids.push(l.id);g.messages.add(l.emailMessageId||l.id);groupes.set(key,g);
  }
  return Array.from(groupes.values(),g=>({...g,messages:g.messages.size})).sort((a,b)=>b.messages-a.messages);
}

export function confirmerGroupe(leads:Demande[],biens:Bien[],ids:string[],bien:string) {
  const cible=biens.find(p=>p.id===bien);
  if(!cible)return false;
  const selection=new Set(ids);
  if(!groupesPortails(leads,biens).some(g=>g.ids.length===selection.size && g.ids.every(id=>selection.has(id))))return false;
  for (const l of leads)if(l.id && selection.has(l.id)){
    l.interestPropertyId=bien;l.statutRapprochement='manuel';
  }
  return true;
}
