// Event generation, reconstruction and spectra.
import { C, M, SP, SPM, SPZ, NS, P, XS, xsec, sigInel, BEAMS, TARGETS, CH, rsOf } from './data.js';
import { RNG, hash, Phi, clamp, relBW } from './math.js';
import { DET, ECAL, ecalRes, ecalPos } from './detectors.js';
import { buildSetup, transport, fitTrack, bethe } from './transport.js';

import { genIon, initIon, meanY, isIon, npart } from './ions.js';
import { RX, isRib, genRib, sigmaReac } from './astro.js';
import { beamHits } from './arms.js';
export { buildSetup };
const mPi = M.pi, mN = M.p;
export const THR = { pipi: 2 * mPi, Kpi: M.K + mPi, ppip: mN + mPi, KK: 2 * M.K, Lpip: P.Lam.m + mPi, pK: mN + M.K, pipipi0: 3 * mPi, h3pi: M.h3 + mPi, h4pi: M.h4 + mPi };
const hyp = (a, b) => Math.sqrt(a * a + b * b);

/* ---------- mass sampling for broad states ---------- */
const bwTab = {};
function sampleMass(id, thr, rng) {
  if (id === 'DY' || id === 'RAD') return thr;
  const X = P[id]; if (!X.w || X.w < 2e-5) return X.m;
  if (X.w < 0.002) { let m; do { m = X.m + X.w / 2 * Math.tan(Math.PI * (rng.u() - 0.5)); } while (Math.abs(m - X.m) > 25 * X.w); return m; }
  const key = id + thr.toFixed(3); let t = bwTab[key];
  if (!t) { const lo = Math.max(thr + 1e-3, X.m - 6 * X.w), hi = X.m + 7 * X.w, n = 500, c = new Float64Array(n + 1), l = X.J === '1' || X.J === '3/2' ? 1 : 0; const q2 = m => Math.max(1e-9, (m * m - thr * thr)); // near-threshold behaviour
    for (let i = 1; i <= n; i++) { const m = lo + (hi - lo) * (i - 0.5) / n, r = Math.sqrt(q2(m) / q2(X.m)), G = X.w * Math.pow(r, 2 * l + 1) * X.m / m * (l ? 2 / (1 + r * r) : 1); c[i] = c[i - 1] + m * m * G / ((m * m - X.m ** 2) ** 2 + (X.m * G) ** 2) * Math.exp(-(m - X.m) / 1.2); }
    t = bwTab[key] = { lo, hi, n, c }; }
  const u = rng.u() * t.c[t.n]; let a = 0, b = t.n; while (b - a > 1) { const k = (a + b) >> 1; if (t.c[k] < u) a = k; else b = k; }
  return t.lo + (t.hi - t.lo) * (a + (u - t.c[a]) / (t.c[b] - t.c[a])) / t.n;
}
const qcm = (m, a, b) => { const s = m * m; const v = (s - (a + b) ** 2) * (s - (a - b) ** 2); return v > 0 ? Math.sqrt(v) / (2 * m) : 0; };
const boost = (o, bx, by, bz, g) => { const bp = bx * o.px + by * o.py + bz * o.pz, k = (g - 1) / Math.max(1e-18, bx * bx + by * by + bz * bz) * bp + g * o.E; o.px += k * bx; o.py += k * by; o.pz += k * bz; o.E = g * (o.E + bp); };
const boostTo = (kids, X) => { const bx = X.px / X.E, by = X.py / X.E, bz = X.pz / X.E, g = X.E / X.m; for (const k of kids) boost(k, bx, by, bz, g); };

