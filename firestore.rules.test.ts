import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.ok(rulesContent.includes("rules_version = '2';"));
  assert.ok(rulesContent.includes('match /{document=**}'));
  assert.ok(rulesContent.includes('allow read, write: if false;'));
});

test('firestore.rules covers every collection path declared in firebase-blueprint.json', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.equal(paths.length, 6);
  for (const required of [
    'match /users/{userId}',
    'match /checklistDrafts/{draftId}',
    'match /documentAnalyses/{analysisId}',
    'match /normalizedPersons/{personId}',
    'match /duplicateReviews/{reviewId}',
    'match /protectedTips/{tipId}',
  ]) {
    assert.ok(rulesContent.includes(required), `Missing match block: ${required}`);
  }
});

test('firestore.rules keeps protectedTips strictly private (never public read/list)', () => {
  const tipBlock = rulesContent.split('match /protectedTips/{tipId}')[1] ?? '';
  assert.ok(tipBlock.includes('allow get: if isOwner(userId)'));
  assert.ok(tipBlock.includes('allow list: if isOwner(userId)'));
  assert.ok(!tipBlock.includes('if true'));
  assert.ok(tipBlock.includes("existing().verificationStatus == 'pendiente_canalizacion'"));
});

test('firestore.rules enforces verified email, Master Gate, immutable fields, and blueprint regexes', () => {
  assert.ok(rulesContent.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesContent.includes('hasValidParentProfile(userId)'));
  assert.ok(rulesContent.includes('data.recordAId != data.recordBId'));
  assert.ok(rulesContent.includes('incoming().recordAId == existing().recordAId'));
  assert.ok(rulesContent.includes('incoming().recordBId == existing().recordBId'));
  assert.ok(rulesContent.includes("existing().decision == 'pendiente'"));
  assert.ok(rulesContent.includes(blueprint.entities.ProtectedTip.properties.referenceCode.pattern));
  assert.ok(rulesContent.includes(blueprint.entities.ChecklistDraft.properties.folio.pattern));
});
