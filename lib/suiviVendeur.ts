import { originesEstimation } from './origineEstimation.ts';
import type { Lead } from './typesLead.ts';

const h = 3_600_000;
export const vendeur = (l: Lead) => l.role === 'VENDEUR' && (l.category || 'immobilier') === 'immobilier';
export const champs = ['appel','rdv','visite','avis','relance','prochaine'] as const;
export type Dates = Partial<Record<typeof champs[number], string>>;
export type Suivi = Dates & { version: number };
export type Lien = { id: string; signe: boolean; vendu: boolean };
type Bien = { id: string; sellerLeadIds?: string[]; status?: string; sold?: boolean };
type Mandat = { id: string; propertyId?: string; mandateSignStatus?: string };

// Seuls les identifiants de rattachement explicites font foi. Un bien peut avoir plusieurs vendeurs.
export function liensVendeurs(biens: Bien[], mandats: Mandat[]) {
  const signes = new Set(mandats.filter(m => m.mandateSignStatus === 'SIGNED' && m.propertyId).map(m => m.propertyId));
  const liens = new Map<string,Lien[]>();
  for (const p of biens) {
    if (!p.id || !Array.isArray(p.sellerLeadIds)) continue;
    for (const id of new Set(p.sellerLeadIds)) {
      if (!id) continue;
      const liste = liens.get(id) || [];
      liste.push({id:p.id, signe:signes.has(p.id), vendu:p.status === 'SOLD' || (!p.status && p.sold === true)});
      liens.set(id,liste);
    }
  }
  return liens;
}

export function validerDates(d: unknown, now: number): Dates {
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('Dates manquantes.');
  const dates: Dates = {};
  for (const [k,v] of Object.entries(d)) {
    if (!(champs as readonly string[]).includes(k) || typeof v !== 'string' ||
      !Number.isFinite(Date.parse(v)) || new Date(v).toISOString() !== v)
      throw Error('Vérifiez les dates et les heures.');
    if (k !== 'rdv' && k !== 'prochaine' && Date.parse(v)>now)
      throw Error('Une action effectuée ne peut pas être datée dans le futur.');
    dates[k as keyof Dates]=v;
  }
  const {appel,visite,avis,relance,prochaine}=dates;
  if (avis && !visite) throw Error('Indiquez la date réelle de la visite avant la remise de l’avis.');
  if (relance && !avis) throw Error('Indiquez d’abord la remise de l’avis.');
  const suite=[appel,visite,avis,relance].filter((v):v is string=>!!v);
  if (suite.some((v,i)=>i>0 && v<suite[i-1])) throw Error('Vérifiez l’ordre des étapes réalisées.');
  if (prochaine && suite.length && prochaine <= suite[suite.length-1]) throw Error('La prochaine relance doit suivre la dernière étape.');
  return dates;
}

