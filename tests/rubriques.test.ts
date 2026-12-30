import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contactInvestisseur, rubriques } from '../lib/rubriques.ts';

test('la transaction reste en premier, les outils fiscaux sont dans les programmes', () => {
  const [vente, investissement] = rubriques;
  assert.deepEqual(vente.liens.map(l => l.href), ['/vendre', '/immobilier', '/financement']);
  assert.deepEqual(investissement.liens.map(l => l.href), ['/programmes', '/programmes#dispositifs', '/programmes#simulateur']);
  const page = readFileSync(new URL('../app/programmes/(liste)/page.tsx', import.meta.url), 'utf8');
  for (const lien of investissement.liens.slice(1)) assert.ok(page.includes('id="' + lien.href.split('#')[1] + '"'));
});

test('la prise de contact conserve le sujet CRM et les références uniquement pour un programme', () => {
  for (const path of ['/', '/vendre', '/immobilier', '/programmes-anciens', '/admin/programmes']) {
    assert.equal(contactInvestisseur(path), null);
  }
  assert.equal(contactInvestisseur('/programmes'), '/contact?topic=D%C3%A9fiscalisation#form');
  assert.equal(contactInvestisseur('/programmes/rouen/'),'/contact?topic=D%C3%A9fiscalisation&programme=rouen#form');
  assert.equal(contactInvestisseur('/programmes/rouen/lots/A%201'), '/contact?topic=D%C3%A9fiscalisation&programme=rouen&lot=A+1#form');
  assert.equal(contactInvestisseur('/programmes/%ZZ'), contactInvestisseur('/programmes'));
});