/* ---------- decays ---------- */
const CODE = { g: 0, e: 1, mu: 2, pi: 3, K: 3, p: 3, d: 3, t: 3, h3: 3, h4: 3, n: 4 };
const mk = (sp, q) => ({ sp, m: sp === 'g' ? 0 : M[sp], q: q || 0, code: CODE[sp], px: 0, py: 0, pz: 0, E: 0, x: 0, y: 0, z: 0, sig: 1, prompt: true });
function twoBody(X, a, b, lam, rng) {
  const q = qcm(X.m, a.m, b.m); let c; const mx = 1 + Math.max(0, lam); do { c = 2 * rng.u() - 1; } while (lam && rng.u() * mx > 1 + lam * c * c);
  const s = Math.sqrt(1 - c * c), f = 2 * Math.PI * rng.u();
  // polar axis = flight direction of X in the hall (helicity frame)
  const p = Math.hypot(X.px, X.py, X.pz) || 1e-12, nx = p > 1e-9 ? X.px / p : 0, ny = p > 1e-9 ? X.py / p : 0, nz = p > 1e-9 ? X.pz / p : 1;
  let ax = nz, ay = 0, az = -nx; let l = Math.hypot(ax, az); if (l < 1e-6) { ax = 1; az = 0; l = 1; } ax /= l; az /= l; const bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax;
  const u = s * Math.cos(f), v = s * Math.sin(f);
  a.px = q * (c * nx + u * ax + v * bx); a.py = q * (c * ny + v * by); a.pz = q * (c * nz + u * az + v * bz); a.E = hyp(q, a.m);
  b.px = -a.px; b.py = -a.py; b.pz = -a.pz; b.E = hyp(q, b.m); boostTo([a, b], X); return [a, b];
}
function threeBody(X, a, b, c, rng) { // flat phase space
  let m12, w; const lo = a.m + b.m, hi = X.m - c.m, mid = lo + 0.5 * (hi - lo), wm = 1.35 * qcm(mid, a.m, b.m) * qcm(X.m, mid, c.m) + 1e-9;
  do { m12 = lo + (hi - lo) * rng.u(); w = qcm(m12, a.m, b.m) * qcm(X.m, m12, c.m); } while (rng.u() * wm > w);
  const D = { m: m12, px: 0, py: 0, pz: 0, E: 0 }; twoBody(X, D, c, 0, rng); twoBody(D, a, b, 0, rng); return [a, b, c];
}
const ch = x => /^(pi|K|p|e|mu)/.test(x);
function decay(X, mode, rng) { // returns visible daughters tagged sig = 1
  const L = P[X.id]?.lam || 0; const v = { x: X.x || 0, y: X.y || 0, z: X.z || 0 }; const P0 = P[X.id];
  if (P0?.ct) { const p = Math.hypot(X.px, X.py, X.pz), d = p / X.m * P0.ct * rng.exp(); v.x += X.px / p * d; v.y += X.py / p * d; v.z += X.pz / p * d; X.flight = d; }
  const cc = P0 && !P0.baryon && ['Kpi', 'Kpipi'].includes(mode) ? 1 : 1; // charge conjugates are merged by the analysis
  const sub = (id, m) => ({ id, m, px: 0, py: 0, pz: 0, E: 0, x: v.x, y: v.y, z: v.z });
  let k;
  switch (mode) {
    case 'gg': k = twoBody(X, mk('g'), mk('g'), 0, rng); break;
    case 'pi0g': { const a = sub('pi0', M.pi0), g = mk('g'); twoBody(X, a, g, 0.4, rng); k = [...decay(a, 'gg', rng), g]; k[0].sub = k[1].sub = 1; break; }
    case 'pipi': k = twoBody(X, mk('pi', 1), mk('pi', -1), L, rng); break;
    case 'pipipi0': { const a = sub('pi0', M.pi0), x = mk('pi', 1), y = mk('pi', -1); threeBody(X, x, y, a, rng); const g = decay(a, 'gg', rng); g[0].sub = g[1].sub = 1; k = [x, y, ...g]; break; }
    case 'pipig': { const x = mk('pi', 1), y = mk('pi', -1), g = mk('g'); if (X.id === 'etap') { let mr; do { mr = sampleMass('rho', 2 * mPi, rng); } while (mr > X.m - 0.02); const r = { id: 'rho', m: mr, px: 0, py: 0, pz: 0, E: 0, x: v.x, y: v.y, z: v.z }; twoBody(X, r, g, 0, rng); twoBody(r, x, y, -0.95, rng); } else threeBody(X, x, y, g, rng); k = [x, y, g]; break; }
    case 'pipieta': { const a = sub('eta', P.eta.m), x = mk('pi', 1), y = mk('pi', -1); threeBody(X, x, y, a, rng); const g = decay(a, 'gg', rng); g[0].sub = g[1].sub = 1; k = [x, y, ...g]; break; }
    case 'KK': k = twoBody(X, mk('K', 1), mk('K', -1), L, rng); break;
    case 'Kpi': k = twoBody(X, mk('K', -1), mk('pi', 1), L, rng); break;
    case 'ppi': k = twoBody(X, mk('p', 1), mk('pi', -1), L, rng); break;
    case 'ppip': k = twoBody(X, mk('p', 1), mk('pi', 1), L, rng); break;
    case 'pK': k = twoBody(X, mk('p', 1), mk('K', -1), L, rng); break;
    case 'Lg': case 'Lpip': case 'Lpim': case 'LK': { const a = sub('Lam', P.Lam.m), b = mode === 'Lg' ? mk('g') : mk(mode === 'LK' ? 'K' : 'pi', mode === 'Lpip' ? 1 : -1); twoBody(X, a, b, L, rng); const l = decay(a, 'ppi', rng); l[0].sub = l[1].sub = 1; X.lamFlight = a.flight; k = [...l, b]; break; }
    case 'h3pi': k = twoBody(X, mk('h3', 2), mk('pi', -1), L, rng); break;
    case 'h4pi': k = twoBody(X, mk('h4', 2), mk('pi', -1), L, rng); break;
    case 'Kpipi': k = threeBody(X, mk('K', -1), mk('pi', 1), mk('pi', 1), rng); break;
    case 'pKpi': k = threeBody(X, mk('p', 1), mk('K', -1), mk('pi', 1), rng); break;
    case 'ee': k = twoBody(X, mk('e', 1), mk('e', -1), L, rng); break;
    case 'mumu': k = twoBody(X, mk('mu', 1), mk('mu', -1), L, rng); break;
    case 'Jg': { const a = sub('Jpsi', P.Jpsi.m), g = mk('g'); twoBody(X, a, g, L, rng); const l = decay(a, 'mumu', rng); l[0].sub = l[1].sub = 1; k = [...l, g]; break; }
    case 'dal': { // pi0 / eta -> e e gamma, or an external conversion: dN/dm ~ 1/m near threshold
      const lo = 2 * M.e * 1.05, hi = X.m * 0.98; let m, F; do { m = lo * Math.pow(hi / lo, rng.u()); F = (1 - (m / X.m) ** 2) ** 3; } while (rng.u() > F); const V = { m, px: 0, py: 0, pz: 0, E: 0 }, g = mk('g'); twoBody(X, V, g, 0, rng); k = twoBody(V, mk('e', 1), mk('e', -1), 0.8, rng); break; }
  }
  for (const d of k) { if (!d._v) { d.x = v.x; d.y = v.y; d.z = v.z; d._v = 1; } if (X.flight > 0.004) d.prompt = false; }
  return k;
}

/* ---------- event generator: longitudinal phase space with exact energy-momentum conservation ---------- */
const nCh = (beam, rs) => { const s = rs * rs * (beam === 'p' ? 1 : 1.25); let n = -4.2 + 4.69 * Math.pow(s, 0.155); if (beam === 'g') n = Math.max(1.2, n * 0.92); return Math.max(1.4, n); };
export const nKm = (b, rs) => { const t = { p: 2.87, pi: 1.93, K: 1.6, g: 1.93 }[b]; const k = rs > t ? (b === 'g' ? 0.12 : 0.29) * Math.pow(1 - t / rs, b === 'p' ? 3 : 2.5) : 0; return b === 'K' ? k + 0.45 : k; };
export const nPbar = (b, rs) => { const t = b === 'p' ? 3.75 : 2.82; return rs > t ? (b === 'g' ? 0.05 : 0.14) * Math.pow(1 - t / rs, 4.5) : 0; };
const ASSOC = { K0s: ['K'], Kst: ['K'], Lam: ['K'], Sig0: ['K'], S1385: ['K'], L1520: ['K'], Xi: ['K', 'K'], Om: ['K', 'K', 'K'], D0: ['D'], Dp: ['D'], Lc: ['D'] };
const chargeOf = id => { const d = CH[Object.keys(P[id].modes)[0]]?.d || []; let q = 0; for (const s of d) q += s.endsWith('+') ? (s.startsWith('h') ? 2 : 1) : s.endsWith('-') ? -1 : 0; return q; };
export function genEvent(run, rng, id, force) { // id: signal state or null; force: species pair to add
  if (run.ion) { const m = !id ? 0 : id === 'DY' || id === 'RAD' ? run._dyM : sampleMass(id, THR[Object.keys(P[id].modes)[0]] || 0, rng); return genIon(run, rng, id, force, mk, m); }
  if (run.rib) return genRib(run, rng);
  const b = run.beam, B = BEAMS[b]; let Eb, rs, tries = 0;
  if (b === 'g') { do { Eb = 0.25 * run.E * Math.pow(0.93 / 0.25, rng.u()); rs = Math.sqrt(mN * mN + 2 * Eb * mN); tries++; } while (tries < 200 && rng.u() > (id ? xsec('g', id, rs) / run._xm : sigInel('g', rs) / 0.6)); if (tries >= 200) return null; }
  else { Eb = run.E + B.m; rs = run.rs; }
  const pb = Math.sqrt(Math.max(0, Eb * Eb - B.m * B.m));
  const L = [], add = (m, sp, q, lead) => { const o = sp === 'X' || sp === 'inv' || sp === 'n' || sp === 'pi0' ? { sp, m, q, code: sp === 'n' ? 4 : 5 } : mk(sp, q); o.m = m; o.lead = lead || 0; L.push(o); return o; };
  let X = null, mX = 0, thr = 0; const TA = TARGETS[run.target].A, Q0 = B.q + (TA < 2 || rng.u() < 0.44 ? 1 : 0);
  const bar = id && P[id].baryon && id !== 'Lc' && id !== 'Xi' && id !== 'Om';
  if (id) { const d = Object.keys(P[id].modes)[0]; thr = THR[d] || 0; mX = id === 'DY' ? run._dyM : sampleMass(id, thr, rng); var bs = b === 'p' ? (rng.u() < 0.5 ? 1 : -1) : b === 'K' ? (rng.u() < 0.45 ? 0.8 : -1) : -1; X = add(mX, 'X', 0, bar ? bs : id === 'Xi' || id === 'Om' ? (b === 'K' ? 0.7 : 0) : 0); X.id = id; }
  // baryons
  const nb = b === 'p' ? 2 : 1;
  for (let i = bar ? 1 : 0; i < nb; i++) { const pr = rng.u() < (b === 'p' ? 0.6 : 0.55); add(pr ? mN : M.n, pr ? 'p' : 'n', pr ? 1 : 0, bar ? -bs : i ? 1 : -1); }
  let exclusive = false;
  if (b === 'g' && id && ['rho', 'omega', 'phi', 'Jpsi', 'psi2', 'eta', 'etap', 'pi0'].includes(id)) exclusive = rng.u() < 0.75;
  if (b === 'pi' || b === 'K') { if (rng.u() < 0.6 && !(id && (P[id].baryon || id === 'K0s' || id === 'Kst') && b === 'K')) { const o = add(b === 'pi' ? mPi : M.K, b === 'pi' ? 'pi' : 'K', -1, 0.75); } }
  if (id && ASSOC[id]) { let as = ASSOC[id]; if (b === 'K') as = as.slice(1); for (const a of as) a === 'K' ? (rng.u() < 0.5 ? add(M.K, 'K', 1) : add(0.4976, 'inv', 0)) : add(1.87, 'inv', 0); }
  if (force === 'K') { add(M.K, 'K', -1).fc = 1; add(M.K, 'K', 1); } else if (force === 'p') { add(mN, 'p', -1).fc = 1; add(mN, 'p', 1); }
  else if (!exclusive) { if (rng.u() < nKm(b, rs) - (b === 'K' ? 0.45 : 0)) { add(M.K, 'K', -1); add(M.K, 'K', 1); } if (rng.u() < nPbar(b, rs)) { add(mN, 'p', -1); add(mN, 'p', 1); } }
  const fA = 1 + 0.06 * (Math.cbrt(TARGETS[run.target].A) - 1);
  if (!exclusive) { let nPi = rng.pois(Math.max(0.3, 1.5 * (nCh(b, rs) * fA - (b === 'p' ? 1.3 : 0.9)) * (id ? 0.75 : 1))); if (!id && nPi === 0 && L.length < 3) nPi = 1; let q = -Q0; for (const o of L) q += o.sp === 'X' ? chargeOf(id) : o.sp === 'inv' ? 0 : o.q;
    for (let i = 0; i < nPi; i++) { const u = rng.u(); if (u < 0.35) add(M.pi0, 'pi0', 0); else { const s = q > 0 ? -1 : q < 0 ? 1 : rng.u() < 0.5 ? 1 : -1; q += s; add(mPi, 'pi', s); } } }
  let sum = 0; for (const o of L) sum += o.m;
  while (sum > rs - 0.01) { let i = L.length - 1; while (i >= 0 && !(L[i].sp === 'pi' || L[i].sp === 'pi0' || (L[i].sp === 'p' && !L[i].lead && !L[i].fc) || (L[i].sp === 'K' && !id && !L[i].fc && !force))) i--; if (i < 0) return null; sum -= L[i].m; L.splice(i, 1); }
  if (L.length < 2) return null;
  // the total charge is that of beam and target: exchange charge with pions first, then with nucleons
  { let q = -Q0; for (const o of L) q += o.sp === 'X' ? chargeOf(id) : o.sp === 'inv' ? 0 : o.q; const turn = (o, sp, c) => { const n = sp === 'n' || sp === 'pi0' ? { sp, m: o.m, q: 0, code: sp === 'n' ? 4 : 5 } : mk(sp, c); for (const k of ['sp', 'q', 'code']) o[k] = n[k]; };
    for (const o of L) { if (!q) break; if (o.fc || o.sp === 'X') continue; const s = Math.sign(q); if (o.sp === 'pi' && o.q === s) { turn(o, 'pi0', 0); o.m = M.pi0; q -= s; } else if (o.sp === 'pi0') { turn(o, 'pi', -s); o.m = mPi; q -= s; } else if (o.sp === 'p' && o.q === 1 && s > 0) { turn(o, 'n', 0); o.m = M.n; q--; } else if (o.sp === 'n' && s < 0) { turn(o, 'p', 1); o.m = mN; q++; } } for (const o of L) { if (!q) break; if (o.fc || o.sp === 'X') continue; if (o.sp === 'K' && o.q === 1 && q > 0) { turn(o, 'pi0', 0); o.sp = 'inv'; o.m = 0.4976; q--; } else if (o.sp === 'inv' && o.m < 0.5 && q < 0) { turn(o, 'K', 1); o.m = M.K; q++; } } let t = 0; for (const o of L) t += o.m; if (t > rs - 0.002) return null; }
  // momenta in the centre of mass
  const ym = Math.log(rs / 0.5), sy = Math.max(0.35, 0.62 * Math.sqrt(Math.log(rs / 1.6 + 1.2)) * Math.min(1.25, 0.55 + 0.25 * Math.log(rs))); let sx = 0, sY = 0, sz = 0;
  for (const o of L) {
    const T = o.sp === 'X' ? 0.15 + 0.055 * o.m : o.m > 0.9 ? 0.18 : 0.15 + 0.02 * o.m; let pt; { const mt = o.m - T * (Math.log(1 - rng.u()) + Math.log(1 - rng.u()) * 0.5); pt = Math.sqrt(Math.max(0, mt * mt - o.m * o.m)); }
    if (exclusive) pt = Math.sqrt(-Math.log(1 - rng.u()) / (id === 'Jpsi' ? 1.6 : 5));
    const f = 2 * Math.PI * rng.u(), yb = Math.max(0.05, Math.log(rs / Math.max(0.94, o.m)) - 0.1);
    let y = o.lead ? o.lead * yb * (0.45 + 0.5 * rng.u()) : clamp(rng.g() * sy * Math.min(1, yb / ym + 0.1), -yb, yb); if (exclusive && o.sp === 'X') y = 1.2 * yb + 0.3; if (id && b === 'g' && o.sp === 'X' && !exclusive && !o.lead) y += 0.35 * yb; if ((b === 'pi' || b === 'K') && !o.lead) y += 0.25;
    const mt = hyp(o.m, pt); o.px = pt * Math.cos(f); o.py = pt * Math.sin(f); o.pz = mt * Math.sinh(y); sx += o.px; sY += o.py; sz += o.pz;
  }
  let sp = 0; for (const o of L) sp += Math.hypot(o.px, o.py, o.pz) + 1e-9; for (const o of L) { const w = (Math.hypot(o.px, o.py, o.pz) + 1e-9) / sp; o.px -= w * sx; o.py -= w * sY; o.pz -= w * sz; }
  // common rescaling so that energies add up to sqrt(s)
  let k = 1; for (let i = 0; i < 12; i++) { let F = -rs, dF = 0; for (const o of L) { const p2 = o.px * o.px + o.py * o.py + o.pz * o.pz, E = Math.sqrt(o.m * o.m + k * k * p2); F += E; dF += k * p2 / E; } const st = F / Math.max(1e-9, dF); k = Math.max(1e-3, k - st); if (Math.abs(F) < 1e-6) break; }
  const g = (Eb + mN) / rs, bz = pb / (Eb + mN);
  for (const o of L) { o.px *= k; o.py *= k; o.pz *= k; o.E = Math.sqrt(o.m * o.m + o.px * o.px + o.py * o.py + o.pz * o.pz); const pz = g * (o.pz + bz * o.E); o.E = g * (o.E + bz * o.pz); o.pz = pz; }
  return { L, X, Eb };
}

