import { test } from 'node:test';
import assert from 'node:assert/strict';
import { longestStreak, monthly, languageShares, grid, yearsSince } from '../scripts/data.mjs';

const days = (...counts) => counts.map((n, i) => ({ date: `2026-01-${String(i + 1).padStart(2, '0')}`, contributionCount: n }));

test('longestStreak finds the longest run, not only the latest', () => {
  assert.equal(longestStreak(days(1, 1, 1, 0, 1, 0)), 3);
  assert.equal(longestStreak(days(0, 0)), 0);
});

test('monthly keeps the last 12 months', () => {
  const d = [];
  for (let m = 0; m < 13; m++) d.push({ date: new Date(Date.UTC(2025, m, 15)).toISOString().slice(0, 10), contributionCount: m });
  assert.deepEqual(monthly(d), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
});

test('languageShares hides languages and adds up to 100', () => {
  const repos = [{ languages: { HTML: 900, TypeScript: 50, Go: 25, Python: 15, Shell: 5, Vue: 5 } }];
  const shares = languageShares(repos, ['HTML']);
  assert.deepEqual(shares.map((s) => s.name), ['TypeScript', 'Go', 'Python', 'Other']);
  assert.equal(shares.reduce((a, s) => a + s.percent, 0), 100);
});

test('grid lights only the cells of the word', () => {
  const cells = grid('I', 5, 0);
  assert.equal(cells.length, 35);
  assert.equal(cells.filter(Boolean).length, 5 + 1 + 1 + 1 + 5);
  assert.ok(cells.slice(0, 5).every((on) => !on));
});

test('yearsSince counts whole years', () => {
  assert.equal(yearsSince('2019-03-31T00:00:00Z', new Date('2026-12-22')), 7);
  assert.equal(yearsSince('2019-03-31T00:00:00Z', new Date('2026-03-30')), 6);
});
