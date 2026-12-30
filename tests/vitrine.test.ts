import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bilanPublic, libelleVentes, reportagePublic } from '../lib/vitrine.ts';

const chemin = 'https://res.cloudinary.com/wdigf6v9/image/upload/v1/lemeille-patrimoine/properties/';
const maison = {
  id: 'bad3f95fdf65a2884db1887e4', city: 'Mont-Saint-Aignan',
  images: ['glqamwweh9i39kfnbjgf', 'nqbjcbdpkpb3iz0zxaxk', 'rdy3tuqa6hrljvgecnvr'].map(n => chemin + n + '.jpg'),
};
test('bilan public : exclut les biens privés et sépare les compromis des ventes', () => {
  assert.deepEqual(bilanPublic([{status:'SOLD'}, {sold:true}, {sold:true, status:'UNDER_OFFER'}, {visible:false,sold:true}, {unlisted:true,status:'SOLD'}, {status:'AVAILABLE'}]), {vendus:2,compromis:1});
  assert.equal(libelleVentes(0), '0 biens vendus');
  assert.equal(libelleVentes(1), '1 bien vendu');
});
test('reportage : protège les annonces masquées et les photos retirées', () => {
  for(const mod of [{visible:false}, {unlisted:true}, {id:'autre'}, {images:maison.images.slice(1)}, {images:undefined}]) {
    assert.equal(reportagePublic([{...maison,...mod}]), null);
  }
});
test('reportage : ordre éditorial indépendant de la galerie et respect du filigrane', () => {
  assert.equal(reportagePublic([maison])?.[0].src, maison.images[1]);
  const photos = reportagePublic([{ ...maison, photoWatermark:true }]);
  assert.equal(photos?.length,3);
  assert.ok(photos?.every(p => p.src.includes('filigrane-v1')));
});
test('aucun plancher artificiel ni délai obsolète dans les références publiques', () => {
  for (const path of ['components/BandeauReassurance.tsx', 'app/vendre/page.tsx', 'app/references/page.tsx']) {
    const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /50\+|\b3\s*j(?:ours?)?\b/i);
  }
});
