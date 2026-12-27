// Data quality: what every detector shows before anything is reconstructed, what goes wrong during a beamtime,
// and what cuts and corrections do to the data. Pure functions, no access to the campaign or the page.
import { DET, derive } from './detectors.js';
import { BEAMS } from './data.js';
import { RNG, hash, Phi, clamp, poisQ } from './math.js';
export const NT = 48; // time slices of one beamtime
export const NC = 48; // at most this many channel groups per plot
/* Raw observables per detector type.
   amp: signal size. mip: position of the peak of minimum-ionising particles, w: its width, max: end of the axis, l: label, u: unit, c: name of the cut.
   time: second observable. kind 'res': difference to the expected time, 'drift': drift time between 0 and tm.
   can: faults this technology suffers from. */
const T = {
  scint: { ch: 'Paddle end', amp: { l: 'Time over threshold', u: 'ns', mip: 15, w: 1.7, max: 40, c: 'Minimum time over threshold' }, time: { kind: 'res', l: 'Hit time minus expected time', u: 'ns', r: 3, c: 'Time window' }, can: ['hot', 'base', 't0', 'late', 'dead', 'gain'] },
  nwall: { ch: 'Bar end', amp: { l: 'Light per bar', u: 'MeV', mip: 10, w: 1.3, max: 40, c: 'Minimum light' }, time: { kind: 'res', l: 'Hit time minus expected time', u: 'ns', r: 3, c: 'Time window' }, can: ['hot', 'base', 't0', 'dead', 'gain'] },
  mrpc: { ch: 'Strip', amp: { l: 'Time over threshold', u: 'ns', mip: 14, w: 2.2, max: 40, c: 'Minimum time over threshold' }, time: { kind: 'res', l: 'Hit time minus expected time', u: 'ns', r: 2, c: 'Time window' }, can: ['hot', 'base', 't0', 'trip', 'dead'] },
  si: { ch: 'Strip', amp: { l: 'Cluster charge', u: 'ke⁻', mip: 23, w: 2, max: 70, c: 'Minimum cluster charge' }, can: ['hot', 'base', 'dead'] },
  gem: { ch: 'Strip', amp: { l: 'Cluster charge', u: 'ADC', mip: 420, w: 70, max: 1600, c: 'Minimum cluster charge' }, can: ['hot', 'base', 'gain', 'trip', 'dead'] },
  dc: { ch: 'Wire', amp: { l: 'Time over threshold', u: 'ns', mip: 105, w: 13, max: 260, c: 'Minimum time over threshold' }, time: { kind: 'drift', l: 'Drift time', u: 'ns', c: 'Drift-time window' }, can: ['hot', 'base', 't0', 'late', 'trip', 'dead'] },
  straw: { ch: 'Straw', amp: { l: 'Time over threshold', u: 'ns', mip: 120, w: 15, max: 300, c: 'Minimum time over threshold' }, time: { kind: 'drift', l: 'Drift time', u: 'ns', c: 'Drift-time window' }, can: ['hot', 'base', 't0', 'late', 'trip', 'dead'] },
  tpc: { ch: 'Pad', amp: { l: 'Pad charge', u: 'ADC', mip: 160, w: 24, max: 600, c: 'Minimum pad charge' }, can: ['hot', 'base', 'gain', 'trip', 'dead'] },
  ecal: { ch: 'Crystal', amp: { l: 'Energy per crystal', u: 'MeV', mip: 200, w: 22, max: 700, e: 130, c: 'Minimum energy per crystal' }, can: ['hot', 'base', 'gain', 'dead'] },
  hcal: { ch: 'Tower', amp: { l: 'Energy per tower', u: 'MeV', mip: 1300, w: 160, max: 5000, e: 1100, c: 'Minimum energy per tower' }, can: ['hot', 'base', 'gain', 'dead'] },
  cher: { ch: 'Mirror cell', amp: { l: 'Photoelectrons', u: '', mip: 12, w: 2.4, max: 40, c: 'Minimum number of photoelectrons' }, can: ['hot', 'base', 'gain', 'dead'] },
  rich: { ch: 'Pad row', amp: { l: 'Pads per ring', u: '', mip: 14, w: 2.2, max: 40, c: 'Minimum pads per ring' }, can: ['hot', 'base', 'gain', 'trip', 'dead'] },
  trd: { ch: 'Pad', amp: { l: 'Pad charge', u: 'ADC', mip: 200, w: 34, max: 800, c: 'Minimum pad charge' }, can: ['hot', 'base', 'gain', 'trip', 'dead'] },
  muon: { ch: 'Tube', amp: { l: 'Time over threshold', u: 'ns', mip: 130, w: 17, max: 320, c: 'Minimum time over threshold' }, time: { kind: 'drift', l: 'Drift time', u: 'ns', tm: 400, c: 'Drift-time window' }, can: ['hot', 'base', 'late', 'trip', 'dead'] },
};
export const VD = 5e-5; // drift velocity in m/ns
/* Observables of one placed detector, with the numbers that depend on its geometry. */
export function conf(it) {
  const t = T[it.type], d = derive({ ...it, qT: 0, qX: 0, qE: 0 }), a = { ...t.amp }; if (it.type === 'cher' || it.type === 'rich') { a.mip = clamp(d.npe * (it.type === 'rich' ? 0.8 : 1), 5, 26); a.w = Math.sqrt(a.mip) * 0.6; } if (it.type === 'scint') { a.mip = 11 + 5 * Math.log(1 + 3 * it.th); }
  const chan = Math.max(4, d.chan), nc = Math.min(NC, chan), time = t.time ? { ...t.time } : null;
  if (time) { if (time.kind === 'drift') { time.tm = time.tm || it.cell * 90; time.lo = -0.35 * time.tm; time.hi = 1.7 * time.tm; time.s = 4; } else { time.s = Math.max(0.05, d.st); time.lo = -time.r; time.hi = time.r; } }
  return { ch: t.ch, amp: a, time, chan, nc, can: t.can, d };
}
/* ---------- what goes wrong ---------- */
const PROB = { hot: 0.34, dead: 0.24, base: 0.24, t0: 0.27, late: 0.16, gain: 0.24, trip: 0.22 };
// share of the early faults that survive `cal` days with sources and cosmics
export const survive = cal => 0.1 + 0.9 * Math.exp(-cal / 1.6);
export const expectedFaults = (items, cal) => { let s = 0; for (const i of items) if (T[i.type]) for (const k of T[i.type].can) s += PROB[k] * (k === 'trip' ? 0.5 + 0.5 * survive(cal) : survive(cal)); return Math.min(8, s + 0.4); };
const plan = { hot: 'switches off noisy channels', dead: 'replaces a dead board', base: 'raises the discriminator thresholds', t0: 'finds and corrects shifted channel times', late: 'cures signal reflections on the cables', gain: 'stabilises the high voltage', trip: 'conditions the chambers slowly to full voltage' };
export function makeQA(items, o) { // o: cal, days, seed, first
  const rg = RNG(hash('qa' + o.seed)), gl = [], log = [], det = items.filter(i => T[i.type]), k0 = survive(o.cal);
  for (const it of det) { let n = 0; const c = conf(it); for (const k of c.can) { const u = rg.u(), v = rg.u(), a = rg.u(), b = rg.u(), e = rg.u(), p = PROB[k] * (k === 'trip' ? Math.min(1.3, 0.5 + o.days / 14) : 1); if (u > p) continue; if (v > (k === 'trip' ? 0.5 + 0.5 * k0 : k0) || n > 1) { log.push({ s: -1, id: it.id, t: `Calibration: the crew ${plan[k]}.` }); continue; } gl.push(fault(k, it, c, a, b, e, log)); n++; } }
  if (o.first && det.length && !gl.some(g => g.k === 'hot')) gl.push(fault('hot', det[0], conf(det[0]), 0.62, 0.3, 0.5, log));
  while (gl.length > 7) gl.splice(Math.floor(rg.u() * gl.length), 1);
  if (!o.first && rg.u() < 0.3) { const s = 3 + Math.floor(rg.u() * (NT - 9)), n = 2 + Math.floor(rg.u() * 3); gl.push({ k: 'spill', id: 0, sl: [s, s + n], s: 2.2 + 2 * rg.u() }); log.push({ s, id: 0, t: 'The beam arrives in bursts. The operators promise to look into it.' }); }
  if (!o.first && rg.u() < 0.25) { const s = 3 + Math.floor(rg.u() * (NT - 12)), n = 3 + Math.floor(rg.u() * 5); gl.push({ k: 'steer', id: 0, sl: [s, s + n], s: 2.2 + 1.6 * rg.u() }); if (rg.u() < 0.6) log.push({ s: s + n - 1, id: 0, t: 'The beam spot had moved. The operators steered it back.' }); }
  return { v: 1, gl, log: log.sort((a, b) => a.s - b.s), fix: { bad: [], det: {} } };
}
function fault(k, it, c, a, b, e, log) {
  const nc = c.nc, g = { k, id: it.id }, block = f => { const n = Math.max(1, Math.round(nc * f)), i = Math.floor(a * Math.max(1, nc - n)); return [i, i + n]; };
  if (k === 'hot') { const n = 1 + Math.floor(b * 3), l = new Set(); for (let i = 0; i < n; i++) l.add(Math.floor((a * 7.31 + i * (0.13 + 0.3 * e)) % 1 * nc)); g.cols = [...l]; g.s = 3 + 6 * e; }
  if (k === 'dead') { g.cols = []; const [i, j] = block(0.04 + 0.08 * b); for (let q = i; q < j; q++) g.cols.push(q); }
  if (k === 'base') { g.ch = block(0.3 + 0.5 * b); g.s = 0.7 + 1.1 * e; }
  if (k === 't0') { g.ch = block(0.15 + 0.3 * b); g.from = e < 0.4 ? 0 : Math.floor(NT * (0.15 + 0.6 * (e - 0.4))); g.d = (b > 0.5 ? 1 : -1) * (c.time.kind === 'drift' ? c.time.tm * (0.14 + 0.16 * a) : Math.min(0.72 * c.time.hi, Math.max(0.45, c.time.s * (4 + 5 * a)))); if (g.from && a > 0.4) log.push({ s: g.from, id: it.id, t: 'A readout crate was restarted.' }); }
  if (k === 'late') { g.d = c.time.kind === 'drift' ? c.time.tm * 1.38 : 0.62 * c.time.hi; g.s = 0.25 + 0.35 * e; }
  if (k === 'gain') { g.from = Math.floor(NT * 0.5 * a); g.s = 0.12 + 0.2 * e; if (b > 0.45) log.push({ s: Math.min(NT - 2, g.from + 6), id: it.id, t: 'Pulses look smaller than last night.' }); }
  if (k === 'trip') { const s = 2 + Math.floor(a * (NT - 10)), n = 2 + Math.floor(b * 5); g.sl = [s, s + n]; g.ch = e < 0.5 ? [0, nc] : [0, Math.max(1, Math.round(nc / 2))]; log.push({ s, id: it.id, t: 'High voltage alarm. Ramped up again a few hours later.' }); }
  return g;
}
/* ---------- effect of faults and cuts ---------- */
export const noFix = () => ({ thr: 0, win: null, mask: [], align: false, gain: false });
export const fixOf = (qa, id) => ({ ...noFix(), ...(qa.fix.det[id] || {}) });
// share of real signals above a threshold (Moyal distribution, plus a falling part for calorimeters)
const moyal = (x, m, w) => { const l = (x - m) / w; return Math.exp(-0.5 * (l + Math.exp(-l))) / (w * 2.5066); };
const above = (a, thr) => { if (thr <= 0) return 1; const z = Math.exp(-0.5 * (thr - a.mip) / a.w), s = clamp(erf(z / Math.SQRT2), 0, 1); return a.e ? 0.45 * s + 0.55 * (thr < 0.12 * a.mip ? 1 - 0.25 * (thr / (0.12 * a.mip)) ** 2 : 0.75 * Math.exp(-(thr - 0.12 * a.mip) / a.e)) : s; };
const erf = x => 2 * Phi(x * Math.SQRT2) - 1;
const LB = 0.13, LH = 0.3; // noise falls off with these fractions of the signal peak
const inWin = (tm, win, d = 0, s = tm.s) => { if (!win) return 1; const [a, b] = win; if (tm.kind === 'res') return Phi((b - d) / s) - Phi((a - d) / s); return clamp((Math.min(b, tm.tm + d) - Math.max(a, d)) / tm.tm, 0, 1); };
export function effects(it, qa) { // per detector: efficiency, noise, spreads, hidden losses
  const c = conf(it), f = fixOf(qa, it.id), bad = new Set(qa.fix.bad), mask = new Set(f.mask), nc = c.nc, live = Math.max(1, NT - bad.size), o = { eff: 1, noise: 0, dt: 0, dg: 0, bias: 0, hidden: 0, c };
  const un = (a, b) => { let n = 0; for (let i = a; i < b; i++) if (!mask.has(i)) n++; return n / nc; }, sl = (a, b) => { let n = 0; for (let i = a; i < b; i++) if (!bad.has(i)) n++; return n / live; }, flat = f.win && c.time ? (f.win[1] - f.win[0]) / (c.time.hi - c.time.lo) : 1;
  let sigWin = f.win && c.time ? inWin(c.time, f.win) : 1; const lost = new Set(mask);
  for (const g of qa.gl) { if (g.id !== it.id) continue;
    if (g.k === 'hot') { const n = g.cols.filter(i => !mask.has(i)).length; o.noise += n / nc * g.s * Math.exp(-f.thr / (LH * c.amp.mip)) * flat * 2.2; }
    if (g.k === 'dead') { for (const i of g.cols) { if (!mask.has(i)) o.hidden += 1 / nc; lost.add(i); } }
    if (g.k === 'base') o.noise += un(...g.ch) * g.s * Math.exp(-f.thr / (LB * c.amp.mip)) * flat;
    if (g.k === 'late') o.noise += g.s * above({ ...c.amp, mip: 0.6 * c.amp.mip }, f.thr) * (f.win ? inWin({ ...c.time, kind: 'res' }, f.win, g.d, c.time.kind === 'drift' ? 0.1 * c.time.tm : 0.12 * c.time.hi) : 1);
    if (g.k === 't0' && !f.align) { const q = un(...g.ch) * sl(g.from, NT); if (f.win) { const w2 = inWin(c.time, f.win, g.d); o.hidden += q * Math.max(0, sigWin - w2); sigWin = sigWin * (1 - q) + q * w2; o.dt = Math.hypot(o.dt, Math.abs(g.d) * Math.sqrt(q * (1 - q)) * (w2 < 0.3 ? w2 : 1)); } else o.dt = Math.hypot(o.dt, Math.abs(g.d) * Math.sqrt(Math.max(0.02, q * (1 - q)))); }
    if (g.k === 'gain') { if (f.gain) o.dg = Math.hypot(o.dg, 0.004); else { const n = NT - g.from; let s = 0, s2 = 0, m = 0; for (let i = 0; i < NT; i++) { if (bad.has(i)) continue; const x = i < g.from ? 0 : g.s * (i - g.from) / n; s += x; s2 += x * x; m++; } s /= m || 1; o.dg = Math.hypot(o.dg, Math.sqrt(Math.max(0, s2 / (m || 1) - s * s))); o.bias -= s; } }
    if (g.k === 'trip') { const q = un(...g.ch) * sl(...g.sl) * 0.9; o.eff *= 1 - q; o.hidden += q; o.noise += q * 0.5; }
  }
  o.eff *= (1 - lost.size / nc) * sigWin * above(c.amp, f.thr) * Math.exp(-0.06 * o.noise); o.cost = 1 - (1 - mask.size / nc) * (f.win && c.time ? inWin(c.time, f.win) : 1) * above(c.amp, f.thr); return o;
}
export function beamFx(qa) { const bad = new Set(qa.fix.bad), live = Math.max(1, NT - bad.size); let noise = 0, share = 0; for (const g of qa.gl) if (g.id === 0) { let n = 0; for (let i = g.sl[0]; i < g.sl[1]; i++) if (!bad.has(i)) n++; share += n / live; noise += n / live * (g.k === 'spill' ? g.s * 1.6 : g.s * 1.1); } return { noise, share, frac: 1 - bad.size / NT }; }
/* The data set as the analysis sees it: raw specification of the run plus everything the quality checks imply. */
export function specOf(run) {
  const S = run.spec, qa = run.qa; if (!qa || !S || (!qa.gl.length && !qa.fix.bad.length && !Object.keys(qa.fix.det).length)) return S;
  const key = `${S.key}.q${hash(JSON.stringify([qa.gl, qa.fix]))}`, cover = { ...S.cover }, B = beamFx(qa); let ng = B.noise, nc = B.noise, dCal = 0, ec = 0, hid = 0;
  const items = S.items.map(it => { if (!T[it.type]) return it; const e = effects(it, qa), o = { ...it }, cal = it.type === 'ecal'; cover[it.id] = (cover[it.id] ?? 1) * e.eff; hid = Math.max(hid, e.hidden); if (cal) ng += 0.9 * e.noise; else if (it.type !== 'hcal') nc += 0.5 * e.noise; if (e.dt) { if (it.type === 'dc' || it.type === 'straw') o.qX = VD * e.dt * 0.35; else if (it.type !== 'muon') o.qT = e.dt; } if (e.dg) { if (cal) { o.qE = e.dg; dCal += e.bias; ec++; } else o.qD = e.dg; } return o; });
  return { ...S, key, cover, items, run: { ...S.run, days: S.run.days * B.frac, dCal: S.run.dCal + (ec ? dCal / ec : 0), dLumi: S.run.dLumi - hid, nz: [Math.min(3, ng), Math.min(3, nc)] } };
}
/* The best a careful analyst can do. */
export function cleanFix(items, qa) {
  const fix = { bad: [], det: {} }, q = { gl: qa.gl, fix };
  for (const g of qa.gl) if (g.sl) for (let i = g.sl[0]; i < g.sl[1]; i++) if (!fix.bad.includes(i)) fix.bad.push(i); fix.bad.sort((a, b) => a - b);
  for (const it of items) { const G = qa.gl.filter(g => g.id === it.id); if (!T[it.type] || !G.length) continue; const c = conf(it), f = fix.det[it.id] = noFix(); for (const g of G) { if (g.cols) f.mask = [...new Set([...f.mask, ...g.cols])]; if (g.k === 't0') f.align = true; if (g.k === 'gain') f.gain = true; } f.mask.sort((a, b) => a - b);
    const cost = () => { const e = effects(it, q); return 0.6 * e.noise + 2 * (1 - e.eff); }; let best = null; const wins = !G.some(g => g.k === 'late') ? [null] : c.time.kind === 'drift' ? [null, [-0.04 * c.time.tm, 1.04 * c.time.tm], [-0.08 * c.time.tm, 1.1 * c.time.tm]] : [null, ...[3, 4, 6].map(k => [-Math.min(k * c.time.s, 0.4 * c.time.hi), Math.min(k * c.time.s, 0.4 * c.time.hi)])];
    for (const w of wins) for (let k = 0; k <= 14; k++) { f.win = w && w.map(v => +v.toPrecision(3)); f.thr = +(c.amp.mip * k * 0.05).toPrecision(3); const v = cost() + 0.002 * k; if (!best || v < best.v) best = { v, win: f.win, thr: f.thr }; } f.win = best.win; f.thr = best.thr; }
  return fix;
}
/* What a beginner finds: the loud faults. Shifted times, slow drifts, reflections and an unsteady beam spot stay in. */
export function roughFix(items, qa) {
  const fix = { bad: [], det: {} }; for (const g of qa.gl) if (g.k === 'trip' || g.k === 'spill') for (let i = Math.max(0, g.sl[0] - 1); i < Math.min(NT, g.sl[1] + 1); i++) if (!fix.bad.includes(i)) fix.bad.push(i); fix.bad.sort((a, b) => a - b);
  for (const it of items) { if (!T[it.type]) continue; const c = conf(it), S = new Set(), f = noFix(); for (const g of qa.gl) if (g.id === it.id) { if (g.k === 'hot' || g.k === 'dead' && g.cols.length > 2) for (const i of g.cols) S.add(i); if (g.k === 'base') f.thr = +(0.35 * c.amp.mip).toPrecision(3); } f.mask = [...S].sort((a, b) => a - b); if (f.mask.length || f.thr) fix.det[it.id] = f; }
  return fix;
}
/* ---------- monitoring plots ---------- */
const seedOf = (run, id, k) => RNG(hash('mon' + run.id + '|' + id + k)); const profile = (it, c) => { const r = RNG(hash('pf' + it.id + it.type)), a = 0.55 * r.u(), p = r.u(); return Array.from({ length: c.nc }, (_, i) => (1 - a * Math.abs((i + 0.5) / c.nc - 0.35 - 0.3 * p) * 1.6) * (1 + 0.08 * r.g())); };
const fill = (m, rg, N) => { let s = 0; for (const v of m.z) s += v; const k = N / (s || 1); let mx = 0; for (let i = 0; i < m.z.length; i++) { const v = m.z[i] = poisQ(m.z[i] * k, rg.u()); if (v > mx) mx = v; } m.max = mx; return m; };
/* kind: 'amp' signal size against channel, 'time' time against channel, 'hist' signal size against day.
   t: fraction of the beamtime recorded so far. Fixes that change values (alignment, gain) are applied; cuts are only drawn, except that the time plot obeys the cut on signal size. */
