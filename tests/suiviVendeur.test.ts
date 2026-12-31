import test from 'node:test';
import assert from 'node:assert/strict';
import {actionVendeur, bilanVendeurs, validerDates} from '../lib/suiviVendeur.ts';
import {needsFollowUp, type Lead} from '../lib/typesLead.ts';
import {preparerLead} from '../lib/leadIntake.ts';

const now=Date.parse('2026-03-29T12:00:00Z');
const h=3600000;
const iso=(delta:number)=>new Date(now+h*delta).toISOString();
const l:Lead={id:'a',email:'',role:'VENDEUR',createdAt:iso(-24),status:'new',lastActivityAt:iso(0)};
const action=(x:Partial<Lead>)=>actionVendeur({...l,...x},[],now);
const p={id:'P',sellerLeadIds:['a','b']};
const m={id:'M',propertyId:'P',mandateSignStatus:'SIGNED'};
test('vendeurs : dès 24 h et à 48 h depuis la demande, même après modification',()=>{
  assert.equal(action({createdAt:iso(-23)})?.niveau,'prevu');
  assert.equal(action({})?.niveau,'urgent');
  assert.equal(action({createdAt:iso(-48)})?.niveau,'retard');
  assert.equal(needsFollowUp({...l,createdAt:iso(-48)}),true);
});
test('les acheteurs et le patrimoine restent hors du programme vendeur',()=>{
  assert.equal(action({role:'ACHETEUR'}),null);
  assert.equal(action({category:'patrimoine'}),null);
});
test('un rendez-vous ne vaut pas une visite, une estimation ne vaut pas un avis remis',()=>{
  assert.equal(action({status:'contacted',suiviVendeur:{version:1,rdv:iso(-1)}})?.titre,'Confirmer la visite effectuée');
  assert.equal(action({status:'estimation'})?.etape,'Suivi');
  assert.equal(action({suiviVendeur:{version:1,visite:iso(-24)}})?.niveau,'retard');
  assert.equal(action({suiviVendeur:{version:1,visite:iso(-1)}})?.limite,now+23*h);
});
test('relance ajustable après avis, sans répétition après réalisation',()=>{
  const suiviVendeur={version:2,visite:iso(-24),avis:iso(-10)};
  assert.equal(action({suiviVendeur:{...suiviVendeur,prochaine:iso(1)}})?.niveau,'jour');
  assert.equal(action({suiviVendeur:{...suiviVendeur,prochaine:iso(-1)}})?.niveau,'retard');
  assert.equal(action({suiviVendeur:{...suiviVendeur,relance:iso(-1)}}),null);
});
test('les fermetures et mandats déclarés arrêtent les rappels sans simuler une signature',()=>{
  const leads=['closed','mandate'].map((status,i)=>({...l,status,id:String(i)}));
  const b=bilanVendeurs(leads,[],[],now);
  assert.equal(b.resume.jour,0);assert.equal(b.resume.signes,0);
});
test('un mandat signé et un bien vendu sont dédupliqués entre deux propriétaires',()=>{
  const leads=[l,{...l,id:'b'}];
  const b=bilanVendeurs(leads,[{...p,status:'SOLD'}],[m,m,{...m,id:'autre',propertyId:'inconnu'}],now);
  assert.equal(b.resume.signes,1);assert.equal(b.resume.ventes,1);assert.equal(b.resume.jour,0);
  assert.equal(bilanVendeurs(leads,[p],[m],now).resume.jour,0);
});
test('signature partielle et second projet ouvert restent à traiter',()=>{
  assert.equal(bilanVendeurs([l],[p],[{...m,mandateSignStatus:'PENDING'}],now).resume.jour,1);
  assert.equal(bilanVendeurs([l],[p,{...p,id:'autre'}],[m],now).resume.jour,1);
});
test('les actions programmées restent en heure de Paris, y compris au changement d’heure',()=>{
  const t={id:'t',description:'Revoir le dossier',dueDate:'2026-03-29T14:00',type:'call' as const,createdAt:iso(-1),completed:false};
  assert.equal(action({status:'mandate',actions:[t]})?.limite,now);
  assert.equal(action({status:'mandate',actions:[{...t,completed:true}]}),null);
});
test('validation chronologique et dates saisies',()=>{
  for(const d of [{avis:iso(0)},{visite:iso(1)},{visite:iso(0),avis:iso(-1)},{appel:'abc'},{signe:true},{relance:iso(-1)},{appel:iso(0),prochaine:iso(-1)}])
    assert.throws(()=>validerDates(d,now));
  const dates={appel:iso(-24),visite:iso(-2),avis:iso(0),prochaine:iso(48)};
  assert.deepEqual(validerDates(dates,now),dates);
});
test('aucune injection de jalons depuis une nouvelle demande',()=>{
  const payload={topic:'Vendre',consent:true,phone:'0600000000',suiviVendeur:{version:1,visite:iso(0)}};
  for(const admin of [true,false]) assert.equal(preparerLead(payload,admin,'a',iso(0)).suiviVendeur,undefined);
});
test('origine du vendeur : séparer les fiches des mandats et ignorer les textes libres',()=>{
  const leads=[{...l,meta:{origine:'Flyer vendeurs'}},{...l,id:'b',meta:{origine:'Saisie privée'}}];
  const b=bilanVendeurs(leads,[p],[m],now);
  assert.equal(b.resume.signes,1);
  assert.deepEqual(b.resume.origines.map(o=>[o.origine,o.avecMandat]),[['Flyer vendeurs',1],['Autre origine',1]]);
});
