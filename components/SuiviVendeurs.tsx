'use client';
import { useEffect, useState } from 'react';
import { ArrowRight, Phone, CalendarClock, ChevronDown } from 'lucide-react';
import type { Lead } from '@/lib/typesLead';
import { champs, type Dates, type Lien, type Bilan, type ActionVendeur } from '@/lib/suiviVendeur';

type Resume = Bilan['resume'];
const couleurs = {retard:'bg-red-50 text-red-800',urgent:'bg-amber-50 text-amber-900',jour:'bg-emerald-50 text-emerald-900',prevu:'bg-gray-100 text-gray-700'};
const importance = {retard:'En retard',urgent:'Prioritaire',jour:'Aujourd’hui',prevu:'À venir'};
const date = (d: string | number) => new Date(d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const tel = (l:Lead) => l.phone?.replace(/[^+0-9]/g,'');
const libelles = {appel:'Premier appel effectué',rdv:'Visite prévue',visite:'Visite effectuée',avis:'Avis de valeur remis',relance:'Dernière relance effectuée',prochaine:'Prochaine relance'};

export function IndicateursVendeurs({detail=false}:{detail?:boolean}) {
  const [b,setB]=useState<Resume|null>(null);
  const [erreur,setErreur]=useState(false);
  useEffect(()=>{
    let actif=true;
    async function actualiser(){
      try {
        const r=await fetch('/api/suivi-vendeurs?resume=1',{cache:'no-store'});
        if(!r.ok) throw Error();
        const value=await r.json();
        if(actif){setB(value); setErreur(false);}
      } catch { if(actif)setErreur(true); }
    }
    actualiser();
    const timer=setInterval(()=>{if(!document.hidden)actualiser();},60_000);
    return ()=>{actif=false;clearInterval(timer);};
  },[]);
  return <section className="card p-5 mb-6" data-testid="bilan-vendeurs">
    <div className="flex items-center justify-between flex-wrap gap-3">
      <div>
        <h2 className="luxe text-xl">Suivi des vendeurs</h2>
        <p role="status" className="text-sm mt-1">{erreur?'Suivi indisponible. Rechargez la page.':!b?'Chargement…':
          <>{b.jour} dossier{b.jour!==1?'s':''} à traiter · <strong className={b.retard?'text-red-800':''}>{b.retard} en retard</strong></>}</p>
      </div>
      <a className="btn btn-luxe min-h-11" href="/admin/crm/vendeurs#jour">Voir les priorités <ArrowRight size={16} aria-hidden /></a>
    </div>
    {b && !erreur && detail && <>
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2 my-4">
        {Object.entries({Vendeurs:b.vendeurs,'Appels notés':b.appels,'Visites réalisées':b.visites,'Avis remis':b.avis,'Vendeurs relancés':b.relances,'Signés reliés':b.signes,'Biens vendus':b.ventes}).map(([k,v])=>
          <div className="rounded-lg bg-[#f4f1eb] px-3 py-3" key={k}><strong className="block text-2xl">{v}</strong><span className="text-sm">{k}</span></div>)}
      </div>
      <p className="text-xs leading-relaxed">Registre complet · {b.registre} mandat{b.registre!==1?'s':''} signé{b.registre!==1?'s':''} dont {b.signes} relié{b.signes!==1?'s':''} au CRM. Toutes périodes. Les étapes sont comptées par vendeur avec une date renseignée. Les mandats signés dans le registre et les biens vendus sont comptés une seule fois, même en cas de copropriété. Seuls les biens reliés au CRM sont inclus.</p>
      {b.origines.length>0 && <details className="mt-3 border-t">
        <summary className="py-3 text-sm font-semibold cursor-pointer">Résultats par origine</summary>
        <p className="mb-3 text-xs">Chaque ligne compte des vendeurs. Deux propriétaires du même bien peuvent donc partager un seul mandat.</p>
        {b.origines.map(o=><div key={o.origine} className="py-2 border-t text-sm flex flex-wrap gap-2 justify-between">
          <strong>{o.origine}</strong>
          <span>{o.fiches} fiche{o.fiches!==1?'s':''} · {o.visites} visite{o.visites!==1?'s':''} · {o.avis} avis remis · {o.avecMandat} avec mandat signé</span>
        </div>)}
      </details>}
    </>}
  </section>;
}

export type Ligne = { l:Lead; a:ActionVendeur };
export function JourVendeurs({lignes,ouvrir}:{lignes:Ligne[];ouvrir:(id:string)=>void}) {
  const [toutes,setToutes]=useState(false);
  useEffect(()=>{
    if(location.hash==='#jour') document.getElementById('jour')?.scrollIntoView({block:'start'});
  },[]);
  const prioritaires=lignes.filter(({a})=>a.niveau!=='prevu');
  const liste=toutes?lignes:prioritaires;
  return <section id="jour" className="card p-0 mb-4 scroll-mt-24 overflow-hidden" data-testid="jour-vendeurs">
    <div className="bg-[#1f3b2c] px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-white">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#eee1c8] mb-1">Vendeurs · {new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</p>
        <h2 className="text-2xl font-serif">Les priorités du jour</h2>
        <p className="text-sm mt-1">{prioritaires.length} dossier{prioritaires.length!==1?'s':''} à traiter · {lignes.filter(x=>x.a.niveau==='retard').length} en retard</p>
      </div>
      <button type="button" className="border border-white/60 rounded px-3 min-h-11 text-sm" aria-pressed={toutes} onClick={()=>setToutes(!toutes)}>{toutes?'Revenir au jour':'Voir aussi les prochaines actions'}</button>
    </div>
    <div className="divide-y max-h-[26rem] overflow-auto">
      {!liste.length && <p className="p-5 text-sm">{toutes?'Aucune action planifiée.':'Aucune échéance à traiter pour le moment.'}</p>}
      {liste.map(({l,a})=><div key={l.id} className="p-4 sm:px-6 grid gap-2 md:grid-cols-[1fr_1.3fr_auto] items-center">
        <div className="min-w-0 break-words"><strong>{l.companyName || [l.firstName,l.lastName].filter(Boolean).join(' ') || l.phone || l.email || 'Vendeur'}</strong>
          <div className="text-sm text-gray-600">{l.address || l.meta?.property?.city || l.meta?.origine || ''}</div>
        </div>
        <div className="min-w-0 break-words">
          <p className="text-sm font-semibold">{a.titre}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span className={'text-xs font-medium px-2 py-1 rounded '+couleurs[a.niveau]}>{importance[a.niveau]}</span>{date(a.limite)}</div>
        </div>
        <div className="flex gap-2 flex-wrap">
          {tel(l) && <a className="inline-flex items-center gap-2 rounded border px-3 min-h-11 text-sm" href={'tel:'+tel(l)} aria-label={'Appeler '+(l.lastName || l.phone)}><Phone size={15}/>Appeler</a>}
          <button type="button" className="bg-[#1f3b2c] text-white px-3 rounded min-h-11 text-sm" onClick={()=>ouvrir(l.id)} data-testid={'jour-ouvrir-'+l.id}>Ouvrir la fiche</button>
        </div>
      </div>)}
    </div>
    <p className="text-xs px-4 py-3 border-t leading-relaxed text-gray-600">Une priorité par fiche, tous vendeurs confondus. Alerte après 24 h, rappel sous 48 h. Avis de valeur sous 24 h après la visite. Aucun envoi automatique.</p>
  </section>;
}

function locale(iso:string) {
  const d=new Date(iso);
  return new Date(+d-d.getTimezoneOffset()*60_000).toISOString().slice(0,16);
}

export function FicheSuivi({lead,liens,action,saved}:{lead:Lead;liens:Lien[];action:ActionVendeur|null;saved:(v:Pick<Lead,'suiviVendeur'|'status'>)=>void}) {
  const s=lead.suiviVendeur;
  const [ouvert,setOuvert]=useState(false);
  const [dates,setDates]=useState<Dates>(()=>Object.fromEntries(champs.filter(c=>s?.[c]).map(c=>[c,s![c]])));
  const [erreur,setErreur]=useState('');
  const [busy,setBusy]=useState(false);
  const [modifie,setModifie]=useState(false);
  function definir(c:keyof Dates,val?:string) {
    const next={...dates,[c]:val};
    if(c==='avis' && !dates.relance && (!dates.prochaine || (dates.avis && Date.parse(dates.prochaine)===Date.parse(dates.avis)+48*3600_000)) && val)
      next.prochaine=new Date(Date.parse(val)+48*3600_000).toISOString();
    if(c==='relance' && val && next.prochaine && (!dates.relance || next.prochaine<=val)) delete next.prochaine;
    if(c==='avis' && !val && dates.avis && next.prochaine && Date.parse(next.prochaine)===Date.parse(dates.avis)+48*3600_000) delete next.prochaine;
    setDates(next);setModifie(true);setErreur('');
  }
  async function enregistrer() {
    setBusy(true);setErreur('');
    try {
      const r=await fetch('/api/suivi-vendeurs',{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:lead.id,status:lead.status || 'new',version:s?.version ?? 0,dates})});
      const result=await r.json();
      if(!r.ok){setErreur(result.error || 'Enregistrement impossible.');return;}
      saved(result);
    } catch {setErreur('Sauvegarde non confirmée. Vérifiez la connexion et réessayez.');}
    finally {setBusy(false);}
  }
  return <div className="mb-4 border rounded-lg bg-[#f8f7f3] p-3" data-testid={'suivi-'+lead.id}>
    <div className="flex flex-wrap gap-3 items-center justify-between">
      <div className="min-w-0 break-words text-sm">
        <p className="font-semibold flex gap-2 items-center break-words"><CalendarClock size={17} aria-hidden/>{action?.titre || 'Suivi commercial'}</p>
        {action && <p className="mt-1">{importance[action.niveau]} · {date(action.limite)}</p>}
        {liens.some(b=>b.signe) && <a className="block underline mt-1" href="/admin/mandats">Mandat signé au registre</a>}
        {liens.some(b=>b.vendu) && <p>Bien vendu</p>}
      </div>
      <button type="button" className="inline-flex items-center gap-2 px-3 min-h-11 border rounded bg-white text-sm" aria-expanded={ouvert} data-testid={'etapes-'+lead.id} onClick={()=>setOuvert(!ouvert)}>Suivi vendeur <ChevronDown size={16}/></button>
    </div>
    {s && <div className="mt-2 flex flex-wrap gap-2 text-xs">{champs.map(c=>s[c] && !(c==='rdv' && s.visite) && <span key={c} className="bg-white rounded p-2">{libelles[c]} · {date(s[c]!)}</span>)}</div>}
    {ouvert && <fieldset className="min-w-0 mt-3 pt-3 border-t" disabled={busy}>
      <legend className="sr-only">Dates du suivi vendeur</legend>
      <div className="grid lg:grid-cols-2 gap-3">
        {champs.map(c=><div key={c} className="min-w-0">
          <label htmlFor={c+lead.id} className="block text-sm font-medium mb-1">{libelles[c]}</label>
          <div className="flex flex-wrap items-center gap-1">
            <input id={c+lead.id} data-testid={'date-'+c} type="datetime-local" className="input min-w-0 max-w-full flex-auto !w-44 min-h-11" value={dates[c]?locale(dates[c]!):''}
              onChange={e=>definir(c,e.target.value?new Date(e.target.value).toISOString():undefined)} />
            {c!=='rdv' && c!=='prochaine' && <button className="text-sm underline min-h-11 px-2" type="button" data-testid={'fait-'+c} onClick={()=>definir(c,new Date().toISOString())}>Maintenant</button>}
            {dates[c] && <button className="text-sm underline min-h-11 px-2" type="button" aria-label={'Effacer '+libelles[c]} onClick={()=>definir(c)}>Effacer</button>}
          </div>
        </div>)}
      </div>
      <p className="text-xs mt-3 leading-relaxed">Indiquez les visites réellement effectuées. Une relance à 48 h est proposée après la remise de l’avis. Modifiez cette date ou effacez-la pour annuler le rappel. Aucun message ne sera envoyé.</p>
      {erreur && <p role="alert" className="text-red-800 text-sm mt-2">{erreur}</p>}
      <button type="button" disabled={!modifie || busy} className="mt-3 min-h-11 bg-[#1f3b2c] text-white rounded px-4 disabled:opacity-50" onClick={enregistrer} data-testid="enregistrer-suivi">{busy?'Enregistrement…':'Enregistrer le suivi'}</button>
    </fieldset>}
  </div>;
}
