// Pure helpers that turn GitHub API data into the numbers on the tiles.

const GLYPHS = {
  A: [14, 17, 31, 17, 17], B: [30, 17, 30, 17, 30], C: [15, 16, 16, 16, 15], D: [30, 17, 17, 17, 30],
  E: [31, 16, 30, 16, 31], F: [31, 16, 30, 16, 16], G: [15, 16, 19, 17, 15], H: [17, 17, 31, 17, 17],
  I: [31, 4, 4, 4, 31], J: [7, 2, 2, 18, 12], K: [17, 18, 28, 18, 17], L: [16, 16, 16, 16, 31],
  M: [17, 27, 21, 17, 17], N: [17, 25, 21, 19, 17], O: [14, 17, 17, 17, 14], P: [30, 17, 30, 16, 16],
  Q: [14, 17, 21, 18, 13], R: [30, 17, 30, 18, 17], S: [15, 16, 14, 1, 30], T: [31, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 14], V: [17, 17, 17, 10, 4], W: [17, 17, 21, 27, 17], X: [17, 10, 4, 10, 17],
  Y: [17, 10, 4, 4, 4], Z: [31, 2, 4, 8, 31],
};

// 7 rows of `cols` booleans, row by row, with `word` drawn from column `start`.
export function grid(word, cols, start) {
  const cells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < cols; c++) {
      const i = Math.floor((c - start) / 6);
      const b = (c - start) % 6;
      const glyph = c >= start ? GLYPHS[word[i]] : null;
      cells.push(Boolean(glyph && r > 0 && r < 6 && b < 5 && (glyph[r - 1] >> (4 - b)) & 1));
    }
  }
  return cells;
}

// Longest run of consecutive days with contributions.
export function longestStreak(days) {
  let best = 0, run = 0;
  for (const d of days) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function monthly(days) {
  const totals = new Map();
  for (const d of days) {
    const month = d.date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + d.contributionCount);
  }
  return [...totals.values()].slice(-12);
}

// Top three languages by bytes plus "Other", as whole percentages adding to 100.
export function languageShares(repos, hidden) {
  const bytes = new Map();
  for (const repo of repos) {
    for (const [name, size] of Object.entries(repo.languages)) {
      if (!hidden.includes(name)) bytes.set(name, (bytes.get(name) ?? 0) + size);
    }
  }
  const sorted = [...bytes].sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((a, [, size]) => a + size, 0) || 1;
  const shares = sorted.slice(0, 3).map(([name, size]) => ({ name, percent: Math.round((size / total) * 100) }));
  const rest = 100 - shares.reduce((a, s) => a + s.percent, 0);
  return [...shares, { name: 'Other', percent: rest }];
}

export function yearsSince(iso, now) {
  const from = new Date(iso);
  const years = now.getUTCFullYear() - from.getUTCFullYear();
  const anniversary = new Date(from);
  anniversary.setUTCFullYear(now.getUTCFullYear());
  return now < anniversary ? years - 1 : years;
}