/* ---------- reconstruction ---------- */
const ALT = { e: [2], mu: [2], pi: [3, 4], K: [2, 4], p: [2, 3], d: [4, 3], t: [5, 4], h3: [4, 5], h4: [5, 7] };
function reco(S, run, part, o, rng) {
  const p = part.p0, m = part.m, beta = p / hyp(p, m);
  if (part.code === 0 || (part.code === 4 && o.ec) || (o.ec && !o.veto && part.code === 3)) { // neutral-looking cluster
    const ec = o.ec; if (!ec || ec.E < 0.02 + 3 * ECAL[ec.v.it.mat].noise) return null;
    const r = ecalRes(ec.v.it, ec.E), sp = ecalPos(ec.v.it, ec.E), D = Math.hypot(ec.x, ec.y, ec.z);
    return { k: 0, E: ec.E * (1 - 0.06 * r.leak), sE: r.s, sa: sp / D, dx: ec.x / D, dy: ec.y / D, dz: ec.z / D, sep: 1.3 * Math.max(ec.v.it.cell / 100, 0.9 * ECAL[ec.v.it.mat].RM / 100) / D, cal: ec.v.idx, fake: part.code !== 0, D };
  }
  if (!part.q) return null;
  const ghost = o.nreal < 3; if (ghost && !(o.mu && part.code === 3)) return null;
  const f = fitTrack(o, p / Math.abs(part.q), beta, part.prompt, ghost || o.ghost && o.mu); if (!f || f.bad) return null;
  f.sk = Math.hypot(f.sk, 0.003); f.sb = Math.hypot(f.sb, 1e-4); f.sn = Math.hypot(f.sn, 1e-4); // alignment and field map
  if (o.eloss) f.sk = Math.hypot(f.sk, 0.1 * o.eloss / p);
  if (part.code === 1 && o.brem) f.sk = Math.hypot(f.sk, Math.min(0.35 * Math.sqrt(o.brem), 0.9 * o.brem));
  const si = SP.indexOf(part.sp), t = { k: 1, q: part.q, si, p, dx: part.px / p, dy: part.py / p, dz: part.pz / p, sk: f.sk, sb: f.sb, sn: f.sn, ip: f.ip, bd: o.bdir || [1, 0, 0], d: new Float32Array(NS), fm: 0, fe: 0, mu: o.mu, ghost, ew: 1, hasE: false };
  // particle identification: separation in standard deviations between the true species and each hypothesis
  const Rg = p / Math.abs(part.q), nh = S.ion ? NS : 6, d2 = new Float64Array(NS * NS), addSep = (fn, s, cap) => { const v = []; for (let i = 0; i < nh; i++) v.push(fn(SPM[i], Rg * SPZ[i], SPZ[i])); for (let a = 0; a < nh; a++) for (let b = a + 1; b < nh; b++) { let d = Math.abs(v[a] - v[b]) / s; if (d > cap) d = cap; d2[a * NS + b] += d * d; } };
  let tl = 0, ts = 0; for (let i = 0; i < o.tof.length; i += 2) if (o.tof[i] > 0.6 && o.tof[i] > tl) { tl = o.tof[i]; ts = o.tof[i + 1]; }
  if (tl) { const s = Math.hypot(ts, S.st0, tl / C * f.sk * m * m / (p * p) * 0.5); addSep((mm, p) => tl / C * hyp(1, mm / p), s, 9); if (Math.sqrt(d2[si]) > 3.5) t.te = 1; t.tl = tl; t.tt = tl / (beta * C); t.ts = Math.hypot(ts, S.st0); }
  if (o.dedx.length) { let w = 0; for (const s of o.dedx) w += 1 / (s * s); const z = Math.abs(part.q), s = Math.sqrt(1 / w + 0.035 ** 2), ref = z * z * bethe(Math.max(0.15, p / m)); addSep((mm, p, z) => z * z * bethe(Math.max(0.15, p / mm)) / ref, s, 8); }
  let fe = 1, eTag = 0;
  for (const c of o.ch) { const ang = (mm, q = p) => { const b = q / hyp(q, mm); return b * c.n > 1 ? Math.acos(1 / (b * c.n)) : 0; }, tm = Math.acos(1 / c.n), np = (mm, q = p, z = 1) => z * z * c.npe * (Math.sin(ang(mm, q)) / Math.sin(tm)) ** 2;
    if (c.sth) { addSep((mm, q, z) => 2 * Math.sqrt(np(mm, q, z) + 0.4) * 0.8, 1, 5); const n = Math.max(1, np(m)); if (np(m) > 3) addSep((mm, q, z) => np(mm, q, z) > 1 ? ang(mm, q) : ang(m), Math.hypot(c.sth / Math.sqrt(n), 0.25 * c.sth, 0.0002), 7); }
    else addSep((mm, q, z) => 2 * Math.sqrt(np(mm, q, z) + 0.4) * 0.9, 1, 5);
    if (np(M.pi) < 0.3 && np(M.e) > 4) { fe *= c.sth ? 0.003 : 0.01; eTag = 1; } }
  if (o.trd) { const g = p / M.e; if (g > 1000) { const s = Math.min(4.5, 1.3 * Math.sqrt(o.trd)); for (let a = 2; a < nh; a++) d2[a] += s * s; fe *= 0.02; eTag = 1; } }
  if (o.ec) { t.hasE = true; if (p > 0.15) { const r = ecalRes(o.ec.v.it, Math.max(0.1, p)), s = Math.min(4.5, 0.62 / Math.hypot(r.s, f.sk, 0.03)); for (let a = 1; a < nh; a++) d2[a] += s * s; fe *= 0.008; eTag = 1; } }
  if (o.mu || o.muT < 0.05) { const s = 5; for (let a = 2; a < nh; a++) d2[NS + a] += s * s; d2[1] += s * s; }
  for (let b = 0; b < NS; b++) t.d[b] = b === si ? 0 : b < nh ? Math.sqrt(d2[Math.min(si, b) * NS + Math.max(si, b)]) : 99;
  { let mn = 99; for (const a of ALT[part.sp]) if (a !== si) mn = Math.min(mn, t.d[a]); t.dn = mn; }
  // residual misidentification that no cut removes
  const dec = part.code === 3 && part.sp !== 'p' ? 0.35 * Math.min(1, (o.sd || Math.min(o.L, 8)) * m / (p * (part.sp === 'K' ? 3.711 : 7.8045))) : 0;
  t.fm = o.mu ? Math.min(1, o.muT + dec) : 0; t.fe = eTag ? fe * (t.te ? 0.08 : 1) : 1; t.eTag = eTag; if (ghost) t.ew = Math.min(1, o.muT + dec);
  return t;
}
// Trigger decision from detector-level quantities (probability, since misidentified hadrons carry weights)
export const TRIG = {
  mb: { name: 'Minimum bias', need: 'any fast detector', text: 'Records every interaction that lights up a fast detector. Honest, but the crates saturate quickly.' },
  mult: { name: 'Two charged hits', need: 'plastic or MRPC', text: 'At least two hits in the timing detectors.' },
  esum: { name: 'Calorimeter energy', need: 'calorimeter', text: 'Total calorimeter energy above 25 % of the beam energy, at least 0.3 GeV and at most 3 GeV.' },
  ee: { name: 'Electron pair', need: 'calorimeter plus Cherenkov or TRD', text: 'Two electron candidates.' },
  mumu: { name: 'Muon pair', need: 'muon system', text: 'Two tracks through the muon system. The only sensible trigger at full intensity.' },
  cent: { name: 'Central collisions', need: 'plastic or MRPC, ion beam', ion: true, text: 'Ion beams only: keeps the 30 % of collisions with the highest multiplicity in the timing detectors.' },
  vtx: { name: 'Displaced vertex', need: 'silicon', text: 'Online track finding for vertices away from the target. Needs silicon and digital link crates.' },
};
function trigP(ev, trig, run) {
  if (run.ion) { const f = ev.f, sig = ev.solo, n = ev.sc / f; let a = 0; const pair = l => { a = 0; let s = 1, k = 0; for (const [w, d] of l) if (d) { s *= w; k++; } else a += w / f; return k >= 2 ? s : 1 - (1 + a) * Math.exp(-a); };
    switch (trig) { case 'mb': case 'mult': return sig ? run._tb ?? 1 : n >= 2 ? 1 : 0; case 'cent': return (sig ? run._tb ?? 1 : n >= 2 ? 1 : 0) / (1 + Math.exp((ev.c - 30) / 2.5)); case 'esum': return sig ? run._te ?? 1 : ev.ecE / f > 2 ? 1 : 0; case 'mumu': return pair(ev.muw); case 'ee': return pair(ev.ew); case 'vtx': return ev.disp ? 0.7 : 0.15; } return 0; }
  switch (trig) {
    case 'cent': case 'mb': return ev.sc > 0 || ev.ecE > 0.05 ? 1 : 0;
    case 'mult': return ev.sc >= 2 ? 1 : 0;
    case 'esum': return ev.ecE > clamp(0.25 * run.E, 0.3, 3) ? 1 : 0;
    case 'mumu': { let a = 0, b = 0; for (const w of ev.muw) { b = b + a * w; a = Math.min(1, a + w); } return Math.min(1, b); }
    case 'ee': { let a = 0, b = 0; for (const w of ev.ew) { b = b + a * w; a = Math.min(1, a + w); } return Math.min(1, b); }
    case 'vtx': return ev.disp ? 0.7 : ev.nt >= 2 ? 0.012 : 0.0005;
  } return 0;
}
/* Simulate one interaction. Returns reconstructed objects, trigger inputs, optional display paths. */
export function simEvent(S, run, rng, id, mode, force, disp, need) {
  let g; const only = mode === 'pi0s'; if (run.ion && mode === 'dal') { const w = force || 'pi0'; g = genEvent(run, rng, w); g.f = 1; g.L = [{ ...g.L[0], sp: 'pi0' }]; g.X = null; } else g = genEvent(run, rng, id, mode === 'dal' ? null : force); if (!g) return null;
  const parts = [], tz = (rng.u() - 0.5) * run.thick / 100, xb = 0.001 * rng.g(), yb = 0.001 * rng.g();
  for (const o of g.L) { o.x = xb; o.y = yb; o.z = tz; if (only && o.sp !== 'pi0') continue;
    if (o.sp === 'X') { for (const d of decay(o, mode, rng)) parts.push(d); }
    else if (o.sp === 'pi0') { if (mode === 'dal' && !g.dal) { g.dal = 1; g.X = { id: force || 'pi0', m: force ? P[force].m : o.m, px: o.px, py: o.py, pz: o.pz, E: hyp(force ? P[force].m : o.m, Math.hypot(o.px, o.py, o.pz)), x: xb, y: yb, z: tz }; for (const d of decay(g.X, 'dal', rng)) parts.push(d); continue; }
      if (run.ion && !only && !id) { const pe = 0.0117 + 0.4 * run.thick / TARGETS[run.target].X0 * 0.78, bw = pe / 0.2 * 0.3; if (rng.u() < 0.2) { for (const d of decay({ id: 'pi0', m: o.m, px: o.px, py: o.py, pz: o.pz, E: o.E, x: xb, y: yb, z: tz }, 'dal', rng)) if (d.sp === 'e') { d.sig = 0; d.bw = bw; parts.push(d); } } }
      const a = decay({ id: 'pi0', m: o.m, px: o.px, py: o.py, pz: o.pz, E: o.E, x: xb, y: yb, z: tz }, 'gg', rng); for (const d of a) { d.sig = 0; d.pi0 = o; parts.push(d); } }
    else if (o.code !== 5) { o.sig = 0; o.prompt = true; parts.push(o); } }
  const ev = { obj: [], sc: 0, ecE: 0, muw: [], ew: [], nt: 0, disp: false, X: g.X, hit: null, w: 1, c: g.c || 0, N: g.N || 0, f: g.f || 1, psi: g.psi || 0, solo: !!run.ion && (!!id || mode === 'dal' || !!(force && force.sp)) }; if (run.ion) for (const v of S.vols) v.ev = v.hpn ? Math.exp(-v.hpn * g.N) : 1; const hits = S._hits; let nSig = 0, left = 0, ueStart = false; if (need) { parts.sort((a, b) => b.sig - a.sig); for (const d of parts) if (d.sig) left++; }
  for (const d of parts) {
    if (need) { if (d.sig) left--; else if (!ueStart) { ueStart = true; if (nSig < need || run.trig === 'mumu' || run.trig === 'ee' && !run._ue) break; } if (nSig + left + (d.sig ? 1 : 0) < need) break; }
    d.p = d.p0 = Math.hypot(d.px, d.py, d.pz); if (d.p < 0.03) continue;
    const path = disp ? [] : null, o = transport(S, rng, d, path);
    if (hits && o.rate) for (const i of o.rate) hits[i] += 1 / ev.f;
    ev.sc += o.sc; if (o.ec) ev.ecE += o.ec.E;
    const r = reco(S, run, d, o, rng);
    if (disp) disp.push({ sp: d.sp, q: d.q, path, ec: o.ec ? { E: o.ec.E, x: o.ec.x, y: o.ec.y, z: o.ec.z } : null, sig: d.sig, ok: !!r });
    if (d.sig === 1 && !d.prompt && r && r.k) ev.disp = true;
    if (!r) continue;
    if (r.k) { if (!d.bw) ev.nt++; if (r.mu) { const w = d.code === 2 ? 0.97 : r.fm; ev.muw.push(run.ion ? [w, d.sig] : w); } if (r.eTag) { const w = (d.code === 1 ? 0.92 : r.fe) * (d.bw || 1); ev.ew.push(run.ion ? [w, d.sig] : w); } if (r.ghost && !r.mu) continue; }
    if (d.bw) r.ew *= d.bw; r.sig = d.sig; r.sub = d.sub || 0; r.pi0 = d.pi0 || null; r.X = d.sig ? g.X : null; r.fc = d.fc || 0; ev.obj.push(r); if (d.sig) nSig++;
  }
  ev.gen = g.L; ev.pt = trigP(ev, run.trig, run); if (ev.solo) ev.k0 = g.L[0]._k;
  return ev;
}

