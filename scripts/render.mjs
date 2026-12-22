// Draws each tile as a standalone SVG. Text is converted to paths because
// GitHub shows these as <img>, where web fonts cannot load.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';
import { grid } from './data.mjs';

const require = createRequire(import.meta.url);
const fonts = Object.fromEntries([400, 600, 700].map((weight) => {
  const file = readFileSync(require.resolve(`@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-${weight}-normal.woff`));
  return [weight, opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))];
}));

export const themes = {
  dark: {
    card: '#161B22', inset: '#0D1117', text: '#F0F3F6', muted: '#9198A1', empty: '#242B34', accent: '#5552EA',
    bars: ['#5552EA', '#F0F3F6', '#7D8590', '#3D444D'],
  },
  light: {
    card: '#F3F5F7', inset: '#FFFFFF', text: '#1F2328', muted: '#59636E', empty: '#E1E6EB', accent: '#2F2BA8',
    bars: ['#2F2BA8', '#9391EE', '#59636E', '#C8D1DA'],
  },
};

const PAD = 8; // half the 16px gutter, baked into every tile
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const r = (n) => Math.round(n * 100) / 100;

const options = (tracking) => ({ kerning: true, letterSpacing: tracking });
export const measure = (s, size, weight = 400, tracking = 0) => fonts[weight].getAdvanceWidth(s, size, options(tracking));

export function wrap(s, width, size, weight = 400) {
  const lines = [];
  for (const word of s.split(' ')) {
    const next = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measure(next, size, weight) <= width) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  return lines;
}

// `y` is the baseline.
function text(s, x, y, size, fill, { weight = 400, tracking = 0 } = {}) {
  const d = fonts[weight].getPath(s, x, y, size, options(tracking)).toPathData(2);
  return `<path fill="${fill}" d="${d}"/>`;
}

const rect = (x, y, w, h, radius, fill, extra = '') =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${radius}" fill="${fill}"${extra}/>`;

// One-shot entrances. The static drawing is the finished state, so anything
// that ignores animation still shows the whole tile.
const motion = (name, from, duration) =>
  `<style>.${name}{animation:${name} ${duration}ms cubic-bezier(0.23,1,0.32,1) backwards;transform-box:fill-box}`
  + `@keyframes ${name}{from{${from}}}@keyframes fade{from{opacity:0}}`
  + `@media (prefers-reduced-motion:reduce){.${name}{animation-name:fade;animation-delay:0ms!important}}</style>`;

const delay = (name, ms) => ` class="${name}" style="animation-delay:${ms}ms"`;

function squares(cells, cols, x, y, width, gap, radius, on, off, animate = false) {
  const size = (width - gap * (cols - 1)) / cols;
  const out = cells.map((lit, i) => {
    const column = i % cols;
    const at = [x + column * (size + gap), y + Math.floor(i / cols) * (size + gap), size, size, radius];
    if (!lit) return rect(...at, off);
    if (!animate) return rect(...at, on);
    // The empty square stays underneath until the lit one arrives.
    return rect(...at, off) + rect(...at, on, delay('on', 200 + column * 35));
  });
  return { svg: out.join(''), height: 7 * size + 6 * gap };
}

// A card of w×h inside a tile padded by PAD on every side.
function tile(w, h, label, fill, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 2 * PAD}" height="${h + 2 * PAD}" viewBox="0 0 ${w + 2 * PAD} ${h + 2 * PAD}" role="img" aria-label="${escape(label)}">`
    + `<title>${escape(label)}</title><g transform="translate(${PAD} ${PAD})">${rect(0, 0, w, h, 20, fill)}${body}</g></svg>\n`;
}

export function hero(t, { word, name, intro }) {
  const w = 668, h = 400;
  const start = Math.floor((32 - (word.length * 6 - 1)) / 2);
  const graph = squares(grid(word, 32, start), 32, 32, 32, w - 64, 4, 3, t.accent, t.empty, true);
  const lines = wrap(intro, 520, 19);
  const first = h - 32 - (lines.length - 1) * 28 - 7;
  const body = motion('on', 'opacity:0;transform:scale(0.6)', 240)
    + '<style>.on{transform-origin:center}</style>'
    + graph.svg
    + text(`I’m ${name}`, 32, first - 40, 60, t.text, { weight: 700, tracking: -0.035 })
    + lines.map((line, i) => text(line, 32, first + i * 28, 19, t.muted)).join('');
  return tile(w, h, `I’m ${name}. ${intro}`, t.card, body);
}

