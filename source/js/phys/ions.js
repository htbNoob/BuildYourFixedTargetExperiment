// Nucleus-nucleus collisions: geometry, yields, spectra, flow, and the properties of the hot zone.
// Yields per participating nucleon follow HADES, FOPI, KaoS, E895/E802, NA49 and STAR fixed-target data,
// interpolated in the nucleon-nucleon centre-of-mass energy.
import { P, M, BEAMS, TARGETS, xsec, SECRET } from './data.js';
const mN = M.p, NODE = [2.42, 2.7, 3.3, 4.86, 8.8, 17.3], LN = NODE.map(Math.log);
const ip = (t, rs, log = true) => { const x = Math.log(rs); let i = 0; while (i < 4 && x > LN[i + 1]) i++; const f = Math.max(-0.7, Math.min(1.15, (x - LN[i]) / (LN[i + 1] - LN[i]))); return log ? Math.exp(Math.log(t[i]) + f * (Math.log(t[i + 1]) - Math.log(t[i]))) : t[i] + f * (t[i + 1] - t[i]); };
const Y = { // multiplicity per participant at 190 participants
  Kp: [1.6e-4, 1e-3, 0.012, 0.066, 0.19, 0.28], Km: [1e-6, 1.6e-5, 7e-4, 0.011, 0.055, 0.143], Lam: [4.3e-4, 1.5e-3, 0.014, 0.05, 0.125, 0.125], phi: [5.2e-7, 5e-6, 1e-4, 2e-3, 0.0073, 0.0234],
  Xi: [1e-7, 8e-7, 1.5e-4, 1.5e-3, 0.0085, 0.0113], Om: [1e-10, 4e-9, 4e-7, 2e-5, 2e-4, 4e-4], H3L: [1.5e-6, 8e-6, 4e-5, 5e-5, 2.5e-5, 1e-5], H4L: [1.2e-6, 5e-6, 1.8e-5, 6e-6, 1.2e-6, 1e-7],
  eta: [0.015, 0.03, 0.05, 0.07, 0.08, 0.085], rho: [2e-3, 6e-3, 0.02, 0.045, 0.08, 0.1], omega: [6e-4, 2.5e-3, 0.012, 0.035, 0.06, 0.08], etap: [1e-6, 2e-5, 5e-4, 3e-3, 6e-3, 8e-3], // these four per neutral pion
  p: [0.256, 0.27, 0.31, 0.37, 0.39, 0.38], d: [0.095, 0.08, 0.062, 0.02, 6e-3, 2e-3], t: [0.029, 0.021, 0.011, 1.2e-3, 1.2e-4, 1.1e-5], h3: [0.017, 0.013, 8e-3, 1.1e-3, 1.2e-4, 1.1e-5], h4: [0.008, 5e-3, 1.8e-3, 5e-5, 1e-6, 1e-8], pbar: [1e-12, 1e-10, 1e-7, 1e-4, 1.5e-3, 0.012],
};
const T0 = [0.062, 0.068, 0.08, 0.105, 0.115, 0.13], B0 = [0.30, 0.31, 0.35, 0.39, 0.40, 0.41], TR = [0.072, 0.083, 0.105, 0.135, 0.165, 0.2], V1 = [0.46, 0.38, 0.25, 0.12, 0.03, 0.015], V2 = [-0.095, -0.07, -0.02, 0.02, 0.03, 0.04];
export const regimeOf = E => E < 2 ? 0 : E < 15 ? 1 : 2;
/* Kurtosis times variance of the net-proton number: a slow fall with baryon density, and a dip and peak where the critical endpoint is passed. */
export const kurtOf = (sys, mu) => { const a = BEAMS[sys].A < 150 ? 0.5 : 1, d = mu - SECRET.mu; return 1 - 0.95 * mu + a * (2.9 * Math.exp(-0.5 * (d / 0.03) ** 2) - 0.75 * Math.exp(-0.5 * ((d + 0.085) / 0.04) ** 2)); };
export const systemOf = (beam, target) => BEAMS[beam]?.ion && beam === target ? beam : null;
export const isIon = b => !!BEAMS[b]?.ion;
// geometry
const amax = (a, b) => { const s = Math.min(a, b), l = Math.max(a, b); return s + Math.min(l, 1.5 * Math.pow(s, 2 / 3) * Math.cbrt(l)); };
export const sigAA = (beam, target) => { const a = Math.cbrt(BEAMS[beam].A), b = Math.cbrt(TARGETS[target].A); return 10 * Math.PI * (1.2 * (a + b) - 0.5 + (Math.min(a, b) < 1.5 ? 0.3 : 0.6)) ** 2 * (Math.min(a, b) < 1.5 ? 0.8 : 1); }; // mb
export const npart = (Am, c) => Am * 0.9 * Math.exp(-c / 28); // c: centrality percentile
export const ncoll = N => Math.max(1, 0.3 * Math.pow(N, 4 / 3));
export const fracInt = (beam, target, thick) => { const T = TARGETS[target]; return isIon(beam) ? 1 - Math.exp(-thick * T.rho / T.A * 6.022e-4 * sigAA(beam, target)) : 1 - Math.exp(-thick / T.lam); };
const pions = (rs, N) => { const F = Math.pow(Math.max(0.02, rs - 2 * mN), 0.75) / Math.pow(rs, 0.25); return Math.max(0.012, rs < 2.42 ? 0.13 * Math.pow(Math.max(0.05, (rs - 2.0) / 0.42), 1.5) : 1.25 * F - 0.5); };
const alpha = (id, rs) => (['Kp', 'Km', 'Lam', 'phi', 'Xi', 'Om', 'H3L', 'H4L', 'K0s', 'Kst', 'S1385', 'L1520', 'Sig0', 'f2p'].includes(id) ? 1 + 0.42 * Math.min(1, Math.pow(2.5 / rs, 1.3)) + (id === 'Xi' || id === 'Om' ? 0.12 : 0) : 1);
const HARD = ['D0', 'Dp', 'Lc', 'Jpsi', 'psi2', 'chi1', 'chi2', 'Y1', 'Y2', 'Y3', 'Ax'];
/* mean number of particles in a collision with N participants */
export function yieldN(id, rs, N) {
  const s = Math.pow(N / 190, alpha(id, rs) - 1) * N, n0 = () => pions(rs, N) * N * 0.36;
  switch (id) {
    case 'pi0': return n0(); case 'pip': return pions(rs, N) * N * (0.24 + 0.08 * Math.min(1, rs / 8)); case 'pim': return pions(rs, N) * N * (0.40 - 0.08 * Math.min(1, rs / 8));
    case 'eta': case 'rho': case 'omega': case 'etap': return n0() * ip(Y[id], rs); case 'K0s': return s * 0.5 * (0.9 * ip(Y.Kp, rs) + ip(Y.Km, rs)); case 'Kst': return s * 0.22 * ip(Y.Kp, rs) * Math.min(1, Math.pow(rs / 5, 3));
    case 'Sig0': return s * 0.3 * ip(Y.Lam, rs); case 'S1385': return s * 0.05 * ip(Y.Lam, rs); case 'L1520': return s * 0.045 * ip(Y.Lam, rs) * Math.min(1, Math.pow(rs / 4, 2)); case 'Dpp': return N * 0.075; case 'f2': return n0() * 0.35 * ip(Y.omega, rs) * Math.min(1, (rs / 9) ** 2); case 'f2p': return s * 0.12 * ip(Y.phi, rs); case 'G0': return N * xsec('p', 'G0', rs) / 150;
    case 'RAD': return n0() * ip([1.6e-5, 1.9e-5, 2.6e-5, 4e-5, 7e-5, 1.2e-4], rs) * Math.pow(N / 190, 0.35);
  }
  if (id === 'Ax') return SECRET.eps2 * 2 * 0.3936 * (1 - (P.Ax.m / P.eta.m) ** 2) ** 3 * yieldN('eta', rs, N); if (HARD.includes(id)) return ncoll(N) * xsec('p', id, rs) / 30 * (id === 'Jpsi' ? 0.65 : id === 'psi2' ? 0.3 : id === 'chi1' || id === 'chi2' ? 0.45 : 1);
  return Y[id] ? s * ip(Y[id], rs) : 0;
}
export const meanY = (id, rs, Am) => { let a = 0; for (let i = 0; i < 25; i++) a += yieldN(id, rs, npart(Am, 2 + 4 * i)) / 25; return a; };
/* true properties of the fireball in central collisions */
export const hotTruth = (sys, rs) => { const A = BEAMS[sys].A, sm = A < 150 ? 1 : 0; return { tkin: ip(T0, rs, false) * (1 + 0.05 * sm), beta: ip(B0, rs, false) * (1 - 0.06 * sm), trad: ip(TR, rs, false) * (1 - 0.03 * sm), npi: pions(rs, 300) * (1 + 0.07 * sm), v1: ip(V1, rs, false) * (1 - 0.12 * sm), v2: ip(V2, rs, false) * (1 - 0.2 * sm), kurt: kurtOf(sys, muB(rs)) }; };
export const muB = rs => 1.3075 / (1 + 0.288 * rs), rsOfMu = mu => (1.3075 / mu - 1) / 0.288; // chemical freeze-out systematics (Andronic et al. 2018)
export const Tcross = mu => 0.1565 * (1 - 0.0158 * (mu / 0.1565) ** 2); // crossover line of lattice QCD: 156.5 MeV at zero density, curvature 0.0158
export const TeffOf = (h, m) => h.tkin + m * h.beta * h.beta;
export const initIon = run => { const b = BEAMS[run.beam], T = TARGETS[run.target]; run.ion = { A: b.A, Am: amax(b.A, T.A), sig: sigAA(run.beam, run.target), h: hotTruth(run.beam, run.rs), yc: Math.acosh((run.E + mN) / mN) / 2 }; return run.ion; };
/* rapidity distribution in the centre of mass and mT spectrum of one particle */
const LIGHT = new Set(['d', 't', 'h3', 'h4', 'H3L', 'H4L']);
export function kinem(run, rng, m, kind, bary) {
  const I = run.ion, h = I.h, yc = I.yc, T = kind === 'RAD' ? 1.1 * h.trad : TeffOf(h, Math.min(m, kind === 'hard' ? 1 : 3)) , lnS = Math.log(run.rs / (2 * mN));
  let sy = bary ? Math.sqrt(0.55 * T / m + 0.42 * Math.min(lnS, 0.9)) : m < 0.3 ? 0.95 * Math.sqrt(lnS + 0.28) : Math.sqrt(0.8 * T / m + 0.72 * lnS); const D = bary === 1 ? Math.max(0, yc - 0.9) * 0.55 : 0; let y; const ym = yc + (m < 0.6 ? 0.6 : 0.15); let g = 0; do { y = rng.g() * sy + (D ? (rng.u() < 0.5 ? D : -D) : 0); } while (Math.abs(y) > ym && g++ < 20);
  const mt = m + (rng.u() < m / (m + T) ? rng.exp() * T : (rng.exp() + rng.exp()) * T); const low = m < 0.2 && rng.u() < 0.18 ? m + 0.035 * rng.exp() : mt; // pions from resonance decays add a soft component
  return { y, mt: low, pt: Math.sqrt(Math.max(0, low * low - m * m)) };
}
// flat sampling in rapidity and transverse mass, for efficiency maps
const window_ = (run, rng, m) => { const W = run._win, y = W.y[0] + (W.y[1] - W.y[0]) * rng.u(), mt = m + W.mt * rng.u(); return { y, mt, pt: Math.sqrt(mt * mt - m * m) }; };
export const cenW = c => Math.min(1.1, (0.25 + 4 * (c / 100) * Math.exp(1 - 4 * c / 100) * 0.9) / 1.13);
const azi = (run, rng, y, psi, c, k) => { if (!k) return 2 * Math.PI * rng.u(); const h = run.ion.h, w = cenW(c), v1 = Math.max(-0.45, Math.min(0.45, k * h.v1 * w * y / run.ion.yc)), v2 = k * h.v2 * w; let f; const mx = 1 + 2 * Math.abs(v1) + 2 * Math.abs(v2); do { f = 2 * Math.PI * rng.u(); } while (rng.u() * mx > 1 + 2 * v1 * Math.cos(f) + 2 * v2 * Math.cos(2 * f)); run._phi = f + psi; return f + psi; };
/* One collision. Only a random share f of the particles is followed in crowded events; pairs carry the weight 1/f². */
export function genIon(run, rng, id, force, mk, mX) {
  const I = run.ion, rs = run.rs, L = [], g = Math.cosh(I.yc), sh = Math.sinh(I.yc); let c, N;
  if (run._win) { c = run._win.c[0] + (run._win.c[1] - run._win.c[0]) * rng.u(); N = npart(I.Am, c); }
  const at = run._win ? null : id && id !== 'DY' ? id : force && force.y ? force.y : null;
  if (at) { const top = yieldN(at, rs, npart(I.Am, 0)); let n = 0; do { c = 100 * rng.u(); N = npart(I.Am, c); } while (rng.u() * top > yieldN(at, rs, N) && n++ < 400); } else if (!run._win) { c = 100 * rng.u(); N = npart(I.Am, c); }
  const psi = 2 * Math.PI * rng.u();
  const put = (o, kind, bary, fl) => { const k = o._k = run._win ? window_(run, rng, o.m, bary) : kinem(run, rng, o.m, kind, bary), f = azi(run, rng, k.y, psi, c, fl), ch = Math.cosh(k.y), s = Math.sinh(k.y); o.px = k.pt * Math.cos(f); o.py = k.pt * Math.sin(f); const pz = k.mt * s, E = k.mt * ch; o.pz = g * pz + sh * E; o.E = g * E + sh * pz; L.push(o); return o; };
  let X = null, fr = 1;
  if (id) { const Q = P[id]; X = put({ sp: 'X', id, m: mX, q: 0, code: 5 }, id === 'DY' || HARD.includes(id) ? 'hard' : id, Q.baryon ? (LIGHT.has(id) ? 1 : 2) : 0, LIGHT.has(id) ? 2 : Q.baryon ? 0.7 : 0); }
  else if (force && force.sp) { const o = mk(force.sp, force.q); o.fc = 1; put(o, force.sp, force.sp === 'p' || LIGHT.has(force.sp) ? (force.q > 0 ? 1 : 2) : 0, force.q > 0 && o.m > 0.9 ? 1 : 0); }
  if (!id && !(force && force.sp) || run._ue && (id === 'Lam' || id === 'Jpsi')) {
    const q = I.list || (I.list = [['p', 1, 'p'], ['d', 1, 'd'], ['t', 1, 't'], ['h3', 2, 'h3'], ['h4', 2, 'h4'], ['pi', 1, 'pip'], ['pi', -1, 'pim'], ['pi0', 0, 'pi0'], ['K', 1, 'Kp'], ['K', -1, 'Km'], ['p', -1, 'pbar']]); let tot = 0; const n = q.map(x => { const v = yieldN(x[2], rs, N); tot += x[0] === 'pi0' ? 1.4 * v : v; return v; }); const spec = Math.max(0, I.A - N / 2) * 0.1; tot += spec * 0.5;
    const want = run._disp ? 170 : id ? 12 : 42; fr = Math.min(1, want / tot);
    q.forEach(([sp, z, y], i) => { let k = rng.pois(n[i] * fr); while (k-- > 0) { const o = sp === 'pi0' ? { sp, m: M.pi0, q: 0, code: 5 } : mk(sp, z); put(o, sp, z < 0 && sp === 'p' ? 2 : sp === 'p' || LIGHT.has(sp) ? 1 : 0, o.m > 0.9 && z > 0 ? (sp === 'p' ? 1 : 1.5) : sp === 'pi' ? -0.1 : 0); } });
    let k = rng.pois(spec * fr); while (k-- > 0) { const o = mk('p', 1), pF = 0.09; const a = pF * rng.g(), b = pF * rng.g(), z = pF * rng.g(), E = Math.sqrt(o.m * o.m + a * a + b * b + z * z), Y2 = 2 * I.yc; o.px = a; o.py = b; o.pz = Math.cosh(Y2) * z + Math.sinh(Y2) * E; o.E = Math.cosh(Y2) * E + Math.sinh(Y2) * z; o.spec = 1; L.push(o); }
  }
  return { L, X, Eb: run.E + mN, c, N, f: fr, psi };
}

