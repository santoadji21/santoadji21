import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as draw from '../scripts/render.mjs';

const t = draw.themes.dark;

test('hero and contributions animate, with a reduced-motion fallback', () => {
  const hero = draw.hero(t, { word: 'HI', name: 'A', intro: 'B' });
  const bars = draw.contributions(t, { total: 1, months: Array(12).fill(1) });
  for (const svg of [hero, bars]) {
    assert.match(svg, /@keyframes/);
    assert.match(svg, /prefers-reduced-motion/);
  }
  assert.equal((bars.match(/class="bar"/g) ?? []).length, 12);
});

test('stat tiles stay still', () => {
  assert.doesNotMatch(draw.stat(t, 1, 'x'), /@keyframes/);
});