export function contributions(t, { total, months }) {
  const w = 212, h = 400, value = total.toLocaleString('en-US');
  const max = Math.max(1, ...months), peak = months.indexOf(Math.max(...months));
  const top = 128, bottom = h - 24, width = (w - 48 - 4 * (months.length - 1)) / months.length;
  const bars = months.map((n, i) => {
    const height = Math.max(4, (n / max) * (bottom - top));
    return rect(24 + i * (width + 4), bottom - height, width, height, 3, '#FFFFFF', (i === peak ? '' : ' fill-opacity="0.38"') + delay('bar', 300 + i * 50));
  }).join('');
  const body = motion('bar', 'opacity:0;transform:scaleY(0.1)', 500)
    + '<style>.bar{transform-origin:bottom}</style>'
    + text(value, 24, 76, 60, '#FFFFFF', { weight: 700, tracking: -0.045 })
    + text('contributions this year', 24, 103, 16, '#FFFFFF', { weight: 600 })
    + bars;
  return tile(w, h, `${value} contributions this year`, t.accent, body);
}

export function stat(t, value, label) {
  const body = text(String(value), 24, 69, 52, t.text, { weight: 700, tracking: -0.035 })
    + text(label, 24, 120, 16, t.muted);
  return tile(212, 150, `${value} ${label}`, t.card, body);
}

export function project(t, p) {
  const w = 288, h = 290;
  const graph = squares(grid(p.letter, 19, 7), 19, 26, 26, w - 52, 3, 2, t.accent, t.empty);
  const band = rect(12, 12, w - 24, graph.height + 28, 10, t.inset) + graph.svg;
  const textTop = 12 + graph.height + 28 + 16;
  const lines = wrap(p.text, w - 40, 15);
  if (lines.length > 2) throw new Error(`Project "${p.title}": description needs more than two lines`);
  let body = band
    + text(p.title, 20, textTop + 20, 21, t.text, { weight: 700, tracking: -0.015 })
    + lines.map((line, i) => text(line, 20, textTop + 45 + i * 21, 15, t.muted)).join('')
    + text(p.tag, 20, h - 25, 14, t.muted);
  if (p.live) {
    const width = measure('Live', 14, 600) + 20;
    body += rect(w - 20 - width, h - 42, width, 24, 12, t.accent)
      + text('Live', w - 10 - width, h - 25, 14, '#FFFFFF', { weight: 600 });
  }
  return tile(w, h, `${p.title}: ${p.text}. ${p.tag}${p.live ? ', live' : ''}`, t.card, body);
}

const heading = (t, s) => text(s, 24, 40, 17, t.text, { weight: 600 });

export function languages(t, shares) {
  const w = 440, h = 200, inner = w - 48 - 4 * (shares.length - 1);
  const sum = shares.reduce((a, s) => a + s.percent, 0) || 1;
  let x = 24, body = heading(t, 'Languages');
  shares.forEach((s, i) => {
    const width = (s.percent / sum) * inner;
    body += rect(x, 78, width, 28, 5, t.bars[i]);
    x += width + 4;
    const lx = 24 + (i % 2) * 204, ly = 137 + Math.floor(i / 2) * 26;
    body += rect(lx, ly, 11, 11, 3, t.bars[i]) + text(`${s.name} ${s.percent}%`, lx + 19, ly + 11, 15, t.muted);
  });
  const label = `Languages: ${shares.map((s) => `${s.name} ${s.percent}%`).join(', ')}`;
  return tile(w, h, label, t.card, body);
}

export function toolbox(t, rows) {
  const body = heading(t, 'Tools') + rows.map(([key, value], i) => {
    const y = 82 + i * 30;
    return text(key, 24, y, 16, t.muted) + text(value, 132, y, 16, t.text);
  }).join('');
  return tile(440, 200, `Tools. ${rows.map(([k, v]) => `${k}: ${v}`).join('. ')}`, t.card, body);
}

export function link(t, title) {
  const arrow = `<path transform="translate(174 28)" d="M4 12L12 4M5.5 4H12v6.5" fill="none" stroke="${t.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return tile(212, 72, title, t.card, text(title, 22, 42, 17, t.text, { weight: 600 }) + arrow);
}
