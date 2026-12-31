import test from 'node:test';
import assert from 'node:assert/strict';
import {annonceMail,compterDemandes,confirmerGroupe,groupesPortails,rapprocher} from '../lib/demandesPortails.ts';
import {parseLeadEmail} from '../lib/leadParsers.ts';

const p={id:'BIEN',city:'Ville-sur-Mer',price:135000,rooms:3,surface:61.5,type:'APPARTEMENT',title:'Appartement lumineux avec balcon — Quartier des fleurs'};
const mail={id:'id',date:'',subject:'Un acquéreur est intéressé par un de vos biens',from:'exemple@lead.seloger.com',replyTo:'Test <test@example.org>',
  text:'135 000 € VILLE-SUR-MER , 99999 Appartement • 3 pièces • 61,5 m² Ref. de l’annonce : 123456789'};
const l={id:'L',role:'ACHETEUR',source:'seloger',topic:'SeLoger — '+mail.text.split(' Ref.')[0]+' — Réf. 123456789',emailMessageId:'A'};

test('SeLoger : décimales, espaces insécables, référence du portail',()=>{
  const parsed=parseLeadEmail(mail);
  assert.equal(parsed?.annonceMail?.ref,'123456789');
  assert.equal(rapprocher({...l,...parsed},[p]).id,p.id);
});
test('aucune affectation sur prix seul, vente archivée, location ou homonymie',()=>{
  for(const candidat of [{...p,city:'Ailleurs'},{...p,sold:true},{...p,visible:false},{...p,rooms:4},{...p,type:'MAISON'}])
    assert.equal(rapprocher(l,[candidat]).id,undefined);
  assert.equal(rapprocher(l,[p,{...p,id:'B'}]).id,undefined);
  assert.equal(rapprocher({...l,topic:l.topic.replace('€','€/mois')},[p]).id,undefined);
  assert.equal(rapprocher({...l,role:'VENDEUR'},[p]).id,undefined);
});
test('une demande historique peut concerner un compromis sans remettre le bien en vente',()=>{
  assert.equal(rapprocher(l,[{...p,status:'UNDER_OFFER'}]).id,p.id);
});
test('changement de prix accepté uniquement si la référence et les caractéristiques sont corroborées',()=>{
  const ancien={...l,topic:l.topic.replace('135','149')};
  const lie={...l,interestPropertyId:p.id};
  assert.equal(rapprocher(ancien,[p]).id,undefined);
  assert.equal(rapprocher(ancien,[p],[lie]).id,p.id);
  assert.equal(rapprocher(ancien,[p],[lie,{...lie,interestPropertyId:'Z'}]).id,undefined);
  assert.equal(rapprocher(ancien,[p],[{...lie,source:'leboncoin'}]).id,undefined);
});
test('Leboncoin : titre complet, prix, numéro et ville de résidence distincte',()=>{
  const m=parseLeadEmail({...mail,from:'exemple@leboncoin.fr',subject:'Nouveau message pour "'+p.title+'" sur leboncoin',text:'Prénom : Test\nE-mail : test@example.org\nVille : Ailleurs\n135000 € Lien : https://www.leboncoin.fr/ad/ventes_immobilieres/1234567890'});
  assert.equal(m?.annonceMail?.ref,'1234567890');
  assert.equal(m?.phone,undefined);
  assert.equal(rapprocher({...l,...m},[p]).id,p.id);
  assert.equal(rapprocher({...l,...m,annonceMail:{...m?.annonceMail,prix:139000}},[p]).id,undefined);
  assert.equal(annonceMail('leboncoin','','https://leboncoin.fr/ad/locations/999999999').location,true);
});
test('publicités, rappels de prolongation et bulletins ne créent pas de prospects',()=>{
  for(const from of ['offres@leboncoin.fr','infos@seloger.com']){
    assert.equal(parseLeadEmail({...mail,from,subject:'Renouvelez votre annonce',text:'Votre annonce arrive à expiration.'}),null);
  }
});
test('les intérêts existants ou effacés manuellement sont conservés',()=>{
  for(const interestPropertyId of ['autre',null])assert.equal(rapprocher({...l,interestPropertyId},[p]).id,undefined);
});
test('comptage par message et confirmation atomique du groupe sans perte de doublons',()=>{
  const lignes=[l,{...l,id:'bis'},{...l,id:'autre',emailMessageId:'B'}].map(x=>({...x}));
  const groupes=groupesPortails(lignes,[p]);
  assert.equal(groupes.length,1);assert.equal(groupes[0].messages,2);
  assert.equal(confirmerGroupe(lignes,[p],['bis'],p.id),false);
  assert.equal(confirmerGroupe(lignes,[p],groupes[0].ids,p.id),true);
  assert.equal(lignes.length,3);assert.deepEqual(compterDemandes(lignes),{parBien:[{id:'BIEN',total:2}],sansLien:0});
  assert.equal(confirmerGroupe(lignes,[p],groupes[0].ids,p.id),false);
});
