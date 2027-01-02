// Momentum spectra of a state: what the generator assumes and what nature does.
// Nobody knows a spectrum before it is measured. In every campaign the true spectra are therefore a little steeper or flatter, wider or
// narrower than in the simulation. A single efficiency averaged over the simulated spectrum is then wrong, one per bin is not.
import { M } from './data.js';
import { RNG, hash, clamp } from './math.js';
const mid = run => run.ion ? run.ion.yc : run._yc ?? (run._yc = (() => { const m = { p: M.p, pi: M.pi, K: M.K, g: 0 }[run.beam] ?? 0, E = run.beam === 'g' ? 0.55 * run.E : run.E + m; return Math.atanh(Math.sqrt(Math.max(0, E * E - m * m)) / (E + M.p)); })());
/* [rapidity in the centre of mass, transverse momentum, polar angle, momentum] of a particle with px, py, pz, m */
export const kinOf = (run, o) => { const pt = Math.hypot(o.px, o.py), p = Math.hypot(pt, o.pz); return [Math.asinh(o.pz / Math.hypot(o.m, pt)) - mid(run), pt, Math.acos(clamp(o.pz / (p || 1), -1, 1)), p]; };
export const midY = mid;
/* Axes of the differential measurement: rapidity and transverse momentum in collisions of ions, polar angle and momentum otherwise */
export const axesOf = run => run.ion ? ['y', 'pt'] : ['th', 'p'];
/* Distortions of the generated spectrum: slope in transverse mass, width and tilt in rapidity, and a slope that changes with rapidity */
export function basis(gk, m) {
  let W = 0, Y = 0, Y2 = 0, T = 0; const n = gk.w.length; for (let i = 0; i < n; i++) { const w = gk.w[i]; W += w; Y += w * gk.y[i]; Y2 += w * gk.y[i] ** 2; T += w * (Math.hypot(m, gk.pt[i]) - m); } if (!(W > 0)) return null; const yb = Y / W, ys = Math.max(0.05, Math.sqrt(Math.max(0, Y2 / W - yb * yb))), t = Math.max(1e-3, T / W);
  return { W, phi: (y, pt) => { const u = clamp((y - yb) / ys, -2.5, 2.5), v = clamp((Math.hypot(m, pt) - m) / t, 0, 4) - 1; return [v, u * u - 1, u, u * v]; } };
}
export const bend = (c, f) => Math.exp(clamp(c[0] * f[0] + c[1] * f[1] + c[2] * f[2] + (c[3] || 0) * f[3], -1.6, 1.6));
export function mkShape(run, id, gk) {
  const none = { r: () => 1, c: [0, 0, 0, 0] }; if (!run.ps || !gk || gk.w.length < 30) return none; const rng = RNG(hash('ps' + run.ps + '|' + id + run.beam + (run.ion ? run.target : ''))), s = () => rng.u() < 0.5 ? -1 : 1; rng.u();
  const b = basis(gk, gkMass(gk, run)); if (!b) return none; const sym = run.ion && run.beam === run.target;
  const c = [s() * (0.12 + 0.16 * rng.u()), s() * (0.06 + 0.1 * rng.u()), sym ? 0 : s() * (0.08 + 0.12 * rng.u()), sym ? 0 : s() * (0.03 + 0.05 * rng.u())]; let N = 0; for (let i = 0; i < gk.w.length; i++) N += gk.w[i] * bend(c, b.phi(gk.y[i], gk.pt[i])); N /= b.W;
  return { r: k => bend(c, b.phi(k[0], k[1])) / N, c };
}
// mass squared from rapidity and momentum, which spares a fifth array
const massOf = (gk, i, run) => { const pz = gk.p[i] * Math.cos(gk.th[i]), s = Math.sinh(gk.y[i] + mid(run)); return Math.abs(s) < 1e-6 ? 0 : (pz / s) ** 2 - gk.pt[i] ** 2; };
export const gkMass = (gk, run) => { const a = []; for (let i = 0; i < gk.w.length && a.length < 200; i++) { const q = massOf(gk, i, run); if (q > 0) a.push(Math.sqrt(q)); } a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };
