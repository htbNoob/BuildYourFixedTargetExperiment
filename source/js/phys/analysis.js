// Expert-level automatic analysis: used for feasibility studies, run-end goal checks and as an advisor.
import { P, CH, M } from './data.js';
import { expected, rebin, fitPeaks, vary, resAt, shapeAt, accAt, twoGauss, posOf, weightOf, project, fitLife, fitAngle, effOf } from './dataset.js';
import { clamp } from './math.js';
import { THR } from './sim.js';
import { lump } from './diff.js';

export const FAMILY = [['Y1', 'Y2', 'Y3'], ['chi1', 'chi2'], ['rho', 'omega'], ['Jpsi', 'psi2'], ['rho', 'omega', 'phi'], ['rho', 'f2'], ['f2p', 'G0'], ['f2', 'f2p', 'G0']];
export const smallSum = ch => CH[ch].d.reduce((s, d) => s + ({ g: 0, 'e+': M.e, 'e-': M.e, 'mu+': M.mu, 'mu-': M.mu, 'pi+': M.pi, 'pi-': M.pi, 'K+': M.K, 'K-': M.K, 'p+': M.p, 'h3+': M.h3, 'h4+': M.h4 }[d] || 0), 0);
/* sensitivity of the measured mass to a relative scale error of the calorimeter and of the momentum measurement */
export function scaleSens(ch, m) {
  const s = smallSum(ch), k = Math.max(0, (m * m - s * s) / m);
  switch (ch) { case 'gg': return [m, 0]; case 'pi0g': return [m - 0.135, 0]; case 'pipipi0': return [0.3 * (m - 0.41), 0.6 * (m - 0.41)]; case 'pipieta': return [0.25 * (m - 0.827), 0.6 * (m - 0.827)]; case 'pipig': return [0.5 * k, 0.5 * k]; case 'Lg': return [m - 1.1157, 0.02]; case 'Jg': return [m - 3.0969, 0.02]; case 'Lpip': case 'Lpim': return [0, 1.6 * (m - 1.2553)]; case 'LK': return [0, 1.6 * (m - 1.6094)]; case 'tof': case 'tofp': return [0, m]; case 'h3pi': case 'h4pi': return [0, 1.2 * (m - s)]; default: return [0, k]; }
}
// total mass systematics: energy scale, momentum scale, timing walk, calorimeter linearity, and line-shape model for broad states
export const massSyst = (run, ch, m, w = 0) => { const [a, b] = scaleSens(ch, m); return Math.hypot(a * Math.hypot(run.sCal, 0.004), b * run.sTrk, CH[ch].single ? 0.008 * m : 0, w > 0.01 ? 0.045 * w : 0.02 * w, CH[ch].ion && !CH[ch].single ? 3e-4 : 0, 2e-6); };
/* Detector effects move a peak: an energy cut keeps the upward fluctuations, two smeared photons give a skewed mass. The simulation knows
   by how much, so the shift is taken out, with a fifth of it as uncertainty. The true scale errors of the run are not known to it. */
export function simShift(ds, run, id, cut) {
  const p = ds.procs.find(q => q.kind === 'sig' && q.id === id); if (!p || !p.c.n || CH[ds.id].single) return { d: 0, e: 0 }; const c = p.c, D = [], W = []; let sw = 0, sw2 = 0; for (let i = 0; i < c.n; i++) { const w = weightOf(p, i, cut, ds); if (w) { D.push(c.m[i] - c.mt[i]); W.push(w); sw += w; sw2 += w * w; } } if (D.length < 12) return { d: 0, e: 0 };
  let m = 0, s = 3 * (p.res || 0.01); for (let k = 0; k < 25; k++) { let a = 0, b = 0, v = 0; for (let i = 0; i < D.length; i++) if (Math.abs(D[i] - m) < 1.6 * s) { a += W[i]; b += W[i] * D[i]; v += W[i] * (D[i] - m) ** 2; } if (!a) break; m = b / a; s = Math.max(1e-6, Math.sqrt(v / a) * 1.45); }
  const [a, b] = scaleSens(ds.id, P[id].m), d = m - a * run.dCal - b * run.dTrk; return { d, e: Math.hypot(0.2 * d, 0.7 * s / Math.sqrt(sw * sw / sw2)) };
}
// a sloping background under a wide peak pulls it to one side, more so the more background there is
export const bgPull = p => p.shape === 'bw' || !(p.S + p.B > 0) ? 0 : 0.15 * p.w * p.B / (p.S + p.B);
export const widthSyst = (w, res) => Math.hypot(0.12 * res * Math.min(1, res / Math.max(w, 1e-6)), 0.05 * w);
export function bestCuts(ds, id) { // coarse scan of selection cuts for the best signal significance
  const X = P[id], X0 = posOf(id, ds.id), pr = ds.procs.find(p => p.kind === 'sig' && p.id === id); if (!pr || !pr.c.n) return null; const w00 = 2 * Math.hypot(pr.res || 0.01, (X.w || 0) / 2); let best = null;
  const vt = X.ct || ds.id === 'Lg' || ds.id === 'Lpip' ? (X.ct && X.ct < 1e-3 ? [3, 5, 8, 12] : CH[ds.id].ion || ds.id === 'Lpim' ? [0, 3, 6, 10, 15] : [0, 2, 4, 7]) : [0]; const hasT = ds.procs.some(p => p.c.d.some(d => d < 90)); const pd = hasT ? [0, 1, 1.6, 2.2, 3, 4] : [0]; const ion = ds.procs.some(p => p.c.cn), cns = ion ? [0, 40] : [0]; const eg = CH[ds.id].d.includes('g') ? [0, 0.05, 0.1, 0.2] : CH[ds.id].single ? [0, 0.8, 1.2, 1.8, 2.5] : [0];
  for (const vtx of vt) for (const pid of pd) for (const e of eg) for (const cn of cns) { const cut = { pid, vtx, pt: 0, eg: e, cn }, w = CH[ds.id].single ? 2 * Math.min(0.25, resCut(ds, id, cut)) : w00, side = 3 * w; let S = 0, B = 0; for (const p of ds.procs) { const c = p.c, sc = p.scale * (c.renorm || 1), is = p === pr, W = is || p.kern === 0 ? w : side; let s = 0; const step = c.n > 12000 ? Math.ceil(c.n / 12000) : 1; for (let i = 0; i < c.n; i += step) if (Math.abs(c.m[i] - X0) < W) s += weightOf(p, i, cut, ds); s *= sc * step * (is || p.kern === 0 ? 1 : w / W); if (is) S += s; else B += s; }
    const z = S / Math.sqrt(S + B * (1 + 2e-4 * B) + 1); if (!best || z > best.z * 1.01) best = { z, S, B, cut }; }
  return best;
}
export function resCut(ds, id, cut) { const p = ds.procs.find(q => q.kind === 'sig' && q.id === id); if (!p || !p.c.n) return 0.05; const r = []; for (let i = 0; i < p.c.n; i++) if (weightOf(p, i, cut, ds)) r.push(Math.abs(p.c.m[i] - p.c.mt[i])); if (r.length < 20) return 0.05; r.sort((a, b) => a - b); const s = r[Math.floor(0.683 * r.length)]; resCut.tg = twoGauss(r, s); return s; }
export function autoFit(ds, run, id, cut, asimov) {
  const X = { ...P[id], m: posOf(id, ds.id) }, ch = ds.id, ex = expected(ds, cut, true), Nx = ex.parts.find(p => p.kind === 'sig' && p.id === id)?.sum || 1, res = CH[ch].single ? resCut(ds, id, cut) : resAt(ds, X.m), G = X.w || 0, bw = G > 0.25 * res, tot = Math.hypot(res, G / 2);
  let lo = Math.max(ds.lo, X.m - Math.max(7 * res, 3.5 * G)), hi = Math.min(ds.lo + ds.nb * ds.fb, X.m + Math.max(7 * res, 3.5 * G)); let bin = Math.max(ds.fb, tot / 2.2); const peaks = [{ m: X.m, shape: bw ? 'bw' : 'mc', res, w0: G, acc: G > 0.03 ? accAt(ds, X.m) : null, tg: CH[ch].single ? resCut.tg : shapeAt(ds, X.m), thr: THR[ch] }];
  for (const p of ds.procs) if (p.kind === 'sig' && p.id !== id && p.c.n) { const Y = { ...P[p.id], m: posOf(p.id, ch) }, r2 = CH[ch].single ? 0 : resAt(ds, Y.m); const fam = FAMILY.some(f => f.includes(id) && f.includes(p.id)) && (Y.m > lo - r2 && Y.m < hi + r2 || ch === 'ee' || ch === 'mumu'); if (Y.m > lo - 2 * r2 && Y.m < hi + 2 * r2) { if (fam && peaks.length < 3) { peaks.push({ m: Y.m, shape: Y.w > 0.25 * r2 ? 'bw' : 'mc', res: r2, w0: Y.w, acc: Y.w > 0.03 ? accAt(ds, Y.m) : null, tg: shapeAt(ds, Y.m), thr: THR[ch] }); lo = Math.min(lo, Y.m - Math.max(6 * r2, 1.4 * (Y.w || 0))); hi = Math.max(hi, Y.m + Math.max(6 * r2, 1.4 * (Y.w || 0))); } else if (Y.m > X.m + 3 * tot) hi = Math.min(hi, Y.m - 3 * r2 - (Y.w || 0)); else if (Y.m < X.m - 3 * tot) lo = Math.max(lo, Y.m + 3 * r2 + (Y.w || 0)); } }
  if (ch === 'ee' || ch === 'mumu') bin = Math.max(bin, 0.0025);
  let best = null; const lep = ch === 'ee' || ch === 'mumu', multi = peaks.length > 1;
  for (const f of multi ? [1, 0.7] : [1, 0.75, 0.55, 0.42]) { const l = multi ? lo : Math.max(lo, X.m - f * (X.m - lo)), hh = multi ? hi : Math.min(hi, X.m + f * (hi - X.m)), h = rebin(ds, ex.tot, l, hh, bin, asimov ? null : ds.u);
    for (const [o, e] of lep ? [[1, 1], [2, 1], [3, 1]] : [[1, 0], [2, 0], [3, 0], [2, 1], [3, 1], [4, 0], [5, 0]]) { const r = fitPeaks(h, l, hh, peaks, o, !!e); if (r.fail) { if (!best) best = { ...r, sc: 1e9 }; continue; } const p = r.peaks[0], c = r.chi2 / Math.max(1, r.ndf); if (!isFinite(p.eN) || !(p.N > 0) || !isFinite(p.em)) continue; const sc = p.eN / p.N + 0.02 * Math.max(0, c - 2) + 0.2 * Math.abs(p.m - X.m) / tot + 0.25 * Math.abs(Math.log(p.N / Nx)) + (p.shape === 'mc' ? 0.1 * Math.abs(Math.log(p.w / res)) : 0.15 * Math.abs(Math.log(p.w / (G || 1))));
      if (!best || sc < best.sc) best = { fit: r, pk: p, res, bw, h, lo: l, hi: hh, bin, cut, sc, peaks, o, e }; } }
  if (best && best.fit) { vary(best.h, best.lo, best.hi, best.peaks, best.o, !!best.e, best.fit); }
  return best || { fail: 'No stable fit found.' };
}
/* What a skilled analyst would extract for one particle in one channel. Errors: statistical and total. */
export function evaluate(ds, run, id, asimov = true) {
  const X = P[id], ch = ds.id, b = bestCuts(ds, id), out = { id, ch, ok: false, sig: 0, S: 0, B: 0, eff: 0, par: {} }; if (!b || !(b.S > 0)) return out; out.S = b.S; out.B = b.B; out.cut = b.cut; out.eff = effOf(ds, id, b.cut); out.res = CH[ch].single ? resCut(ds, id, b.cut) : resAt(ds, X.m); out.sig = b.z; if (b.S < 6) return out;
  const a = autoFit(ds, run, id, b.cut, asimov); if (a.fail || !isFinite(a.pk.em) || !(a.pk.N > 0)) return out; out.fit = a; { let nz = 1 / Math.hypot(a.pk.eN / a.pk.N, b.B > 3 * b.S ? 0.7 * (a.pk.vN || 0) : 0); if (nz < 8) { const z = fitPeaks(a.h, a.lo, a.hi, a.fit.peaks.slice(1).every(q => Math.abs(q.N) < 0.25 * a.pk.N) ? [] : a.peaks.slice(1), a.o, !!a.e); if (!z.fail) nz = Math.max(nz, Math.min(60, Math.sqrt(Math.max(0, z.chi2 - a.fit.chi2)) * (b.B > 6 * b.S ? 0.5 : 1))); } const cz = Math.min(b.z * 1.15, a.pk.sig * 1.1); out.sig = nz >= 5 ? cz : Math.min(cz, nz); } if (!(out.sig > 0)) { out.sig = 0; return out; } out.ok = out.sig >= 5;
  if (CH[ch].single) { const z = X.z || 1, c = z * z / (2 * X.m); a.pk = { ...a.pk, em: a.pk.em * c, m: z * Math.sqrt(Math.max(1e-6, a.pk.m)) }; } const ms = Math.hypot(massSyst(run, ch, X.m, X.w), CH[ch].single ? 0 : a.pk.vm || 0); out.par.mass = { v: a.pk.m, st: a.pk.em, sy: ms, e: Math.hypot(a.pk.em, ms) };
  if (a.bw) { const sy = Math.hypot(widthSyst(X.w, a.res), a.pk.vw || 0); out.par.width = { v: a.pk.w, st: a.pk.ew, sy, e: Math.hypot(a.pk.ew, sy) }; }
  const sW = Math.hypot(out.res, (X.w || 0) / 2.355);
  if (!CH[ch].single) { const q = simShift(ds, run, id, b.cut); out.par.mass.v -= q.d; out.par.mass.sy = Math.hypot(out.par.mass.sy, q.e, bgPull(a.pk)); out.par.mass.e = Math.hypot(out.par.mass.e, q.e, bgPull(a.pk)); }
  if (X.ct && !CH[ch].single) { const L = lifeFit(ds, run, id, b.cut, a.pk.m, sW); if (L && !L.fail && isFinite(L.ect)) out.par.life = { v: L.ct, st: L.ect, sy: 0.012 * L.ct, e: Math.hypot(L.ect, 0.012 * L.ct) }; }
  if (!CH[ch].single && !['pipipi0', 'pipieta', 'pipig', 'Kpipi', 'pKpi'].includes(ch)) { const pr = project(ds, b.cut, 'cs', a.pk.m, sW, id, run, 12, 0), A = fitAngle(pr); if (!A.fail && isFinite(A.ea)) out.par.spin = { v: A.a, st: A.ea, sy: 0.05, e: Math.hypot(A.ea, 0.05), z: Math.abs(A.a) / Math.hypot(A.ea, 0.05) }; }
  { const vN = a.pk.vN || 0, ext = run.ps === undefined ? 0 : Math.hypot(0.27 * (1.06 - lump(ds, run, id, b.cut).cov), 0.02), st = (run.ps === undefined ? 1 : 1.25) * a.pk.eN / a.pk.N, sy = Math.hypot(run.sLumi || 0.06, 0.04, vN, ext), rel = Math.hypot(st, sy); /* the part outside the acceptance has to be extrapolated */ out.par.xsec = { st, sy, e: rel, rel: true }; if (run.ion) { out.par.yAA = out.par.xsec; delete out.par.xsec; } }
  return out;
}
export function lifeFit(ds, run, id, cut, m0, sW) { const X = P[id]; let best = null; for (const f of [5, 3, 8]) { const pr = project(ds, cut, 'ct', m0, sW, id, run, 16, f * X.ct), L = fitLife(pr); if (!L.fail && isFinite(L.ect) && (!best || L.ect < best.ect)) best = { ...L, pr }; } return best; }
// Quality score of a relative precision: 0 for a rough number, 1 for a textbook value, up to 1.4
export const quality = (kind, rel) => { const ref = { mass: 0.02, width: 0.6, life: 0.6, xsec: 0.5, br: 0.5, yAA: 0.5, tkin: 0.3, beta: 0.3, npi: 0.3, v1: 0.4, v2: 0.4, trad: 0.4, kurt: 0.6, s17: 0.5, macs: 0.5, s300: 0.6 }[kind], dec = { mass: 1.7, width: 1.5, life: 1.5, xsec: 1.1, br: 1.1, yAA: 1.1, tkin: 1.2, beta: 1.2, npi: 1.2, v1: 1.3, v2: 1.3, trad: 1.2, kurt: 1.1, s17: 1.1, macs: 1.1, s300: 1 }[kind]; return rel > 0 && isFinite(rel) ? clamp(Math.log10(ref / rel) / dec, 0, 1.4) : 0; };
export const PWEIGHT = { obs: 1, mass: 0.8, width: 1, life: 1, spin: 0.7, xsec: 0.6, br: 0.4, yAA: 0.6, tkin: 0.8, beta: 0.7, npi: 0.3, v1: 0.6, v2: 0.6, trad: 1.2, kurt: 0.4, s17: 1.2, macs: 1.2, s300: 1.2 };
