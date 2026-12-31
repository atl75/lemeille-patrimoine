'use client';
import { useState,useEffect } from 'react';
import { compterDemandes, groupesPortails } from '@/lib/demandesPortails';
import { referenceBienCourte } from '@/lib/referenceBienCourte';
import { propertyLabel } from '@/lib/propertyLabel';
import type {Lead} from '@/lib/typesLead';
import type {Bien} from '@/lib/typesBien';
import MiniatureBien from './MiniatureBien';

export function useDemandes() {
  const [bilan,setBilan]=useState<ReturnType<typeof compterDemandes>|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    let actif=true;
    fetch('/api/demandes-portails',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(b=>{if(actif)setBilan(b);}).catch(()=>{if(actif)setError(true);});
    return ()=>{actif=false;};
  },[]);
  return {bilan,error};
}

export function AccesDemandes(){
  const {bilan,error}=useDemandes();
  return <section className="card mb-5 flex flex-wrap justify-between items-center gap-3 p-5">
    <div><h2 className="luxe text-xl">Leboncoin et SeLoger</h2>
      <p className="text-sm mt-1">{error?'Demandes indisponibles':bilan?
        'Messages rattachés · '+bilan.parBien.reduce((n,x)=>n+x.total,0)+'   /   À vérifier · '+bilan.sansLien:'Chargement…'}</p></div>
    <a className="btn btn-luxe min-h-11" href="/admin/crm/acheteurs?portail=attente">Vérifier les demandes</a>
  </section>;
}

type Groupe=ReturnType<typeof groupesPortails>[number];
function Choix({g,biens,reload,contacts}:{g:Groupe;biens:Bien[];reload:()=>void;contacts:Lead[]}){
  const [id,setId]=useState(g.propositions.length===1?g.propositions[0]:'');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const p=biens.find(b=>b.id===id);
  async function relier(){
    if(!p || !window.confirm('Rattacher '+g.messages+' message(s) à '+referenceBienCourte(p.id)+' · '+p.title+' ? Aucun envoi au client.'))return;
    setBusy(true);
    try {
      const r=await fetch('/api/demandes-portails',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:g.ids,bien:p.id})});
      if(!r.ok){setError((await r.json()).error || 'Impossible de rattacher les demandes.');return;}
      reload();
    }catch{setError('Enregistrement non confirmé. Rechargez la page.');}
    finally{setBusy(false);}
  }
  return <div className="py-4 grid md:grid-cols-2 gap-3 text-sm">
    <div className="min-w-0 break-words"><strong>{g.source==='seloger'?'SeLoger':'Leboncoin'} {g.ref?' · '+g.ref:''} · {g.messages} message{g.messages>1?'s':''}</strong>
      <p className="mt-1">{g.topic}</p><p className="text-[#805715] mt-1">{g.motif}</p>
      <details className="mt-2">
        <summary className="cursor-pointer py-2 underline">Voir les contacts et les dates</summary>
        {contacts.map(l=><div key={l.id} className="mt-2 border-l-2 pl-3">
          <strong>{[l.firstName,l.lastName].filter(Boolean).join(' ') || l.email || l.phone || 'Contact sans nom'}</strong>
          <p>Importé le {new Date(l.createdAt).toLocaleDateString('fr-FR')}</p>
          {l.message && <p className="my-1 whitespace-pre-line">{l.message}</p>}
          {l.emailMessageId && /^[a-f0-9]{10,28}$/i.test(l.emailMessageId) && <a className="underline inline-block py-2" href={'https://mail.google.com/mail/#all/'+l.emailMessageId} target="_blank" rel="noopener noreferrer">Ouvrir le mail dans Gmail ↗</a>}
        </div>)}
      </details></div>
    <div className="min-w-0">
      <select className="input w-full min-h-11 text-sm" aria-label="Bien à rattacher" value={id} onChange={e=>setId(e.target.value)}>
        <option value="">Choisir un bien</option>
        {[...biens].sort((a,b)=>Number(g.propositions.includes(b.id))-Number(g.propositions.includes(a.id))).map(b=>
          <option value={b.id} key={b.id}>{g.propositions.includes(b.id)?'Suggestion · ':''}{referenceBienCourte(b.id)} · {propertyLabel(b)}</option>)}
      </select>
      {p && <div className="flex flex-wrap gap-3 items-center mt-2">
        <MiniatureBien images={p.images} title={p.title}/>
        <div className="min-w-0 flex-1"><a className="underline break-words" target="_blank" rel="noopener noreferrer" href={'/admin/contenu/biens/'+encodeURIComponent(id)}>{p.title || propertyLabel(p)}</a>
          <button type="button" className="block rounded bg-[#19382b] text-white px-3 min-h-11 mt-2" disabled={busy} onClick={relier}>Rattacher {g.messages>1?'les '+g.messages+' messages':'la demande'}</button>
        </div></div>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>
  </div>;
}

export function DemandesPortails({leads,biens,reload,filtre,setFiltre}:{leads:Lead[];biens:Bien[];reload:()=>void;filtre:string;setFiltre:(s:string)=>void}){
  const [limite,setLimite]=useState(4);
  const compte=compterDemandes(leads);
  const groupes=filtre==='attente'?groupesPortails(leads,biens):[];
  return <section className="card p-4 sm:p-5 mb-4" data-testid="demandes-portails">
    <div className="flex flex-wrap justify-between items-center gap-3">
      <h2 className="luxe text-xl">Demandes par annonce</h2>
      <select className="input text-sm max-w-full !w-full md:!w-96 min-h-11" aria-label="Filtrer par annonce" value={filtre} onChange={e=>setFiltre(e.target.value)}>
        <option value="">Tous les acheteurs</option>
        <option value="attente">À vérifier · {compte.sansLien} message{compte.sansLien!==1?'s':''}</option>
        <option value="leboncoin">Leboncoin</option><option value="seloger">SeLoger</option>
        {compte.parBien.map(g=>{const p=biens.find(b=>b.id===g.id);return <option value={'bien:'+g.id} key={g.id}>{referenceBienCourte(g.id)} · {p?propertyLabel(p):'Bien indisponible'} · {g.total} message(s)</option>})}
      </select>
    </div>
    {filtre!=='attente' && compte.sansLien>0 && <button className="text-sm underline min-h-11 text-left" onClick={()=>setFiltre('attente')}>Vérifier {compte.sansLien===1?'le message':'les '+compte.sansLien+' messages'} sans bien</button>}
    {filtre==='attente' && <>
      <p className="text-sm mt-2">Les messages d’une même annonce sont regroupés. Vérifiez le bien avant de confirmer. Les fiches en double restent conservées.</p>
      <div className="divide-y">{groupes.slice(0,limite).map(g=><Choix key={g.ids.join(',')+g.propositions.join(',')} g={g} biens={biens} reload={reload} contacts={leads.filter(l=>g.ids.includes(l.id))}/>)}</div>
      {groupes.length>limite && <button className="btn min-h-11" onClick={()=>setLimite(n=>n+6)}>Afficher davantage</button>}
      {!groupes.length && <p className="py-3">Toutes les demandes sont rattachées.</p>}
    </>}
  </section>;
}
