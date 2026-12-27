// Averaging measurements the way the Particle Data Group does: weights 1/e², and errors stretched by S when the values scatter too much.
export function average(list) { // [{ v, e }] -> { v, e, S, n }
  const L = list.filter(q => q.e > 0 && isFinite(q.v)); if (!L.length) return null; let w = 0, s = 0; for (const q of L) { w += 1 / q.e ** 2; s += q.v / q.e ** 2; } const v = s / w; let c = 0; for (const q of L) c += ((q.v - v) / q.e) ** 2; const S = L.length > 1 ? Math.max(1, Math.sqrt(c / (L.length - 1))) : 1; return { v, e: S / Math.sqrt(w), S, n: L.length };
}
/* Several results of one group on one quantity. Analyses of the same beamtime share their data: they are averaged, the error does not shrink,
   and half their difference is added as an uncertainty. Different beamtimes are independent. q: [{ v, e, run, id }] */
export function combine(q) {
  const runs = new Map(); for (const x of q) (runs.get(x.run) || runs.set(x.run, []).get(x.run)).push(x); const G = [];
  for (const [, l] of runs) { if (l.length === 1) { G.push(l[0]); continue; } const a = average(l), vs = l.map(x => x.v); G.push({ v: a.v, e: Math.hypot(Math.min(...l.map(x => x.e)), (Math.max(...vs) - Math.min(...vs)) / 2) }); } return { ...average(G), runs: G.length, from: q.map(x => x.id) };
}
/* World average of one quantity. list entries: { v, rel, by, w, runs } */
export function world(list) { const a = average(list.map(q => ({ v: q.v, e: q.rel * Math.abs(q.v) }))); return { v: a.v, rel: a.e / Math.abs(a.v), S: a.S, by: list.length > 1 ? 'the world average' : list[0].by, w: Math.max(...list.map(q => q.w || 0)), list }; }
export const listOf = p => p ? p.list || [{ v: p.v, rel: p.rel, by: p.by, w: p.w }] : [];
