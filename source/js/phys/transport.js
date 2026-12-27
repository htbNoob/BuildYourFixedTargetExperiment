// Geometry and particle transport through the assembled setup.
import { DET, ECAL, CHER, ABS, derive, ecalRes, sectorGeo, FILL } from './detectors.js';
import { C, M } from './data.js';

/* Mean energy loss, Bethe-Bloch shape with the density effect as a cap on ln βγ (constant for argon, I = 188 eV).
   Only the shape is used: each material is normalised to its tabulated loss of a minimum-ionising particle. */
export const bethe = bg => { const b2 = bg * bg / (1 + bg * bg); return (8.6 + 2 * Math.min(Math.log(bg), 4) - b2) / b2; };
const MIP = bethe(3.5);
/* Energy lost by a charged particle over `cm` of a material with minimum loss dEcm (GeV/cm). The loss climbs steeply as the
   particle slows down, so the path is divided until no step takes more than a tenth of the kinetic energy. */
export function energyLoss(p, m, z, dEcm, cm) {
  if (m < 0.001) return dEcm * cm; // electrons: ionisation is flat, radiation is treated separately
  const T0 = Math.hypot(p, m) - m; let T = T0, x = cm; for (let i = 0; i < 60 && x > 0; i++) { const q = Math.sqrt(T * (T + 2 * m)), s = dEcm * z * z * bethe(Math.max(0.04, q / m)) / MIP, d = Math.min(x, 0.1 * T / s); T -= s * d; x -= d; if (T < 0.02 * m) return T0; } return T0 - T;
}
const rot = it => { // R = Ry(yaw) Rx(pitch), columns are the local axes in hall coordinates
  const y = it.yaw || 0, p = it.pitch || 0, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  return [cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp]; // x̂ (0-2), ŷ (3-5), ẑ (6-8)
};
/* items: placed objects with x y z (metres, relative to target, y from beam height).
   cover: item id -> connected fraction of channels. returns the active volumes. */
