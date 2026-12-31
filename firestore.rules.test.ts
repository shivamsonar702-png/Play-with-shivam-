import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

// Static contract checks aligned with security_spec.md Dirty Dozen invariants
const rules = readFileSync('firestore.rules', 'utf8');

test('rules enforce global default-deny safety net', () => {
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('rules lock down /users/{userId} strictly to verified owner with no list access', () => {
  assert.match(rules, /allow get: if isSignedIn\(\) && isValidId\(userId\) && isOwner\(userId\);/);
  assert.match(rules, /allow list: if false;/);
  assert.match(rules, /allow create: if isVerified\(\)/);
  assert.match(rules, /allow update: if isVerified\(\)/);
  assert.match(rules, /allow delete: if isVerified\(\)/);
});

test('rules validate schema, immutability, timestamps, and array bounds', () => {
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rules, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /isBoundedStringList\(data\.poemsCompleted, 20\)/);
  assert.match(rules, /isBoundedStringList\(data\.unlockedStickers, 24\)/);
});

test('rules guard against shadow updates and unverified writes', () => {
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /data\.childName\.size\(\) <= 24/);
});
