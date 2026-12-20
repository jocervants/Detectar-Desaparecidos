import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNormalizedPerson,
  detectDuplicatePairs,
  normalizeDateInput,
  normalizeLocation,
} from './identityLogic';

test('normalizeDateInput handles ISO, DD/MM/YYYY, natural Spanish dates, year-only, and empty', () => {
  assert.deepEqual(normalizeDateInput('2025-03-14'), {
    eventDate: '2025-03-14',
    datePrecision: 'exacta',
  });
  assert.deepEqual(normalizeDateInput('14/03/2025'), {
    eventDate: '2025-03-14',
    datePrecision: 'exacta',
  });
  assert.deepEqual(normalizeDateInput('14 de marzo de 2025'), {
    eventDate: '2025-03-14',
    datePrecision: 'exacta',
  });
  assert.deepEqual(normalizeDateInput('aprox. 2024'), {
    eventDate: '2024-01-01',
    datePrecision: 'aproximada',
  });
  assert.deepEqual(normalizeDateInput(''), {
    eventDate: '',
    datePrecision: 'sin_fecha',
  });
});

test('buildNormalizedPerson creates normalized name, tokens, and canonical location', () => {
  const person = buildNormalizedPerson({
    id: 'p1',
    rawName: 'Ma. Elena García Morales',
    rawDateInput: '14 de marzo de 2025',
    state: 'Nuevo León',
    municipality: 'Monterrey',
    sourceRef: 'Ficha sintética A',
  });

  assert.equal(person.normalizedName, 'maria elena garcia morales');
  assert.equal(person.eventDate, '2025-03-14');
  assert.equal(person.datePrecision, 'exacta');
  assert.equal(person.normalizedLocation, normalizeLocation('Monterrey', 'Nuevo León'));
  assert.ok(person.nameTokens.includes('maria'));
});

test('detectDuplicatePairs links orthographic variants and avoids unrelated pairs', () => {
  const records = [
    buildNormalizedPerson({
      id: 'r1',
      rawName: 'Ma. Elena Garcia Morales',
      rawDateInput: '14/03/2025',
      state: 'Nuevo León',
      municipality: 'Monterrey',
      sourceRef: 'Demo A',
    }),
    buildNormalizedPerson({
      id: 'r2',
      rawName: 'María Elena Garza Morales',
      rawDateInput: '2025-03-15',
      state: 'Nuevo León',
      municipality: 'Monterrey',
      sourceRef: 'Demo B',
    }),
    buildNormalizedPerson({
      id: 'r3',
      rawName: 'Carlos Eduardo Mendoza Ruiz',
      rawDateInput: '2024-08-19',
      state: 'Tamaulipas',
      municipality: 'Reynosa',
      sourceRef: 'Demo C',
    }),
  ];

  const pairs = detectDuplicatePairs(records, 55);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].recordAId, 'r1');
  assert.equal(pairs[0].recordBId, 'r2');
  assert.ok(pairs[0].similarityScore >= 85);
});