export function buildSetup(items, cover = {}, opt = {}) {
  const vols = [], mags = [];
  for (const it of items) {
    const D = DET[it.type]; if (D.rack) continue;
    const d = derive(it), R = rot(it);
    const v = { id: it.id, type: it.type, it, d, R, c: [it.x, it.y, it.z], X0: d.X0 || 0, lam: d.lam || 0, on: D.sig ? Math.min(1, cover[it.id] ?? 1) : 1, eff: 1, rateHits: 0, idx: 0 };
    const field = D.magnet ? (it.fs ?? 1) : 0;
    if (it.form === 'barrel') { v.shell = true; v.r1 = it.r; v.r2 = it.r + d.T; v.hl = it.l / 2; if (it.type === 'solenoid') mags.push({ R, c: v.c, cyl: true, r: it.r, hl: it.l / 2, B: it.B * field, ax: 6 }); }
    else if (it.form === 'sphere') { v.ball = true; v.r1 = it.r; v.r2 = it.r + d.T; v.c1 = Math.cos(it.a1 * Math.PI / 180); v.c2 = Math.cos(it.a2 * Math.PI / 180); }
    else if (it.form === 'sector') { const g = sectorGeo(it, d.T), N = it.ns; v.sec = true; v.N = N; v.ht = d.T / 2; v.sr = g.sr; v.st = g.st; v.ct = g.ct; v.tn = g.tn; v.H2 = g.H / 2; v.fill = it.type === 'toroid' ? 1 : FILL; v.fr = Array.from({ length: N }, (_, i) => { const f = (i + 0.5) * 2 * Math.PI / N; return [Math.cos(f), Math.sin(f)]; });
      if (it.type === 'toroid') { v.t1 = Math.tan(it.a1 * Math.PI / 180); v.c1 = Math.cos(it.a1 * Math.PI / 180); v.c2 = Math.cos(it.a2 * Math.PI / 180); v.cone = true; mags.push({ tor: true, v, c: v.c, B: it.B * field, r0: g.sr * g.st }); } }
    else { v.hw = it.w / 2; v.hh = it.h / 2; v.ht = d.T / 2; v.hole = (it.hole || 0) / 2;
      if (it.type === 'dipole') { mags.push({ R, c: v.c, cyl: false, hw: it.w / 2, hh: it.h / 2, ht: it.l / 2, B: it.B * field, ax: 3 }); v.yoke = true; v.aw = it.w / 2; v.ah = it.h / 2; v.hw += 0.5; v.hh += 0.45; } }
    v.k = { scint: 1, mrpc: 1, si: 2, gem: 2, dc: 2, straw: 2, tpc: 2, ecal: 3, hcal: 4, cher: 5, rich: 6, trd: 7, muon: 8, absorber: 9, solenoid: 9, dipole: 10, toroid: 11, nwall: 12 }[it.type];
    if (v.k === 2) { v.n = d.n; v.sx = d.sx; }
    v.dEcm = it.type === 'ecal' ? ECAL[it.mat].rho * 1.3e-3 : it.type === 'hcal' ? 8.8e-3 : it.type === 'muon' ? 11.4e-3 * it.th / (d.T * 100) : it.type === 'absorber' ? ABS[it.mat].dEdx : it.type === 'scint' || it.type === 'nwall' ? 2e-3 : 0;
    // does the primary beam hit this volume?
    v.inBeam = false;
    { const h = isect(v, 0, 0, -30, 0, 0, 1); if (h && h[1] > h[0]) v.inBeam = v.yoke ? !throughGap(v, 0, 0, -30, 0, 0, 1, h) : true; }
    v.idx = vols.length; vols.push(v);
  }
  // start time: best timing detector close to the target
  let st0 = 0.2;
  for (const v of vols) if (v.k === 1 && v.on > 0.5) { const dist = v.shell || v.ball ? v.r1 : v.sec ? v.sr : Math.hypot(...v.c); if (dist < 0.9) st0 = Math.min(st0, v.d.st); }
  return { vols, mags, st0, ec: vols.filter(v => v.k === 3), mu: vols.some(v => v.k === 8 && v.on > 0.3) };
}
const HIT = [0, 0];
const TP = 2 * Math.PI;
// sector index for a line: azimuth where it reaches the distance of the module
const sectorAt = (v, X, Y, Z, dx, dy) => { const t = Math.max(0, v.sr - Math.sqrt(X * X + Y * Y + Z * Z)); let f = Math.atan2(Y + dy * t, X + dx * t); if (f < 0) f += TP; return Math.min(v.N - 1, Math.floor(f / TP * v.N)); };
function isectSector(v, x, y, z, dx, dy, dz) {
  const X = x - v.c[0], Y = y - v.c[1], Z = z - v.c[2], [cf, sf] = v.fr[sectorAt(v, X, Y, Z, dx, dy)], nx = v.st * cf, ny = v.st * sf, nz = v.ct, un = dx * nx + dy * ny + dz * nz; if (un < 1e-3) return null;
  const ln = X * nx + Y * ny + Z * nz; let a = (v.sr - v.ht - ln) / un; const b = (v.sr + v.ht - ln) / un; if (b <= 0) return null; if (a < 0) a = 0;
  const ex = X + dx * a, ey = Y + dy * a, ez = Z + dz * a;
  if (v.cone) { const c = ez / (Math.sqrt(ex * ex + ey * ey + ez * ez) + 1e-12); if (c > v.c1 || c < v.c2) return null; }
  else { const vv = ex * v.ct * cf + ey * v.ct * sf - ez * v.st; if (vv > v.H2 || vv < -v.H2) return null; const uu = -ex * sf + ey * cf; if (Math.abs(uu) > v.fill * v.tn * (v.sr * v.st + vv * v.ct)) return null; }
  HIT[0] = a; HIT[1] = b; return HIT;
}
function isectBall(v, x, y, z, dx, dy, dz) {
  const R = v.R, X = x - v.c[0], Y = y - v.c[1], Z = z - v.c[2], B = X * dx + Y * dy + Z * dz, r2 = X * X + Y * Y + Z * Z; let D = B * B - r2 + v.r2 * v.r2; if (D <= 0) return null; D = Math.sqrt(D); const o1 = -B - D, o2 = -B + D; if (o2 <= 0) return null; let D1 = B * B - r2 + v.r1 * v.r1;
  const ok = t => { const ax = X + dx * t, ay = Y + dy * t, az = Z + dz * t, c = (ax * R[6] + ay * R[7] + az * R[8]) / Math.sqrt(ax * ax + ay * ay + az * az); return c < v.c1 && c > v.c2; };
  if (D1 <= 0) { const a = Math.max(0, o1); if (!ok(a)) return null; HIT[0] = a; HIT[1] = o2; return HIT; } D1 = Math.sqrt(D1); const i1 = -B - D1, i2 = -B + D1, a1 = Math.max(0, o1);
  if (i1 > a1 + 1e-6 && ok(a1)) { HIT[0] = a1; HIT[1] = i1; return HIT; } const a2 = Math.max(0, i2); if (o2 > a2 && ok(a2 + 1e-6)) { HIT[0] = a2; HIT[1] = o2; return HIT; } return null;
}
// distance of a point to the nearest coil plane of a toroid
const coilDist = (v, x, y) => { const X = x - v.c[0], Y = y - v.c[1]; let f = Math.atan2(Y, X); if (f < 0) f += TP; const w = TP / v.N, d = f - Math.round(f / w) * w; return Math.abs(Math.sin(d)) * Math.sqrt(X * X + Y * Y); };
const COIL = 0.045;
export function isect(v, x, y, z, dx, dy, dz) { // interval of the line inside the volume, forward part
  if (v.sec) return isectSector(v, x, y, z, dx, dy, dz); if (v.ball) return isectBall(v, x, y, z, dx, dy, dz);
  const R = v.R, c = v.c, X = x - c[0], Y = y - c[1], Z = z - c[2];
  const lx = X * R[0] + Y * R[1] + Z * R[2], ly = X * R[3] + Y * R[4] + Z * R[5], lz = X * R[6] + Y * R[7] + Z * R[8];
  const ux = dx * R[0] + dy * R[1] + dz * R[2], uy = dx * R[3] + dy * R[4] + dz * R[5], uz = dx * R[6] + dy * R[7] + dz * R[8];
  let a, b;
  if (!v.shell) {
    if (Math.abs(uz) < 1e-9) { if (Math.abs(lz) > v.ht) return null; a = -1e9; b = 1e9; } else { a = (-v.ht - lz) / uz; b = (v.ht - lz) / uz; if (a > b) { const t = a; a = b; b = t; } }
    if (b < 0) return null;
    if (Math.abs(ux) < 1e-9) { if (Math.abs(lx) > v.hw) return null; } else { let p = (-v.hw - lx) / ux, q = (v.hw - lx) / ux; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < b) b = q; }
    if (Math.abs(uy) < 1e-9) { if (Math.abs(ly) > v.hh) return null; } else { let p = (-v.hh - ly) / uy, q = (v.hh - ly) / uy; if (p > q) { const t = p; p = q; q = t; } if (p > a) a = p; if (q < b) b = q; }
    if (a < 0) a = 0; if (b <= a) return null;
    if (v.hole) { const hx = lx + ux * a, hy = ly + uy * a; if (Math.abs(hx) < v.hole && Math.abs(hy) < v.hole) return null; }
    HIT[0] = a; HIT[1] = b; return HIT;
  }
  // cylindrical shell
  const A = ux * ux + uy * uy, B = lx * ux + ly * uy, r2 = lx * lx + ly * ly;
  let za = -1e9, zb = 1e9;
  if (Math.abs(uz) > 1e-9) { za = (-v.hl - lz) / uz; zb = (v.hl - lz) / uz; if (za > zb) { const t = za; za = zb; zb = t; } } else if (Math.abs(lz) > v.hl) return null;
  if (A < 1e-12) { const r = Math.sqrt(r2); if (r < v.r1 || r > v.r2) return null; a = Math.max(0, za); b = zb; if (b <= a) return null; HIT[0] = a; HIT[1] = b; return HIT; }
  let D = B * B - A * (r2 - v.r2 * v.r2); if (D <= 0) return null; D = Math.sqrt(D);
  const o1 = (-B - D) / A, o2 = (-B + D) / A; let D1 = B * B - A * (r2 - v.r1 * v.r1);
  const lo = Math.max(0, za), hi = zb;
  if (D1 <= 0) { a = Math.max(o1, lo); b = Math.min(o2, hi); if (b <= a) return null; HIT[0] = a; HIT[1] = b; return HIT; }
  D1 = Math.sqrt(D1); const i1 = (-B - D1) / A, i2 = (-B + D1) / A;
  a = Math.max(o1, lo); b = Math.min(i1, hi); if (b > a + 1e-6) { HIT[0] = a; HIT[1] = b; return HIT; }
  a = Math.max(i2, lo); b = Math.min(o2, hi); if (b > a) { HIT[0] = a; HIT[1] = b; return HIT; }
  return null;
}
function throughGap(v, x, y, z, dx, dy, dz, h) { // dipole yoke: does the line enter through the aperture?
  const R = v.R, t = h[0] + 1e-4, X = x + dx * t - v.c[0], Y = y + dy * t - v.c[1], Z = z + dz * t - v.c[2];
  const lx = X * R[0] + Y * R[1] + Z * R[2], ly = X * R[3] + Y * R[4] + Z * R[5];
  return Math.abs(lx) < v.aw && Math.abs(ly) < v.ah;
}
const inMag = (m, x, y, z) => {
  if (m.tor) { const v = m.v, X = x - v.c[0], Y = y - v.c[1], Z = z - v.c[2], r = Math.sqrt(X * X + Y * Y + Z * Z) + 1e-12, c = Z / r; if (c > v.c1 || c < v.c2) return false; let f = Math.atan2(Y, X); if (f < 0) f += TP; const [cf, sf] = v.fr[Math.min(v.N - 1, Math.floor(f / TP * v.N))], n = X * v.st * cf + Y * v.st * sf + Z * v.ct; return n > v.sr - v.ht && n < v.sr + v.ht; }
  const R = m.R, X = x - m.c[0], Y = y - m.c[1], Z = z - m.c[2], lz = X * R[6] + Y * R[7] + Z * R[8]; if (Math.abs(lz) > (m.cyl ? m.hl : m.ht)) return false;
  const lx = X * R[0] + Y * R[1] + Z * R[2], ly = X * R[3] + Y * R[4] + Z * R[5];
  return m.cyl ? lx * lx + ly * ly < m.r * m.r : Math.abs(lx) < m.hw && Math.abs(ly) < m.hh;
};
function toMag(m, x, y, z, dx, dy, dz) { // distance to entry of the field region
  const v = m.tor ? m.v : m._v || (m._v = m.cyl ? { R: m.R, c: m.c, shell: true, r1: 0, r2: m.r, hl: m.hl } : { R: m.R, c: m.c, hw: m.hw, hh: m.hh, ht: m.ht, hole: 0 });
  const h = isect(v, x, y, z, dx, dy, dz); return h && h[0] > 1e-5 ? h[0] : 1e9;
}
/* Codes: 0 photon, 1 electron, 2 muon, 3 charged hadron, 4 neutral hadron.
   Result: hits per layer, field integrals along the path, timing, Cherenkov, energy deposits. */
