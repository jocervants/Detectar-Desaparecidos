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
  assert.ok(paths.includes('/users/{userId}'));
  assert.ok(paths.includes('/users/{userId}/checklistDrafts/{draftId}'));
  assert.ok(paths.includes('/users/{userId}/documentAnalyses/{analysisId}'));

  assert.ok(rulesContent.includes('match /users/{userId}'));
  assert.ok(rulesContent.includes('match /checklistDrafts/{draftId}'));
  assert.ok(rulesContent.includes('match /documentAnalyses/{analysisId}'));
});

test('firestore.rules enforces verified email, owner checks, parent Master Gate, and server timestamps', () => {
  assert.ok(rulesContent.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesContent.includes('hasValidParentProfile(userId)'));
  assert.ok(rulesContent.includes('incoming().createdAt == request.time'));
  assert.ok(rulesContent.includes('incoming().updatedAt == request.time'));
  assert.ok(rulesContent.includes('resource.data.ownerId == request.auth.uid'));
  assert.ok(rulesContent.includes('isValidChecklistDraft(incoming())'));
  assert.ok(rulesContent.includes('isValidUserProfile(incoming())'));
  assert.ok(rulesContent.includes('isValidDocumentAnalysis(incoming())'));
});

test('firestore.rules guards Dirty Dozen attack surfaces (shadow fields, unbounded arrays, terminal state)', () => {
  // Shadow fields guard
  assert.ok(rulesContent.includes('hasAll(') && rulesContent.includes('hasOnly('));
  // Terminal state lock
  assert.ok(rulesContent.includes("existing().status == 'active'"));
  // Immutable fields
  assert.ok(rulesContent.includes('incoming().folio == existing().folio'));
  assert.ok(rulesContent.includes('incoming().ownerId == existing().ownerId'));
  assert.ok(rulesContent.includes('incoming().createdAt == existing().createdAt'));
  // Bounded array guard
  assert.ok(rulesContent.includes('items.size() <= 6'));
  // ID poisoning guard
  assert.ok(rulesContent.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  // Synced regex patterns from blueprint
  const folioPattern = blueprint.entities.ChecklistDraft.properties.folio.pattern;
  assert.ok(rulesContent.includes(folioPattern));
});