export type ActionVendeur = { titre:string; limite:number; niveau:'retard'|'urgent'|'jour'|'prevu'; etape:string };
// Les anciennes tâches du CRM stockent l'heure murale française sans décalage.
// Même échéance dans le navigateur et sur le serveur UTC, été comme hiver.
const horloge = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function dateTache(value:string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) return Date.parse(value);
  const local=Date.parse(value+'Z');
  if(!Number.isFinite(local))return NaN;
  const decalage=(t:number)=>Date.parse(horloge.format(t).replace(' ','T')+'Z')-t;
  return local-decalage(local-decalage(local));
}
const dateParis = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit'});
export function actionVendeur(l: Lead, liens: Lien[], now: number): ActionVendeur | null {
  if (!vendeur(l)) return null;
  const s=l.suiviVendeur, statut=l.status || 'new';
  const actions: ActionVendeur[]=[];
  const jour=dateParis.format(now);
  function ajouter(titre:string,limite:number,etape:string,alerte=limite) {
    if (!Number.isFinite(limite)) return;
    const niveau=now>=limite?'retard':now>=alerte?'urgent':dateParis.format(limite)===jour?'jour':'prevu';
    actions.push({titre,limite,niveau,etape});
  }
  // Les tâches manuelles restent visibles, même après signature du mandat.
  for (const a of Array.isArray(l.actions) ? l.actions : []) {
    if (a && !a.completed) ajouter(a.description || 'Action prévue',dateTache(a.dueDate),'Action CRM');
  }
  const termine = ['closed','mandate'].includes(statut) ||
    (liens.length>0 && liens.every(p=>p.signe || p.vendu));
  if (!termine) {
    if (s?.avis) {
      if (s.prochaine) ajouter('Relancer le vendeur',Date.parse(s.prochaine),'Après avis');

    } else if (s?.visite) {
      ajouter('Remettre l’avis de valeur',Date.parse(s.visite)+24*h,'Visite effectuée',Date.parse(s.visite));
    } else {
      if (statut==='new' && !s?.appel) {
        const depart=Date.parse(l.createdAt);
        if (Number.isFinite(depart)) ajouter('Rappeler le vendeur',depart+48*h,'Premier appel',depart+24*h);
        else ajouter('Vérifier la date de la demande',now,'Premier appel');
      } else if (!s?.rdv && !s?.prochaine) {
        const anchor=Date.parse(s?.appel || l.lastActivityAt || l.createdAt);
        ajouter(statut==='estimation'?'Vérifier l’avancement de l’estimation':'Organiser la visite',
          Number.isFinite(anchor)?anchor+(statut==='qualified'?10:statut==='estimation'?3:5)*24*h:now,'Suivi');
      }
      if (s?.rdv) ajouter(now>=Date.parse(s.rdv)?'Confirmer la visite effectuée':'Visite prévue',Date.parse(s.rdv),'Rendez-vous');
      if (s?.prochaine) ajouter('Relancer le vendeur',Date.parse(s.prochaine),'Relance');
    }
  }
  const rang={retard:0,urgent:1,jour:2,prevu:3};
  return actions.sort((a,b)=>rang[a.niveau]-rang[b.niveau] || a.limite-b.limite)[0] || null;
}

export function bilanVendeurs(leads: Lead[], biens: Bien[], mandats: Mandat[], now:number) {
  const vendeurs=leads.filter(vendeur);
  const liens=liensVendeurs(biens,mandats);
  const dossiers=vendeurs.map(l=>({id:l.id,biens:liens.get(l.id)||[]}));
  const ids=new Set(dossiers.flatMap(d=>d.biens.map(b=>b.id)));
  const actions=vendeurs.map((l,i)=>actionVendeur(l,dossiers[i].biens,now));
  // Une fiche vendeur par canal. Aucun nom, paramètre de campagne libre ou courriel.
  const canaux=new Map<string,{origine:string; fiches:number; visites:number; avis:number; avecMandat:number}>();
  vendeurs.forEach((l,i)=>{
    const origine=originesEstimation.find(o=>o===l.meta?.origine) ||
      (l.source==='estimation-immobilier'?'Estimation en ligne':l.source==='contact-form'?'Formulaire de contact':l.source==='manual'?'Saisie manuelle':'Autre origine');
    const ligne=canaux.get(origine) || {origine,fiches:0,visites:0,avis:0,avecMandat:0};
    ligne.fiches++;
    if(l.suiviVendeur?.visite) ligne.visites++;
    if(l.suiviVendeur?.avis) ligne.avis++;
    if(dossiers[i].biens.some(p=>p.signe)) ligne.avecMandat++;
    canaux.set(origine,ligne);
  });
  const resume={
    origines:[...canaux.values()].sort((a,b)=>b.avecMandat-a.avecMandat || b.fiches-a.fiches),
    registre:new Set(mandats.filter(m=>m.id && m.mandateSignStatus==='SIGNED').map(m=>m.id)).size,
    vendeurs:vendeurs.length, appels:vendeurs.filter(l=>l.suiviVendeur?.appel).length,
    visites:vendeurs.filter(l=>l.suiviVendeur?.visite).length, avis:vendeurs.filter(l=>l.suiviVendeur?.avis).length,
    relances:vendeurs.filter(l=>l.suiviVendeur?.relance).length,
    signes:new Set(mandats.filter(m=>m.id && m.propertyId && ids.has(m.propertyId) && m.mandateSignStatus==='SIGNED').map(m=>m.id)).size,
    ventes:new Set(dossiers.flatMap(d=>d.biens.filter(p=>p.vendu).map(p=>p.id))).size,
    jour:actions.filter(a=>a && a.niveau!=='prevu').length, retard:actions.filter(a=>a?.niveau==='retard').length,
  };
  return {dossiers,resume};
}
export type Bilan = ReturnType<typeof bilanVendeurs>;