export function transport(S, rng, part, path) {
  const { vols, mags } = S; let { x, y, z } = part, p = part.p, dx = part.px / p, dy = part.py / p, dz = part.pz / p;
  const code = part.code, q = part.q, m = part.m;
  const o = { hs: [], hw: [], hg: [], ms: [], mx: [], fs: [0], f1: [0], f2: [0], tof: [], ch: [], dedx: [], ec: null, mu: false, muT: 1, ghost: false, L: 0, conv: false, sc: 0, ax: 0, ay: 0, az: 0, end: null, nreal: 0, E0: Math.hypot(p, m), rate: null, veto: false };
  let s = 0, I1 = 0, I2 = 0, vis = 0, n = 0, turn = 0, alive = true; const visArr = vols.length > 30 ? new Uint8Array(vols.length) : null;
  if (path) path.push(x, y, z);
  while (alive && n++ < 420) {
    let ds = 60, B = null, bx = 0, by = 0, bz = 0;
    if (q) { for (const g of mags) if (g.B && inMag(g, x, y, z)) { if (g.tor) { const X = x - g.c[0], Y = y - g.c[1], r = Math.max(0.05, Math.sqrt(X * X + Y * Y)), b = g.B * g.r0 / (r * r); bx = -Y * b; by = X * b; bz = 0; B = g; break; } const a = g.ax; bx = g.R[a] * g.B; by = g.R[a + 1] * g.B; bz = g.R[a + 2] * g.B; B = g; break; } }
    if (B) ds = Math.min(0.04, 0.12 * p / (0.3 * Math.abs(B.B)) + 0.004);
    else if (q) for (const g of mags) if (g.B) { const t = toMag(g, x, y, z, dx, dy, dz); if (t < ds) ds = t + 1e-4; }
    // collect crossings on this segment in order
    let guard = 0;
    for (;;) {
      let best = null, bt = ds, b1 = 0;
      for (let i = 0; i < vols.length; i++) { if (visArr ? visArr[i] : vis & (1 << i)) continue; const h = isect(vols[i], x, y, z, dx, dy, dz); if (h && h[0] < bt) { bt = h[0]; b1 = h[1]; best = vols[i]; } }
      if (!best || guard++ > 40) break;
      if (visArr) visArr[best.idx] = 1; else vis |= 1 << best.idx;
      const len = b1 - bt, v = best, frac = v.d.T ? len / v.d.T : 1, sHere = s + bt;
      if (v.k === 10) { HIT[0] = bt; if (throughGap(v, x, y, z, dx, dy, dz, HIT)) { if (q && mags.some(g => g.B && !g.cyl && !g.tor && g.c === v.c)) continue; HIT[0] = b1 - 2e-4; if (throughGap(v, x, y, z, dx, dy, dz, HIT)) continue; } if (!o.ghost && code === 3) o.ghost = true; if (code !== 2 || p < 2) { alive = false; ds = bt; break; } p -= 0.8 * Math.min(1, frac); o.ms.push(sHere); o.mx.push(40); continue; }
      if (v.k === 11) { const e = Math.max(0, bt) + 1e-3; if (coilDist(v, x + dx * e, y + dy * e) < COIL || !q && coilDist(v, x + dx * b1, y + dy * b1) < COIL) { alive = false; ds = bt; break; } continue; }
      const seen = v.on >= 1 || rng.u() < v.on, live = seen && v.eff * v.d.eff * (v.ev ?? 1); // efficiency incl. rate losses
      if (!o.ghost) (o.rate || (o.rate = [])).push(v.idx);
      if (code === 4) { // neutral hadrons: may shower
        if (v.k === 12) { const u = rng.u(), l = v.lam * frac; if (u < 1 - Math.exp(-l)) { const e = bt - Math.log(1 - u) / l * len; if (rng.u() < live) o.nw = { v, L: s + e, x: x + dx * e, y: y + dy * e, z: z + dz * e, st: v.d.st, sx: v.d.sx }; alive = false; ds = e; break; } continue; }
        if (rng.u() < 1 - Math.exp(-v.lam * frac)) { if (v.k === 3 && rng.u() < live) o.ec = { v, E: (o.E0 - m) * (0.1 + 0.7 * rng.u() ** 1.5), x: x + dx * bt, y: y + dy * bt, z: z + dz * bt, leak: 0 }; alive = false; ds = bt; break; } continue;
      }
      if (code === 0) { // photons
        if (v.k === 3) { if (rng.u() < 1 - Math.exp(-7 / 9 * v.X0 * frac)) { if (rng.u() < live) { const px = x + dx * bt, py = y + dy * bt, pz = z + dz * bt; o.ec = { v, E: p, x: px, y: py, z: pz }; } alive = false; ds = bt + 0.06; break; } }
        else if (v.X0 && rng.u() < 1 - Math.exp(-7 / 9 * v.X0 * frac)) { o.conv = true; alive = false; ds = bt; break; } continue;
      }
      // charged particles
      const beta = p / Math.hypot(p, m);
      if (v.k === 2) { const nh = Math.min(8, v.n), w = v.sx * Math.sqrt(nh / v.n) ; let k = 0; for (let i = 0; i < nh; i++) if (rng.u() < live) { o.hs.push(sHere + (i + 0.5) / nh * len); o.hw.push(w); o.hg.push(o.ghost ? 1 : 0); k++; } if (!o.ghost) { o.nreal += k * v.n / nh; o.veto = true; } if (v.d.dedx && k > nh / 2 && !o.ghost) o.dedx.push(v.d.dedx / Math.sqrt(Math.max(1, v.n * k / nh * Math.min(2, frac)))); }
      else if (v.k === 1 || v.k === 12) { if (rng.u() < live) { o.tof.push(sHere, v.d.st); if (!o.ghost) { o.sc++; o.veto = true; } } }
      else if (v.k === 5 || v.k === 6) { if (rng.u() < live && !o.ghost) o.ch.push({ n: v.d.nref, npe: v.d.npe * Math.min(1.6, frac), sth: v.k === 6 ? v.d.sth : 0 }); }
      else if (v.k === 7) { if (rng.u() < live && !o.ghost) o.trd = v.d.n; }
      else if (v.k === 3) { if (!o.ghost && rng.u() < live) { let E; if (code === 1) E = p; else { const dep = energyLoss(p, m, q, v.dEcm, len * 100); E = code === 3 && rng.u() < 1 - Math.exp(-v.lam * frac) ? (o.E0 - (m > 0.9 ? m : 0)) * (0.15 + 0.6 * rng.u()) : dep; } o.ec = { v, E, x: x + dx * bt, y: y + dy * bt, z: z + dz * bt }; } if (code === 1) { alive = false; ds = bt + 0.05; break; } }
      else if (v.k === 4 && !o.ghost && rng.u() < live) o.hc = true;
      if (v.k === 8 && (code === 2 || code === 3)) { const Eloss = energyLoss(p, m, q, v.dEcm, len * 100), EE = Math.hypot(p, m) - m; if (EE > Eloss + 0.05) { if (rng.u() < live) { o.mu = true; } if (code === 3) o.muT *= Math.exp(-v.lam * frac); } alive = false; ds = bt + (o.mu ? v.d.T : 0.2); break; }
      // material effects
      const X = v.X0 * frac; if (X > 0) { o.ms.push(sHere); o.mx.push(X); if (code === 1 && X > 0.02) o.brem = (o.brem || 0) + X; }
      if (code === 1 && v.k === 9) { if (X > 3) { alive = false; ds = bt; break; } }
      if (code === 3 && v.lam > 0) { const l = v.lam * frac * (part.nl || 1); o.muT *= Math.exp(-l); if (!o.ghost && rng.u() < 1 - Math.exp(-l)) { o.ghost = true; if (!o.sd) o.sd = sHere; if (!S.mu) { alive = false; ds = bt; break; } } }
      if (v.dEcm) { const dE = energyLoss(p, m, q, v.dEcm, len * 100), E = Math.hypot(p, m) - dE; if (E <= m * 1.02) { alive = false; ds = bt + len; break; } p = Math.sqrt(E * E - m * m); if (code === 2) o.eloss = (o.eloss || 0) + dE; }
    }
    // advance
    if (B && alive) {
      const k = 0.299792458 * q * ds / p, cx = dy * bz - dz * by, cy = dz * bx - dx * bz, cz = dx * by - dy * bx, bp = Math.hypot(cx, cy, cz);
      const nx = dx + k * cx, ny = dy + k * cy, nz = dz + k * cz, l = 1 / Math.hypot(nx, ny, nz);
      x += ds * (dx + nx * l) / 2; y += ds * (dy + ny * l) / 2; z += ds * (dz + nz * l) / 2; dx = nx * l; dy = ny * l; dz = nz * l;
      const d1 = 0.299792458 * bp * ds; I2 += I1 * ds + d1 * ds / 2; I1 += d1; turn += Math.abs(k) * bp / (Math.abs(B.B) + 1e-9) * Math.abs(B.B); s += ds;
      if (bp > 0 && !o.bdir) o.bdir = [cx * q / bp, cy * q / bp, cz * q / bp];
      if (path) path.push(x, y, z);
      if (B.tor) { if (inMag(B, x, y, z) && coilDist(B.v, x, y) < COIL) alive = false; }
      else if (!B.cyl && !inMag(B, x, y, z)) { const R = B.R, lz = (x - B.c[0]) * R[6] + (y - B.c[1]) * R[7] + (z - B.c[2]) * R[8]; if (Math.abs(lz) < B.ht - 0.045) alive = false; } // hit the pole or coil
      if (turn > 4.5) break;
    } else {
      x += dx * ds; y += dy * ds; z += dz * ds; I2 += I1 * ds; s += ds; if (path) path.push(x, y, z);
      if (!B && ds >= 60) break;
    }
    o.fs.push(s); o.f1.push(I1); o.f2.push(I2);
  }
  o.L = s; o.fs.push(s + 1e-6); o.f1.push(I1); o.f2.push(I2); o.end = [x, y, z];
  return o;
}
const interp = (xs, ys, x, st) => { let i = st.i; while (i > 0 && xs[i] > x) i--; while (i < xs.length - 2 && xs[i + 1] < x) i++; st.i = i; const d = xs[i + 1] - xs[i]; const t = d > 1e-12 ? (x - xs[i]) / d : 0; return ys[i] + (ys[i + 1] - ys[i]) * (t > 1 ? 1 : t); };
/* Kalman filter from the outermost hit inwards, with multiple scattering as process noise.
   State (x, slope, 1/p) in the bend plane and (x, slope) across it. Returns resolutions at the origin of the track. */
export function fitTrack(o, p, beta, prompt, ghostOk) {
  const { hs, hw, hg, ms, mx, fs, f1, f2 } = o, pts = [];
  for (let i = 0; i < hs.length; i++) if (ghostOk || !hg[i]) pts.push([hs[i], hw[i], 0]);
  if (pts.length < 3) return null;
  for (let i = 0; i < ms.length; i++) pts.push([ms[i], 0, mx[i]]);
  pts.sort((a, b) => b[0] - a[0]);
  let first = 0; while (first < pts.length && !pts[first][1]) first++; // material behind the last hit is irrelevant
  const st = { i: fs.length - 2 }, st2 = { i: fs.length - 2 };
  let P00 = 0.25, P01 = 0, P02 = 0, P11 = 0.25, P12 = 0, P22 = 4 / (p * p), Q00 = 0.25, Q01 = 0, Q11 = 0.25, sc = pts[first][0], F1 = interp(fs, f1, sc, st), F2 = interp(fs, f2, sc, st2);
  const to = s1 => { const G1 = interp(fs, f1, s1, st), G2 = interp(fs, f2, s1, st2), D = s1 - sc, a = G2 - F2 - F1 * D, b = G1 - F1;
    // x' = x + D t + a k ; t' = t + b k
    const A00 = P00 + D * P01 + a * P02, A01 = P01 + D * P11 + a * P12, A02 = P02 + D * P12 + a * P22, B1 = P11 + b * P12, B2 = P12 + b * P22, B0 = P01 + b * P02;
    P00 = A00 + D * A01 + a * A02; P01 = A01 + b * A02; P02 = A02; P11 = B1 + b * B2; P12 = B2;
    Q00 += 2 * D * Q01 + D * D * Q11; Q01 += D * Q11; sc = s1; F1 = G1; F2 = G2; };
  const upd = w => { const R = w * w, S = 1 / (P00 + R), k0 = P00 * S, k1 = P01 * S, k2 = P02 * S; P22 -= k2 * P02; P12 -= k1 * P02; P11 -= k1 * P01; P02 *= 1 - k0; P01 *= 1 - k0; P00 *= 1 - k0; const T = 1 / (Q00 + 4 * R); const j0 = Q00 * T, j1 = Q01 * T; Q11 -= j1 * Q01; Q01 *= 1 - j0; Q00 *= 1 - j0; };
  for (let i = first; i < pts.length; i++) { const a = pts[i]; to(a[0]); if (a[1]) upd(a[1]); else { const th = 0.0136 / (p * beta) * Math.sqrt(a[2]) * (1 + 0.038 * Math.log(Math.max(1e-4, a[2]))); P11 += th * th; Q11 += th * th; } }
  to(0); const ip = Math.sqrt(Math.max(1e-14, (P00 + Q00) / 2));
  if (prompt) upd(0.0015);
  const sk = Math.sqrt(Math.max(0, P22)) * p; if (!(sk < 0.5)) return { bad: true, sk, ip };
  return { sk, sb: Math.sqrt(Math.max(0, P11)), sn: Math.sqrt(Math.max(0, Q11)), ip };
}