export function monitor(run, it, kind, t = 1, N = 2.4e5) {
  const qa = run.qa, c = conf(it), a = c.amp, f = fixOf(qa, it.id), kB = Math.exp(-f.thr / (LB * a.mip)), kH = Math.exp(-f.thr / (LH * a.mip)), kL = above({ ...a, mip: 0.6 * a.mip }, f.thr), G = qa.gl.filter(g => g.id === it.id), nS = Math.max(1, Math.round(NT * t)), pf = profile(it, c), gv = seedOf(run, it.id, 'g'), gc = pf.map(() => 1 + 0.03 * gv.g()), hist = kind === 'hist', tk = kind === 'time', ny = tk ? 56 : 44, nx = hist ? NT : c.nc, y0 = tk ? c.time.lo : 0, y1 = tk ? c.time.hi : a.max, dy = (y1 - y0) / ny, z = new Float64Array(nx * ny);
  const dead = new Set(G.filter(g => g.k === 'dead').flatMap(g => g.cols)), trips = G.filter(g => g.k === 'trip'), gn = f.gain ? [] : G.filter(g => g.k === 'gain'), base = G.filter(g => g.k === 'base'), hot = G.filter(g => g.k === 'hot'), late = G.filter(g => g.k === 'late'), t0 = f.align ? [] : G.filter(g => g.k === 't0');
  const up = (i, s) => { let k = 1; for (const g of trips) if (s >= g.sl[0] && s < g.sl[1] && i >= g.ch[0] && i < g.ch[1]) k = 0.1; return k; }, gain = s => { let k = 1; for (const g of gn) if (s >= g.from) k *= 1 - g.s * (s - g.from) / (NT - g.from); return k; };
  const amp = (add, w, mip) => { for (let j = 0; j < ny; j++) { const y = (j + 0.5) * dy; let v = moyal(y, mip, a.w * mip / a.mip) * dy; if (a.e) v = 0.4 * v + 0.6 * Math.exp(-y / a.e) / a.e * dy * (1 - Math.exp(-((y / (0.06 * a.mip)) ** 2))); add(j, v * w); } }, ex = (add, w, l) => { for (let j = 0; j < ny; j++) add(j, w * (Math.exp(-j * dy / l) - Math.exp(-(j + 1) * dy / l))); };
  if (tk) { const tm = c.time; for (let i = 0; i < nx; i++) { if (dead.has(i)) continue; const put = (j, v) => { z[j * nx + i] += v; }; const sig = (w, d) => { for (let j = 0; j < ny; j++) { const y = y0 + (j + 0.5) * dy; let v; if (tm.kind === 'res') { const s = Math.max(tm.s, dy * 0.4); v = Math.exp(-0.5 * ((y - d) / s) ** 2) / s / 2.5066 * dy; } else { const q = (y - d) / tm.tm; v = (Phi((y - d) / tm.s) - Phi((y - d - tm.tm) / (tm.s * 2.5))) * dy / tm.tm * (1.25 - 0.5 * q); } put(j, w * v); } }; let moved = 0; for (const g of t0) if (i >= g.ch[0] && i < g.ch[1]) { const q = clamp((nS - g.from) / nS, 0, 1); moved += q; sig(pf[i] * q, g.d); } sig(pf[i] * (1 - Math.min(1, moved)), 0); for (let j = 0; j < ny; j++) put(j, 0.02 * pf[i] / ny); for (const g of late) for (let j = 0; j < ny; j++) { const y = y0 + (j + 0.5) * dy, s = tm.kind === 'drift' ? 0.1 * tm.tm : 0.12 * tm.hi; put(j, pf[i] * g.s * kL * Math.exp(-0.5 * ((y - g.d) / s) ** 2) / s / 2.5066 * dy); } for (const g of base) if (i >= g.ch[0] && i < g.ch[1]) for (let j = 0; j < ny; j++) put(j, pf[i] * g.s * kB / ny); for (const g of hot) if (g.cols.includes(i)) for (let j = 0; j < ny; j++) put(j, g.s * kH / ny); } }
  else if (hist) { for (let s = 0; s < nS; s++) { const put = (j, v) => { z[j * nx + s] += v; }; let w = 0; for (let i = 0; i < c.nc; i++) if (!dead.has(i)) w += pf[i] * up(i, s) / c.nc; amp(put, w, a.mip * gain(s)); for (const g of base) ex(put, g.s * (g.ch[1] - g.ch[0]) / c.nc, LB * a.mip); for (const g of hot) ex(put, g.s * g.cols.length / c.nc, LH * a.mip); } }
  else { let ga = 0; for (let s = 0; s < nS; s++) ga += gain(s) / nS; for (let i = 0; i < nx; i++) { if (dead.has(i)) continue; const put = (j, v) => { z[j * nx + i] += v; }; let w = 0; for (let s = 0; s < nS; s++) w += up(i, s) / nS; if (gn.length) for (const q of [0, 0.5, 1]) amp(put, pf[i] * w / 3, a.mip * gc[i] * gain(Math.floor(q * (nS - 1)))); else amp(put, pf[i] * w, a.mip * gc[i]); ex(put, 0.03 * pf[i], LB * a.mip); for (const g of base) if (i >= g.ch[0] && i < g.ch[1]) ex(put, g.s * pf[i], LB * a.mip); for (const g of hot) if (g.cols.includes(i)) ex(put, g.s, LH * a.mip); for (const g of late) amp(put, pf[i] * g.s, 0.6 * a.mip); } void ga; }
  const days = run.prop.days, lab = o => o.l + (o.u ? ` (${o.u})` : ''); return fill({ nx, ny, z, x0: 0, x1: hist ? days : c.chan, y0, y1, xl: hist ? 'Day of data taking' : c.ch, yl: tk ? lab(c.time) : lab(a), kind, n: nx }, seedOf(run, it.id, kind), N * t);
}
/* Beam monitors: 'rate' interactions against day, 'spot' horizontal beam position against day. */
export function beamMonitor(run, kind, t = 1) {
  const G = run.qa.gl.filter(g => g.id === 0), nS = Math.max(1, Math.round(NT * t)), rg = seedOf(run, 0, kind), days = run.prop.days; if (kind === 'rate') { const y = new Float64Array(NT).fill(NaN), sub = []; for (let s = 0; s < nS; s++) { let k = 1 + 0.035 * rg.g(); for (const g of G) if (g.k === 'spill' && s >= g.sl[0] && s < g.sl[1]) k *= s % 2 ? 1 + 0.6 * g.s : 0.55; y[s] = 100 * k; } void sub; return { one: true, n: NT, y, x0: 0, x1: days, xl: 'Day of data taking', yl: 'Beam intensity (% of request)', kind }; }
  const ny = 44, z = new Float64Array(NT * ny); for (let s = 0; s < nS; s++) { let d = 0.2 * Math.sin(s / 5); for (const g of G) if (g.k === 'steer' && s >= g.sl[0] && s < g.sl[1]) d += g.s; for (let j = 0; j < ny; j++) { const y = -8 + 16 * (j + 0.5) / ny; z[j * NT + s] = Math.exp(-0.5 * ((y - d) / 1.1) ** 2) + 0.004; } } return fill({ nx: NT, ny, z, x0: 0, x1: days, y0: -8, y1: 8, xl: 'Day of data taking', yl: 'Beam position x (mm)', kind, n: NT }, rg, 6e4 * t);
}
export const monitored = it => !!T[it.type]; export const plotsOf = it => T[it.type].time ? ['amp', 'time', 'hist'] : ['amp', 'hist'];
void DET; void BEAMS;
