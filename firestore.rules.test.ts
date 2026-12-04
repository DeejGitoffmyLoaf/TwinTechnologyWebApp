import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules enforces global default deny', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules restricts portalViews listing and enforces token length', () => {
  assert.match(rulesText, /match \/portalViews\/\{portalToken\}[\s\S]*allow list: if false;/);
  assert.match(rulesText, /function isValidPortalToken\(token\)[\s\S]*token\.size\(\) >= 24/);
});

test('firestore.rules enforces review routing invariant on create', () => {
  assert.match(rulesText, /incoming\(\)\.rating >= 4 && incoming\(\)\.status == 'PENDING'/);
  assert.match(rulesText, /incoming\(\)\.rating <= 3 && incoming\(\)\.status == 'PRIVATE_ESCALATION'/);
});

test('firestore.rules protects admin-only CRM collections and allows lat/lng/reviewSubmitted/thumbnailUrl', () => {
  assert.match(rulesText, /match \/clients\/\{clientId\}[\s\S]*allow get: if isValidId\(clientId\) && isAdmin\(\);/);
  assert.match(rulesText, /'lat', 'lng'/);
  assert.match(rulesText, /'reviewSubmitted'/);
  assert.match(rulesText, /'thumbnailUrl'/);
});
