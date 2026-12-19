import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeText,
  calculateDuplicateSimilarity,
  findPotentialDuplicates,
  detectSensitiveDataWarnings,
  validateChecklistInput,
  computeAggregateSummary,
} from './faroLogic';
import { MEXICO_STATES, SYNTHETIC_RECORDS } from '../data/faroData';

test('normalizeText removes accents, expands common Spanish abbreviations, and cleans punctuation', () => {
  assert.equal(normalizeText('Ma. Elena García-Morales'), 'maria elena garcia morales');
  assert.equal(normalizeText('José  A.  Treviño López'), 'jose a trevino lopez');
});

test('calculateDuplicateSimilarity detects orthographic variants across names and states', () => {
  const result = calculateDuplicateSimilarity(
    {
      fullName: 'Ma. Elena Garcia Morales',
      state: 'Nuevo León',
      reportDate: '2025-03-14',
    },
    SYNTHETIC_RECORDS[0]
  );

  assert.ok(result.score >= 85, `Expected high score >= 85, got ${result.score}`);
  assert.equal(result.level, 'Alta');
  assert.ok(result.reasons.some((r) => r.includes('Nuevo León')));
});

test('findPotentialDuplicates ranks closest matches first and filters empty queries', () => {
  assert.deepEqual(findPotentialDuplicates({ fullName: '   ' }, SYNTHETIC_RECORDS), []);

  const matches = findPotentialDuplicates(
    { fullName: 'Maria Elena Garza', state: 'Nuevo León' },
    SYNTHETIC_RECORDS
  );
  assert.ok(matches.length >= 2);
  assert.equal(matches[0].record.id, 'DEMO-NL-014');
  assert.ok(matches[0].score >= matches[1].score);
});

test('detectSensitiveDataWarnings flags GPS coordinates, phone numbers, and emails', () => {
  assert.equal(detectSensitiveDataWarnings('Notas generales sobre actas y documentos').length, 0);
  const warnings = detectSensitiveDataWarnings(
    'Ubicación aproximada 25.6866, -100.3161 llamar al 8112345678 o test@example.org'
  );
  assert.equal(warnings.length, 3);
});

test('validateChecklistInput rejects missing required fields and passes complete drafts', () => {
  const invalid = validateChecklistInput({
    aliasTitle: '',
    state: '',
    municipality: '',
    approximateDate: '',
    documentsReady: [],
    notes: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.aliasTitle);
  assert.ok(invalid.errors.state);
  assert.ok(invalid.errors.municipality);
  assert.ok(invalid.errors.approximateDate);

  const valid = validateChecklistInput({
    aliasTitle: 'Preparación carpeta familiar NL',
    state: 'Nuevo León',
    municipality: 'Monterrey',
    approximateDate: '2026-04-10',
    documentsReady: ['Identificación oficial'],
    notes: 'Reunir fotografías recientes y comprobante de reporte inicial.',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.privacyWarnings.length, 0);
});

test('computeAggregateSummary aggregates all 32 states and filters by region accurately', () => {
  const all = computeAggregateSummary(MEXICO_STATES, 'Todas');
  assert.equal(all.count, 32);
  assert.equal(all.pilotCount, 1);

  const norte = computeAggregateSummary(MEXICO_STATES, 'Norte');
  assert.ok(norte.count >= 8);
  assert.ok(norte.filtered.every((s) => s.region === 'Norte'));
});
