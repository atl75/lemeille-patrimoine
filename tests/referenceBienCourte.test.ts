import { createPropertyReader, findProperty } from '../lib/propertyData.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceBienCourte, nouvelIdBien } from '../lib/referenceBienCourte.ts';

test('référence de cinq caractères lisibles, stable et indépendante des données métier', () => {
  for (const id of ['brkb5kdix', 'behl4br01', 'b24496766d1acc820b482fa45']) {
    assert.match(referenceBienCourte(id), /^[0-9A-HJKMNP-TV-Z]{5}$/);
    assert.equal(referenceBienCourte(id), referenceBienCourte(id));
  }
  assert.equal(referenceBienCourte(null), '');
  assert.equal(referenceBienCourte(''), '');
});

test('une référence déjà utilisée est refusée sans modifier les anciens identifiants', () => {
  const ids = ['brkb5kdix'];
  let calls = 0;
  assert.equal(nouvelIdBien(ids, () => ++calls === 1 ? 'brkb5kdix' : 'behl4br01'), 'behl4br01');
  assert.deepEqual(ids, ['brkb5kdix']);
  assert.throws(() => nouvelIdBien(ids, () => 'brkb5kdix'), /unique/);
});

test('les adresses déjà partagées et les références courtes correspondent au même bien', async () => {
  const bien = { id: 'brkb5kdix', visible: true };
  const rows = [bien, { id: 'behl4br01', visible: false }];
  assert.equal(referenceBienCourte(bien.id), '2B0X9');
  assert.equal(referenceBienCourte('2b0x9'), '2B0X9');
  assert.equal(findProperty(rows, '2b0x9'), bien);
  assert.equal(findProperty(rows, bien.id), bien);
  assert.equal(findProperty(rows, 'ABCDEF12'), null);
  const reader = createPropertyReader(async () => rows);
  assert.equal(await reader.byId(referenceBienCourte(rows[1].id)), null);
  assert.equal((await reader.byId('2B0X9'))?.id, bien.id);
});

test('une référence ambiguë ne doit jamais rediriger vers un autre bien', () => {
  assert.equal(findProperty([{ id: 'brkb5kdix' }, { id: '2b0x9' }], '2B0X9'), null);
  assert.throws(() => nouvelIdBien(['2B0X9'], () => 'brkb5kdix'), /unique/);
});
