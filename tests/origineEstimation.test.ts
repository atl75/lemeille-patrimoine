import test from 'node:test';
import assert from 'node:assert/strict';
import { origineEstimation } from '../lib/origineEstimation.ts';
import { preparerLead } from '../lib/leadIntake.ts';

test('origine des estimations : seuls les liens identifiés ont un libellé', () => {
  assert.equal(origineEstimation('?utm_source=google&utm_medium=cpc&utm_campaign=estimation_msa&gclid=ignore'), 'Annonce Google · Mont-Saint-Aignan');
  assert.equal(origineEstimation('?utm_source=quartier&utm_medium=qr&utm_campaign=estimation_msa'), 'Carte de quartier · Mont-Saint-Aignan');
  assert.equal(origineEstimation('?utm_source=google&utm_medium=organic&utm_campaign=fiche_etablissement'), 'Fiche établissement Google');
  assert.equal(origineEstimation('?utm_source=google&utm_medium=organic&utm_campaign=estimation_msa'), undefined);
});

test('une demande accepte une origine connue ou absente, jamais du texte arbitraire', () => {
  const body = {source:'estimation-immobilier', consent:true, phone:'0600000000', meta:{property:{city:'Ville test',surface:50}}};
  const prepare = (origine?:string) => preparerLead({...body, meta:{...body.meta, origine}},false,'test','2026-11-30');
  assert.equal(prepare().meta.origine,undefined);
  assert.equal(prepare('Flyer vendeurs').meta.origine,'Flyer vendeurs');
  assert.equal(prepare('Annonce Google · Mont-Saint-Aignan').meta.origine,'Annonce Google · Mont-Saint-Aignan');
  assert.throws(()=>prepare('autre'));
});

test('QR imprimé sans campagne, sans confondre les autres sources', () => {
  const qr = new URL('https://lemeillepatrimoine.com/vendre?utm_source=flyer&utm_medium=qr#estimation');
  assert.equal(origineEstimation(qr.search), 'Flyer vendeurs');
  assert.equal(origineEstimation('?utm_source=flyer&utm_medium=email'), undefined);
  assert.equal(origineEstimation('?utm_medium=qr'), undefined);
  assert.equal(origineEstimation(qr.search + '&utm_campaign=autre'), undefined);
});
