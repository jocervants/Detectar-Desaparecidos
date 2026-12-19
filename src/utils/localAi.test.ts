import test from 'node:test';
import assert from 'node:assert/strict';
import {
  answerFamilyQuestionLocal,
  analyzeDocumentLocal,
  parseCsvRecordsLocal,
} from './localAi';

test('answerFamilyQuestionLocal matches key humanitarian topics without network calls', () => {
  const docs = answerFamilyQuestionLocal('¿Qué documentos necesito reunir para un reporte?');
  assert.equal(docs.matchedTopic, 'Documentos útiles para iniciar un reporte oficial');
  assert.ok(docs.reply.includes('72 horas'));

  const sat = answerFamilyQuestionLocal('¿Una imagen Sentinel-2 puede detectar fosas clandestinas?');
  assert.equal(sat.matchedTopic, 'Qué puede y qué no puede hacer Sentinel-2');
  assert.ok(sat.reply.includes('no permiten confirmar'));

  const privacy = answerFamilyQuestionLocal('Mi telefono es 8112345678, que hago?');
  assert.ok(privacy.reply.includes('Aviso de privacidad local'));
});

test('analyzeDocumentLocal extracts name, dates, state, municipality, and detects inconsistencies', () => {
  const sample = `Ficha informativa de ejemplo. El día 14 de marzo de 2025 se reportó la no localización de Ma. Elena Garcia Morales en el municipio de Monterrey, Nuevo León. Una nota posterior cita la fecha 15 de marzo de 2025 con el nombre María Elena Garza Morales. Contacto 8112345678.`;

  const res = analyzeDocumentLocal(sample);
  assert.ok(res.nombreReferencia.includes('Elena'));
  assert.ok(res.fechaReferencia.includes('14 de marzo de 2025'));
  assert.ok(res.fechaReferencia.includes('15 de marzo de 2025'));
  assert.equal(res.entidadMunicipio, 'Monterrey, Nuevo León');
  assert.ok(res.inconsistencias.length >= 2);
  assert.ok(res.datosFaltantes.some((d) => d.includes('folio')));
  assert.ok(res.alertasPrivacidad.length >= 1);
});

test('parseCsvRecordsLocal parses local CSV rows and skips header', () => {
  const csv = `Nombre,Fecha,Estado,Municipio\nAna Sofía Ruiz,2025-02-01,Nuevo León,Guadalupe\nLuis Pérez,2025-02-03,Coahuila,Saltillo`;
  const rows = parseCsvRecordsLocal(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].fullName, 'Ana Sofía Ruiz');
  assert.equal(rows[0].state, 'Nuevo León');
  assert.equal(rows[1].municipality, 'Saltillo');
});