/* ---------- run-level numbers: rates, dead time, luminosity ---------- */
export function prepRun(items, cover, run, opt = {}) {
  const S = buildSetup(items, cover, opt), T = TARGETS[run.target], ion = isIon(run.beam);
  beamHits(S, run.beam, run.E); run.rs = rsOf(run.beam, run.E); const nT = Math.min(3, run.thick / T.lam * 1); // interaction lengths (hadronic)
  let sInel; if (run.beam === 'g') { let a = 0, b = 0; for (let i = 0; i < 60; i++) { const E = 0.25 * run.E * Math.pow(0.93 / 0.25, (i + 0.5) / 60), rs = Math.sqrt(mN * mN + 2 * E * mN); a += sigInel('g', rs); b++; } sInel = a / b; } else sInel = sigInel(run.beam, run.rs);
  if (ion) { initIon(run); S.ion = true; sInel = run.ion.sig; } else run.ion = null; run.rib = isRib(run.beam) ? RX[run.beam] : null; if (run.rib) sInel = sigmaReac(run.beam, run.target);
  const alpha = ion || run.rib ? 0 : run.beam === 'g' ? 0.92 : 0.71, nuc = run.thick * T.rho / T.A * 6.022e23, sA = sInel * 1e-27 * Math.pow(T.A, alpha);
  const pInt = 1 - Math.exp(-nuc * sA); const I = Math.pow(10, run.logI), Rint = I * pInt * (run.beam === 'g' ? Math.exp(-0.4 * run.thick / T.X0) : 1);
  run._sInel = sInel; run._alpha = alpha; run._pInt = pInt; run.Rint = Rint; run.nucl = nuc;
  // pilot sample for occupancy and trigger rate
  const rng = RNG(hash('pilot' + (run.seed || 1))); S._hits = new Float64Array(S.vols.length); let n = 0, tp = 0, trk = 0; const N = ion ? Math.round((opt.pilot || 700) / 5) : opt.pilot || 700; let sN = 0, tb = 0, te = 0;
  for (let i = 0; i < N; i++) { const ev = simEvent(S, run, rng); if (!ev) continue; n++; tp += ev.pt; trk += ev.nt / ev.f; if (ion) { sN += ev.N; tb += ev.sc / ev.f >= 2; te += ev.ecE / ev.f > 2; } }
  if (ion) { run._tb = tb / Math.max(1, n); run._te = te / Math.max(1, n); }
  if (run.trig === 'mb' || run.trig === 'mult' || run.trig === 'esum' || run.trig === 'cent') tp = tp / Math.max(1, n); else tp = tp / Math.max(1, n) + (run.trig === 'vtx' ? 0 : 1e-8);
  run.occ = []; run.blocked = null;
  const emBg = run.beam === 'g' ? 1e-3 : 0; // electromagnetic halo
  const inB = S.vols.filter(v => v.inBeam).sort((a, b) => a.c[2] - b.c[2]); let surv = 1; for (const v of inB) { v.bs = surv; if (v.c[2] > 0 || v.lam > 0.3) surv *= Math.exp(-v.lam); surv = Math.max(surv, 2e-6); }
  for (const v of S.vols) {
    const h = S._hits[v.idx] / Math.max(1, n); let r = h * Rint + I * emBg * (v.d.area ? Math.min(1, 0.02 / (0.02 + Math.hypot(v.c[0], v.c[1]) + 0.2)) * 0.02 : 0) + (run.beam !== 'g' && run.beam !== 'p' ? 0 : 0);
    if (ion && v.d.chan && v.on > 0) { let nc = v.d.chan * v.on; if (v.type === 'si') nc /= 2 * v.it.layers; else if (v.type === 'gem' || v.type === 'dc' || v.type === 'straw') nc /= v.d.n; else if (v.type === 'tpc') nc = nc * 12; else if (v.type === 'rich' || v.type === 'trd') nc /= 5; else if (v.type === 'ecal') nc /= 4; else if (v.type === 'mrpc') nc *= 2.5; v.hpn = 0.8 * S._hits[v.idx] / Math.max(1, sN) / Math.max(1, nc / 2); }
    if (v.inBeam) r += I * v.bs * (run.beam === 'g' ? 0.01 * Math.min(1, v.X0 + 0.02) : 1);
    let e = 1; if (v.d.tau && v.on > 0) { let nch = v.d.chan || 1; if (v.type === 'si') nch = nch / v.it.layers / 2; if (v.type === 'gem' || v.type === 'dc' || v.type === 'straw') nch = nch / v.d.n; if (v.type === 'tpc') nch = 1; if (v.type === 'trd' || v.type === 'rich') nch = nch / 6; if (v.type === 'ecal') nch = nch / 4; if (v.type === 'cher') nch /= 2; if (v.type === 'muon') nch /= 6;
      const hot = v.type === 'tpc' ? 0.02 : v.inBeam ? Math.min(nch, 4) : nch / 3; const mu = ion && v.type === 'tpc' ? 0.6 * Rint * v.d.tau * 1e-9 : r * v.d.tau * 1e-9 / Math.max(1, hot); e = Math.exp(-mu); if (v.d.areaRate) e *= Math.exp(-r / (v.d.areaRate * v.d.area)); }
    if (v.inBeam && v.c[2] < 0 && (v.lam > 0.05 || v.X0 > 0.3)) run.blocked = v.id;
    v.eff = e; v.rate = r; run.occ.push({ id: v.id, type: v.type, rate: r, eff: e, beam: v.inBeam, crowd: v.hpn ? Math.exp(-v.hpn * npart(run.ion.Am, 5)) : 1 });
  }
  S._hits = null;
  run.ftrig = tp; run.Rtrig = Rint * tp; const cap = opt.daqRate || 0; run.live = cap ? 1 / (1 + run.Rtrig / cap) : 0; run.daq = cap;
  run.uptime = 0.72; run.nInt = Rint * 86400 * run.uptime * run.days; run.meanTracks = trk / Math.max(1, n);
  return S;
}
// expected number of produced states times branching fraction, before acceptance
export function produced(run, id, mode) {
  const X = P[id], T = TARGETS[run.target]; let s;
  if (run.ion) { if (X.hot) return { sig: 1, n: X.sys === run.beam && run.beam === run.target ? run.nInt : 0 }; const y = X.tof ? mode === 'tof' || !X.y ? X.yn : X.y : id; const k = y ? meanY(y, run.rs, run.ion.Am) : 0; return { sig: k, n: run.nInt * k * (mode && !X.tof ? X.modes[mode] || 0 : 1) }; }
  if (X.star) return { sig: 1, n: X.sys === run.beam ? run.nInt : 0 }; if (X.ion || run.rib) return { sig: 0, n: 0 };
  if (X.tof) { const k = id === 'tK' ? nKm(run.beam, run.rs) : id === 'tp' ? nPbar(run.beam, run.rs) : Math.max(0.2, 0.6 * nPi0(run)); return { sig: run._sInel * k, n: run.nInt * k }; }
  if (run.beam === 'g') { let a = 0; run._xm = 1e-30; for (let i = 0; i < 60; i++) { const E = 0.25 * run.E * Math.pow(0.93 / 0.25, (i + 0.5) / 60), x = xsec('g', id, Math.sqrt(mN * mN + 2 * E * mN)); a += x / 60; run._xm = Math.max(run._xm, x); } s = a; } else s = id === 'pi0' ? 0 : xsec(run.beam, id, run.rs);
  if (id === 'pi0') s = run._sInel * nPi0(run); if (id === 'pi0' && run.beam === 'g') run._xm = 1;
  const hard = ['D0', 'Dp', 'Lc', 'Jpsi', 'psi2', 'chi1', 'chi2', 'Y1', 'Y2', 'Y3', 'Ax'].includes(id), al = hard ? 0.95 : P[id].baryon || id === 'phi' || id === 'K0s' ? 0.82 : run._alpha;
  return { sig: s, n: run.nInt * s / run._sInel * Math.pow(T.A, al - run._alpha) * (mode ? (X.modes[mode] || 0) : 1) };
}
export const nPi0 = run => run.ion ? meanY('pi0', run.rs, run.ion.Am) : Math.max(0.15, 0.525 * (nCh(run.beam, run.rs) - (run.beam === 'p' ? 1.3 : 0.9)));
