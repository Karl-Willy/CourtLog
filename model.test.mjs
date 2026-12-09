import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXAMPLES, skillSessions, summary, updateSession, validSession } from './model.mjs';

const example = {id:'one', date:'2026-02-24', skill:'smash', attempted: 20, landed: 10, note:'Use a split step.'};

test('valid data including a zero-hit drill', () => {
  assert.equal(validSession(example), true);
  assert.equal(validSession({...example, landed:0}), true);
  assert.ok(EXAMPLES.every(validSession));
});

test('reject impossible counts, unknown skills and invalid dates', () => {
  for (const invalid of [{landed:21}, {attempted:0}, {attempted:1.2}, {landed:-1},
    {skill:'toString'}, {date:'2026-02-30'}, {date:'not a date'}, {note:'a'.repeat(161)}]) {
    assert.equal(validSession({...example,...invalid}), false);
  }
});

test('session rate is weighted by attempts, not an average of percentages', () => {
  assert.deepEqual(summary([{attempted:10,landed:10},{attempted:30,landed:10}]), {count:2,attempted:40,rate:50});
  assert.deepEqual(summary([]), {count:0,attempted:0,rate:null});
});

test('skill filter sorts newest first without changing the original list', () => {
  const collection = [example,{...example,date:'2026-02-26'},{...example,skill:'lob'}];
  assert.deepEqual(skillSessions(collection,'smash').map(s => s.date), ['2026-02-26','2026-02-24']);
  assert.equal(collection[0].date, '2026-02-24');
});

test('editing keeps the ID and updates one record without mutating the original', () => {
  const original = {id: 'drill', date: '2026-06-12', skill: 'smash', attempted: 20, landed: 12, note: ''};
  const sessions = [original];
  const next = updateSession(sessions, 'drill', {id: 'wrong-id', landed: 15, note: 'Earlier contact'});
  assert.deepEqual(next, [{...original, landed: 15, note: 'Earlier contact'}]);
  assert.equal(original.landed, 12);
  assert.equal(updateSession(sessions, 'missing', {landed: 15}), sessions);
  assert.equal(updateSession(sessions, 'drill', {landed: 21}), sessions);
});
