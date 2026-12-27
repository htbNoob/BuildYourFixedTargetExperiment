/* Reactions inside stars, measured backwards: a fast nucleus passes a heavy one, absorbs a photon of its electric field and breaks up.
   The number of photons follows from electrodynamics (Bertulani and Baur), detailed balance turns the breakup into the capture reaction. */
import { M, BEAMS, TARGETS, SECRET } from './data.js';
import { transport, fitTrack } from './transport.js';
import { RNG, hash, poisQ, clamp } from './math.js';
const AL = 1 / 137.036, HC = 0.1973270; // GeV fm
const U = 0.93149410, me = 0.000510999;
/* one reaction per beam. f fragment, n light partner, sep separation energy (GeV), S(E): S-factor in GeV barn or cross section, spins, key: quantity quoted */
export const RX = {
  B8: { id: 'capB8', f: { sp: 'Be7', A: 7, z: 4, m: 7.0169287 * U - 4 * me, lab: '⁷Be' }, n: { sp: 'p', A: 1, z: 1, m: M.p, lab: 'p' }, sep: 0.0001364, jf: 4, jn: 2, jb: 5, key: 's17', emax: 0.0025, truth: 20.5, unit: 'eV b', e1: 1,
    S: E => 20.5e-9 * (1 - 0.35 * (1 - Math.exp(-E / 0.00025)) + 250 * E / (1 + 100 * E)), at0: 0, ext: 0.03, extk: 60, nuc: 0.16, T: 0.0157, react: '⁷Be(p,γ)⁸B' },
  C15: { id: 'capC15', f: { sp: 'C14', A: 14, z: 6, m: 14.003242 * U - 6 * me, lab: '¹⁴C' }, n: { sp: 'n', A: 1, z: 0, m: M.n, lab: 'n' }, sep: 0.0012181, jf: 1, jn: 2, jb: 2, key: 'macs', emax: 0.005, truth: 7.1, unit: 'µb', e1: 1,
    sig: E => 4.73e-6 * Math.sqrt(E / 3e-5) * (3e-5 + 0.0012181) / (E + 0.0012181), at0: 3e-5, ext: 0.03, extk: 40, nuc: 0.14, T: 0.35, react: '¹⁴C(n,γ)¹⁵C' },
  O16: { id: 'capO16', f: { sp: 'C12', A: 12, z: 6, m: 12 * U - 6 * me, lab: '¹²C' }, n: { sp: 'h4', A: 4, z: 2, m: M.h4, lab: 'α' }, sep: 0.0071619, jf: 1, jn: 1, jb: 1, key: 's300', emax: 0.0045, get truth() { return SECRET.s300; }, unit: 'keV b', e1: 0.5,
    S: E => { const x = E * 1000; return 1e-6 * SECRET.s300 / 140 * (63.4 / (x + 0.153) + 35 * 0.0441 / ((x - 2.42) ** 2 + 0.0441)); }, at0: 0.0003, ext: 0.08, extk: 75, nuc: 0.35, T: 0.2, react: '¹²C(α,γ)¹⁶O' },
};
export const isRib = b => !!BEAMS[b]?.rib;
// modified Bessel functions K0 and K1
const K0 = x => { if (x <= 2) { const t = x * x / 4, y = x * x / 14.0625, I = 1 + y * (3.5156229 + y * (3.0899424 + y * (1.2067492 + y * (0.2659732 + y * (0.0360768 + y * 0.0045813))))); return -Math.log(x / 2) * I - 0.57721566 + t * (0.4227842 + t * (0.23069756 + t * (0.0348859 + t * (0.00262698 + t * (0.0001075 + t * 0.0000074))))); } const t = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + t * (-0.07832358 + t * (0.02189568 + t * (-0.01062446 + t * (0.00587872 + t * (-0.0025154 + t * 0.00053208)))))); };
const K1 = x => { if (x <= 2) { const t = x * x / 4, y = x * x / 14.0625, I = x * (0.5 + y * (0.87890594 + y * (0.51498869 + y * (0.15084934 + y * (0.02658733 + y * (0.00301532 + y * 0.00032411)))))); return Math.log(x / 2) * I + (1 + t * (0.15443144 + t * (-0.67278579 + t * (-0.18156897 + t * (-0.01919402 + t * (-0.00110404 - t * 0.00004686)))))) / x; } const t = 2 / x; return Math.exp(-x) / Math.sqrt(x) * (1.25331414 + t * (0.23498619 + t * (-0.0365562 + t * (0.01504268 + t * (-0.00780353 + t * (0.00325614 - t * 0.00068245)))))); };
export const kin = (E, A) => { const g = 1 + E / U, b = Math.sqrt(1 - 1 / (g * g)); return { g, b, p: g * b * U * A }; };
const bmin = (a, t) => 1.34 * (Math.cbrt(a) + Math.cbrt(t) - 0.75 * (1 / Math.cbrt(a) + 1 / Math.cbrt(t))); // fm, below it the nuclei touch
// virtual photons per photon energy for impact parameters above b
export function photons(w, b, Z, k, L = 1) { const x = w * b / (k.g * k.b * HC), a = K0(x), c = K1(x), v2 = k.b * k.b, n0 = 2 / Math.PI * Z * Z * AL; return L === 1 ? n0 / v2 * (x * a * c - v2 * x * x / 2 * (c * c - a * a)) : n0 / (v2 * v2) * (2 * (1 - v2) * c * c + x * (2 - v2) ** 2 * a * c - x * x * v2 * v2 / 2 * (c * c - a * a)); }
const mu = R => R.f.m * R.n.m / (R.f.m + R.n.m);
export const eta2pi = (R, E) => 2 * Math.PI * R.f.z * R.n.z * AL * Math.sqrt(mu(R) / (2 * E));
export const capture = (R, E) => R.sig ? R.sig(E) : R.S(E) / E * Math.exp(-eta2pi(R, E)); // barn
export const photo = (R, E) => { const w = E + R.sep; return capture(R, E) * (R.jf * R.jn) / (2 * R.jb) * 2 * mu(R) * E / (w * w); }; // detailed balance
// grazing angle of the centre of mass, and impact parameter for a given angle
const theta = (R, k, Zt, At, b) => 2 * (R.f.z + R.n.z) * Zt * AL * HC / (b * k.g * k.b * k.b * U * (R.f.A + R.n.A)); void theta;
export const grazing = (R, E, t) => { const T = TARGETS[t], Zt = Z_[t], k = kin(E, 1), A = R.f.A + R.n.A; return theta(R, k, Zt, T.A, bmin(A, T.A)); };
const Z_ = { LH2: 1, Be: 4, C: 6, Cu: 29, W: 74, Ag: 47, Au: 79, Pb: 82 };
/* dsigma/dE of the breakup (barn/GeV): Coulomb part and nuclear part. cut: largest scattering angle in units of the grazing angle */
export function breakup(R, Elab, target, E, cut = 1) {
  const T = TARGETS[target], Zt = Z_[target], k = kin(Elab, 1), A = R.f.A + R.n.A, b0 = bmin(A, T.A), b = b0 / clamp(cut, 0.05, 1), w = E + R.sep, s = photo(R, E); const n = R.e1 * photons(w, b, Zt, k, 1) + (1 - R.e1) * photons(w, b, Zt, k, 2);
  const e0 = R.sep * 0.6 + 0.0004, nu = R.nuc * NUC(R, k, A) * Math.cbrt(T.A) / 5.9 * Math.sqrt(E) * Math.exp(-E / e0) / (0.886 * e0 ** 1.5) * Math.min(1, cut) ** 4; return { c: n / w * s, n: nu, coul: n };
}
// nuclear breakup is as large as a fixed share of the electric one on lead at 300 A MeV
const nucCache = {}; const NUC = R => nucCache[R.id + SECRET.s300] ??= (() => { const k = kin(0.3, 1), b = bmin(R.f.A + R.n.A, 207), n = 200; let s = 0; for (let i = 0; i < n; i++) { const E = (i + 0.5) / n * R.emax, w = E + R.sep; s += (R.e1 * photons(w, b, 82, k, 1) + (1 - R.e1) * photons(w, b, 82, k, 2)) / w * photo(R, E) * R.emax / n; } return s; })();
export const sigmaReac = (beam, target) => { const a = Math.cbrt(BEAMS[beam].A), b = Math.cbrt(TARGETS[target].A); return 10 * Math.PI * (1.15 * (a + b)) ** 2 * 0.95; }; // mb
/* An ordinary nuclear reaction of the same beam: a few nucleons are knocked out, the rest flies on. For rates, occupancy and the display. */
export function genRib(run, rng) {
  const B = BEAMS[run.beam], k = kin(run.E, 1), u = rng.u(), hard = u < 0.35, n = hard ? 3 + rng.int(4) : 1 + rng.int(2), L = []; let nz = 0;
  const add = (sp, q, m, A, spread) => { const s = 0.12 * Math.sqrt(A) * spread, x = s * rng.g(), y = s * rng.g(), z = s * rng.g(), g = k.g, e = Math.hypot(m, x, y, z); L.push({ sp, q, m, code: q ? 3 : 4, px: x, py: y, pz: g * (z + k.b * e), sig: 0, prompt: true, nl: q > 1 ? 2.5 : 1 }); };
  for (let i = 0; i < n; i++) { const p = rng.u() < B.Z / B.A; if (p) nz++; add(p ? 'p' : 'n', p ? 1 : 0, p ? M.p : M.n, 1, hard ? 1.6 : 1); }
  const A = B.A - n, Z = Math.max(1, Math.min(A - 1, B.Z - nz)); if (A > 1) add('d', Z, A * U, A * (B.A - A) / B.A, 1);
  for (let i = hard ? rng.int(5) : 0; i > 0; i--) { const p = rng.u() < 0.45, q = 0.15 + 0.3 * rng.u(), c = 2 * rng.u() - 1, f = 2 * Math.PI * rng.u(), s = Math.sqrt(1 - c * c); L.push({ sp: p ? 'p' : 'n', q: p ? 1 : 0, m: p ? M.p : M.n, code: p ? 3 : 4, px: q * s * Math.cos(f), py: q * s * Math.sin(f), pz: q * c, sig: 0, prompt: true }); }
  const np = hard && run.E > 0.3 && rng.u() < 0.55 * Math.min(1, (run.E - 0.28) / 0.6) ? 1 : 0; for (let i = 0; i < np; i++) { const c = rng.u(), sp = c < 0.36 ? 1 : c < 0.72 ? -1 : 0, q = 0.12 + 0.22 * rng.u(), ct = 2 * rng.u() - 1, st = Math.sqrt(1 - ct * ct), f = 2 * Math.PI * rng.u(), y = 0.5 * Math.atanh(k.b), m = sp ? M.pi : M.pi0, e = Math.hypot(q, m); if (sp) L.push({ sp: 'pi', q: sp, m, code: 3, px: q * st * Math.cos(f), py: q * st * Math.sin(f), pz: Math.cosh(y) * q * ct + Math.sinh(y) * e, sig: 0, prompt: true }); }
  return { L, X: null };
}
/* ---------- one breakup event through the real setup ---------- */
const gauss2 = (rng, s) => [s * rng.g(), s * rng.g()];
export function ribEvent(S, run, rng, Er, disp) {
  const R = RX[run.beam], T = TARGETS[run.target], k = kin(run.E, 1), mB = R.f.m + R.n.m, g = k.g, b = k.b, q = Math.sqrt(2 * mu(R) * Er), c = 2 * rng.u() - 1, s = Math.sqrt(1 - c * c), f = 2 * Math.PI * rng.u(), v = [q * s * Math.cos(f), q * s * Math.sin(f), q * c]; const xb = 0.003 * rng.g(), yb = 0.003 * rng.g(), z0 = (rng.u() - 0.5) * run.thick / 100, tg = grazing(R, run.E, run.target) * Math.sqrt(rng.u()) * 0.5, ta = 2 * Math.PI * rng.u(), out = []; void mB;
  for (const [i, o] of [[1, R.f], [-1, R.n]]) { const E = Math.hypot(o.m, q), px = i * v[0], py = i * v[1], pz0 = i * v[2], pz = g * (pz0 + b * E), P = Math.hypot(px, py, pz); const x = (T.X0 ? (0.5 * run.thick / 100 - z0) * 100 / T.X0 : 0), be = P / Math.hypot(P, o.m), ms = o.z ? 0.0136 * o.z / (be * P) * Math.sqrt(Math.max(1e-9, x)) * (1 + 0.038 * Math.log(Math.max(1e-4, x))) : 0, [ax, ay] = gauss2(rng, ms); const dx = px / P + tg * Math.cos(ta) + ax, dy = py / P + tg * Math.sin(ta) + ay, l = Math.hypot(dx, dy, 1), part = { sp: o.sp, x: xb, y: yb, z: z0, px: P * dx / l, py: P * dy / l, pz: P / l, p: P, p0: P, q: o.z, m: o.m, code: o.z ? 3 : 4, prompt: true, nl: o.A > 1 ? 1.6 * Math.cbrt(o.A) / 1.26 : 1 }, path = disp ? [] : null, t = transport(S, rng, part, path); if (S._hits && t.rate) for (const j of t.rate) S._hits[j]++;
    let r = null; if (o.z) { if (t.nreal >= 3 && !t.bad) { const F = fitTrack(t, P / o.z, be, true, false); if (F && !F.bad && (t.tof.length || t.dedx.length)) { const sk = Math.hypot(F.sk, 0.001), sb = Math.hypot(F.sb, 5e-5), sn = Math.hypot(F.sn, 5e-5); r = { p: P * (1 + sk * rng.g()), dx: dx + sb * rng.g(), dy: dy + sn * rng.g(), sk, sb, m: o.m }; } } }
    else if (t.nw) { const L = t.nw.L, be2 = L / (L / be + 0.29979 * Math.hypot(t.nw.st, S.st0) * rng.g()), w = Math.min(0.9999, be2); r = { p: o.m * w / Math.sqrt(1 - w * w), dx: (t.nw.x - xb) / L + t.nw.sx / L * rng.g(), dy: (t.nw.y - yb) / L + t.nw.sx / L * rng.g(), m: o.m }; }
    if (disp) disp.push({ sp: o.z ? o.sp === 'p' || o.sp === 'h4' ? o.sp : 'd' : 'n', q: o.z, path, ec: null, sig: 1, ok: !!r }); out.push(r); }
  if (!out[0] || !out[1]) return null; let e = 0, X = 0, Y = 0, Z = 0; for (const o of out) { const l = Math.hypot(o.dx, o.dy, 1); e += Math.hypot(o.p, o.m); X += o.p * o.dx / l; Y += o.p * o.dy / l; Z += o.p / l; } return Math.sqrt(Math.max(0, e * e - X * X - Y * Y - Z * Z)) - R.f.m - R.n.m;
}
/* ---------- the measured spectrum ---------- */
export const NB = 25;
export function ribData(r, asimov) {
  const { S, run } = r, C = r.hot || (r.hot = {}), key = 'brk' + (asimov ? 'a' : ''); if (C[key]) return C[key]; const R = RX[run.beam]; if (!R) return { fail: 'No breakup reaction is defined for this beam.' };
  const mc = C.mc || (C.mc = (() => { const rng = RNG(hash('brk' + run.seed)), n = Math.round(9000 * (run.quality || 1)) + 1500, L = []; for (let i = 0; i < n; i++) { const Et = R.emax * 1.25 * (i + rng.u()) / n, Er = ribEvent(S, run, rng, Et); if (Er !== null) L.push([Et, Er]); } let s = 0, m = 0; for (const [a, b] of L) if (a > 0.3 * R.emax && a < 0.8 * R.emax) { s += Math.min(1, ((b - a) / a) ** 2); m++; } return { n, L, eff: L.length / n, res: m ? Math.sqrt(s / m) : 1 }; })());
  return C[key] = { ch: 'brk', beam: run.beam, E: run.E, target: run.target, flux: run.nInt / Math.max(1e-30, run._pInt) * run.live * run.nucl * 1e-24, mc, seed: run.seed, asimov, th: grazing(R, run.E, run.target), dL: run.dLumi || 0, sL: 0.05 };
}
/* o: { cut: largest angle / grazing angle, lo, hi: range of relative energy in MeV } */
export function ribFit(d, o = {}) {
  const R = RX[d.beam], cut = o.cut ?? 1, w = R.emax / NB, C = new Float64Array(NB), Nu = new Float64Array(NB), W = R.emax * 1.25 / d.mc.n * d.flux; for (const [a, b] of d.mc.L) { const i = Math.floor(b / w); if (i < 0 || i >= NB) continue; const s = breakup(R, d.E, d.target, a, cut); C[i] += s.c * W; Nu[i] += s.n * W; }
  const rng = RNG(hash('bd' + d.seed)), pts = []; let nC = 0, nN = 0; const bias = d.asimov ? 0 : 0.6 * rng.g(); for (let i = 0; i < NB; i++) { const u = rng.u(), flat = 0.02 * (C[i] + Nu[i]) + 0.3, t = C[i] * (1 + d.dL) + Nu[i] * (1 + 0.15 * bias) + flat, N = d.asimov ? t : poisQ(t, u), y = N - Nu[i] - flat, e = Math.hypot(Math.sqrt(Math.max(1, t)), 0.15 * Nu[i]), x = (i + 0.5) * w; nC += C[i]; nN += Nu[i]; const T = R.sig ? R.sig(x) * 1e6 : R.S(x) * (R.key === 's300' ? 1e6 : 1e9); pts.push({ x: x * 1000, N, C: C[i], B: Nu[i] + flat, r: C[i] > 0 ? y / C[i] : NaN, er: C[i] > 0 ? e / C[i] : Infinity, T }); }
  const lo = o.lo ?? 0.1, hi = o.hi ?? R.emax * 1000, use = pts.filter(p => p.x >= lo && p.x <= hi && isFinite(p.r) && p.C > 1); const res = { ch: 'brk', pts, lo, hi, cut, nC, nN, eff: d.mc.eff, res: d.mc.res }; if (d.mc.eff < 0.004) return { ...res, fail: R.n.z ? 'Hardly any pair is detected. Both pieces fly forward: trackers in front of and behind a dipole, and a timing wall wide enough for both.' : 'Hardly any pair is detected. The charged piece needs trackers around a dipole and a timing wall, the neutron a neutron wall straight ahead.' }; if (use.length < 3 || nC < 30) return { ...res, fail: 'Too few breakup events. More beam, a thicker target or a better acceptance is needed.' };
  let a = 0, b = 0; for (const p of use) { a += p.r / p.er ** 2; b += 1 / p.er ** 2; } const A = a / b, st = 1 / Math.sqrt(b); let c2 = 0; for (const p of use) c2 += ((p.r - A) / p.er) ** 2; const e0 = use.reduce((s, p) => s + p.x / p.er ** 2, 0) / b, ext = R.ext + R.extk * Math.max(0, e0 / 1000 - R.at0) * 0.6, sm = 0.35 * d.mc.res, rel = Math.hypot(st / A, d.sL, 0.3 * 0.15 * nN / Math.max(1, nC), ext, sm * 0.3); if (!(A > 0) || !(st / A < 0.6)) return { ...res, fail: 'The breakup signal does not stand out from the background.' };
  return { ...res, A, chi2: c2 / Math.max(1, use.length - 1), sig: Math.min(99, A / st), S0: R.truth * A, par: { [R.key]: { v: R.truth * A, e: R.truth * A * rel } }, parts: { stat: st / A, lumi: d.sL, nuc: 0.045 * nN / Math.max(1, nC), ext } };
}
export function ribBest(d) { let b = null; const R = RX[d.beam], m = R.emax * 1000; for (const cut of [1, 0.8, 0.6, 0.45]) for (const lo of [0.03, 0.06, 0.12, 0.2]) for (const hi of [0.3, 0.5, 1]) { const o = { cut, lo: +(lo * m).toFixed(2), hi: +(hi * m).toFixed(2) }, f = ribFit(d, o); if (f.fail) { b = b || { o, f, s: 9 }; continue; } const p = f.par[R.key], s = p.e / p.v + 0.02 * Math.max(0, f.chi2 - 2); if (!b || s < b.s) b = { o, f, s }; } return b; }
export function ribEval(r, id, ch, asimov) { const run = r.run, R = RX[run.beam], out = { id, ch, ok: false, sig: 0, S: 0, B: 0, eff: 0, par: {}, seen: [], hot: true }; if (!R || R.id !== id) return { ...out, none: true, why: 'system' }; const d = ribData(r, asimov), { f, o } = ribBest(d); out.view = { ...d, mc: null, f, o }; if (f.fail) { out.why = f.fail; return out; } const p = f.par[R.key], rel = p.e / p.v; out.par[R.key] = { v: p.v, e: rel, rel, truth: R.truth }; out.sig = f.sig; out.ok = f.sig >= 5; out.fit = f; return out; }
/* reaction rate per pair in a star of temperature T (GK), cm3 per mole and second, by integrating over the thermal energies */
export function starRate(R, T9, A = 1) { const kT = 8.617333e-5 * T9, m = mu(R), n = 400, em = Math.min(R.emax * 1.6, 40 * kT + 0.002); let s = 0; for (let i = 0; i < n; i++) { const E = em * ((i + 0.5) / n) ** 2, dE = em * 2 * ((i + 0.5) / n) / n; s += capture(R, E) * E * Math.exp(-E / kT) * dE; } return 6.022e23 * Math.sqrt(8 / (Math.PI * m)) * Math.pow(kT, -1.5) * s * 1e-24 * 2.9979e10 * A; }
export const gamow = (R, T9) => { const kT = 8.617333e-5 * T9, x = Math.PI * R.f.z * R.n.z * AL * Math.sqrt(2 * mu(R)); return Math.pow(x * kT / 2, 2 / 3); };
