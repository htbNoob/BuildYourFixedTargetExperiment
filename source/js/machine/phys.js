/* The accelerator complex as physics: ion sources, linear accelerator, ring 1, ring 2, extraction and secondary beams.
   Pure functions of the machine state M = { K: knobs, hid: where the optimum really is, h: health per part, vac: pressures, up: upgrades, warm }. */
export const U = 0.931494, RP = 1.535e-18, QE = 1.602e-19, C0 = 2.998e8;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* q1, q2: charge state in ring 1 and ring 2, I: best source current (A), tau: beam lifetime (s) at 2e-11 mbar, from collisions that change the charge */
export const SPEC = {
  p: { id: 'p', name: 'protons', Name: 'Protons', sym: 'p', A: 1, Z: 1, q1: 1, q2: 1, src: 'srcA', I: 0.035, inj: 0.07, tau: 4000 },
  C: { id: 'C', name: 'carbon', Name: 'Carbon', sym: '¹²C⁶⁺', A: 12, Z: 6, q1: 6, q2: 6, src: 'srcA', I: 0.008, inj: 0.02, tau: 600 },
  Ag: { id: 'Ag', name: 'silver', Name: 'Silver', sym: '¹⁰⁷Ag⁴⁵⁺', A: 107, Z: 47, q1: 45, q2: 47, src: 'srcB', I: 0.008, inj: 0.02, tau: 14 },
  Au: { id: 'Au', name: 'gold', Name: 'Gold', sym: '¹⁹⁷Au⁶⁹⁺', A: 197, Z: 79, q1: 69, q2: 79, src: 'srcB', I: 0.008, inj: 0.02, tau: 8 },
};
export const RING = { 1: { L: 216, Br: 18.5, rho: 10, qx: 4.17, qy: 3.29 }, 2: { L: 1080, Br: 100, rho: 52, qx: 18.84, qy: 18.73 } };
/* kinetic energy per nucleon (GeV) that the bending power of a ring allows, and the bending power an energy needs */
const pOf = T => Math.sqrt(T * T + 2 * T * U);
export const eMax = (sp, ring) => { const s = SPEC[sp], p = 0.299792 * RING[ring].Br * s['q' + ring] / s.A; return Math.sqrt(p * p + U * U) - U; };
export const bRho = (sp, ring, E) => { const s = SPEC[sp]; return pOf(E) * s.A / (0.299792 * s['q' + ring]); };
/* ---------- knobs ---------- */
export const KNOBS = {
  arcA: { s: 'src', n: 'Arc power, light ions', u: '%', min: 20, max: 100, step: 1, def: 70, t: 'More power gives more ions, and a shorter life of the cathode.' },
  arcB: { s: 'src', n: 'Arc power, heavy ions', u: '%', min: 20, max: 100, step: 1, def: 70, t: 'Heavy ions wear out their source faster.' },
  ph: { s: 'lin', n: 'RF phase', u: '°', min: -25, max: 25, step: 0.25, def: 0, t: 'When the bunch meets the wave. Coupled to the voltage: one shifts the best value of the other.' },
  v: { s: 'lin', n: 'RF voltage', u: '%', min: 90, max: 110, step: 0.1, def: 100, t: 'How hard the wave pushes. Too little and the bunch falls behind.' },
  foc: { s: 'lin', n: 'Focusing', u: '%', min: -12, max: 12, step: 0.1, def: 0, t: 'Quadrupole lenses keep the beam narrow. Too strong is as bad as too weak.' },
  x1: { s: 'l1', n: 'Steering, sideways', u: 'mrad', min: -6, max: 6, step: 0.05, def: 0, t: 'Puts the beam through the inflector. A wrong linac energy also shifts it.' },
  y1: { s: 'l1', n: 'Steering, up and down', u: 'mrad', min: -6, max: 6, step: 0.05, def: 0, t: 'Puts the beam into the middle plane of ring 1.' },
  turns: { s: 'r1', n: 'Injected turns', u: '', min: 4, max: 45, step: 1, def: 20, t: 'Turns of linac beam laid side by side. Beyond thirty the ring is full and the rest hits the wall.' },
  qx1: { s: 'r1', n: 'Tune, sideways', u: '', min: 4.05, max: 4.45, step: 0.002, def: 4.17, t: 'Oscillations of a particle per turn. At simple fractions every small field error adds up and the beam is lost.' },
  qy1: { s: 'r1', n: 'Tune, up and down', u: '', min: 3.05, max: 3.45, step: 0.002, def: 3.29, t: 'The same for the other plane. A dense beam pushes itself apart and lowers both tunes.' },
  rf1: { s: 'r1', n: 'RF voltage', u: 'kV', min: 4, max: 40, step: 0.5, def: 14, t: 'Catches the beam in bunches. Too little loses particles on the ramp, too much squeezes them and lowers the tunes.' },
  ramp1: { s: 'r1', n: 'Ramp rate', u: 'T/s', min: 1, max: 10, step: 0.1, def: 4, t: 'Fast magnets give more cycles per hour, but need more RF, more power and more cooling.' },
  s1: { s: 'r1', n: 'Extraction septum', u: 'mm', min: -5, max: 5, step: 0.05, def: 0, t: 'A thin wall under high voltage that peels the beam out of the ring. Out of place it takes the full hit.' },
  x2: { s: 'l2', n: 'Steering, sideways', u: 'mrad', min: -5, max: 5, step: 0.05, def: 0, t: 'Aims at the injection of ring 2.' },
  y2: { s: 'l2', n: 'Steering, up and down', u: 'mrad', min: -5, max: 5, step: 0.05, def: 0, t: 'Superconducting magnets do not forgive a beam that is off by a few millimetres.' },
  qx2: { s: 'r2', n: 'Tune, sideways', u: '', min: 18.55, max: 18.95, step: 0.002, def: 18.84, t: 'As in ring 1, but the beam stays much longer and even weak resonances matter.' },
  qy2: { s: 'r2', n: 'Tune, up and down', u: '', min: 18.55, max: 18.95, step: 0.002, def: 18.73, t: 'Keep the working point away from the lines in the diagram.' },
  rf2: { s: 'r2', n: 'RF voltage', u: 'kV', min: 20, max: 300, step: 5, def: 140, t: 'Four fillings from ring 1 have to fit into the buckets of ring 2.' },
  ramp2: { s: 'r2', n: 'Ramp rate', u: 'T/s', min: 0.5, max: 4, step: 0.1, def: 2, t: 'Changing fields heat the superconductor. Too fast, and it stops being one.' },
  s2: { s: 'r2', n: 'Extraction septum', u: 'mm', min: -5, max: 5, step: 0.05, def: 0, t: 'As in ring 1, with ten times the beam energy.' },
};
export const defK = () => Object.fromEntries(Object.entries(KNOBS).map(([k, v]) => [k, v.def]));
/* Hidden quantities: the setting at which each device really works best, the shift of the tunes, and the strength of the field errors. */
export const HID = { ph: 7, v: 2.4, foc: 3, x1: 1.8, y1: 1.8, s1: 1.4, x2: 1.6, y2: 1.6, s2: 1.4, dqx1: 0.02, dqy1: 0.02, dqx2: 0.02, dqy2: 0.02 }; // typical size after a shutdown
/* ---------- resonances ---------- */
const LINES = {}; for (const r of [1, 2]) { const R = RING[r], a = Math.floor(R.qx), b = Math.floor(R.qy), L = LINES[r] = []; for (let m = 0; m <= 4; m++) for (let n = -3; n <= 4; n++) { const o = Math.abs(m) + Math.abs(n); if (!o || o > 4 || (m === 0 && n < 0)) continue; if (o === 4 && !(m === 4 || n === 4 || (m === 2 && Math.abs(n) === 2))) continue; let g = (x, y) => { while (y) [x, y] = [y, x % y]; return x; }; const k = g(m, Math.abs(n)); if (k > 1 && !(m === 2 && n === 0) && !(m === 0 && n === 2) && !(n === 0 || m === 0) ) continue; for (let p = -80; p <= 400; p++) { if (k > 1 && g(k, Math.abs(p)) > 1) continue; let lo = Infinity, hi = -Infinity; for (const x of [a, a + 1]) for (const y of [b, b + 1]) { const f = m * x + n * y; lo = Math.min(lo, f); hi = Math.max(hi, f); } if (p < lo || p > hi) continue; const diff = n < 0; L.push({ m, n, p, o, w: { 1: 7, 2: 2.6, 3: 0.9, 4: 0.16 }[o] * (diff ? 0.35 : 1), nrm: Math.hypot(m, n) }); } } }
export const lines = r => LINES[r];
/* loss exponent of a beam whose particles fill the line from (qx, qy) to the point shifted by its own charge */
export function resLoss(r, qx, qy, dq, str, fuzz) { let s = 0; const n = 7, w = 0.009 + fuzz; for (const l of LINES[r]) { let a = 0; for (let i = 0; i < n; i++) { const f = i / (n - 1), x = qx - dq * f, y = qy - dq * 1.08 * f, d = (l.m * x + l.n * y - l.p) / l.nrm / (l.o < 3 ? 1.7 : 1); a += Math.exp(-((d / w) ** 2)); } s += l.w * a / n; } return s * str; }
/* ---------- one machine section after another ---------- */
export function front(M, sp) { // source, linac, first line
  const { K, hid: H, h } = M, s = SPEC[sp], arc = K[s.src === 'srcA' ? 'arcA' : 'arcB'] / 100, hs = h[s.src];
  const I = s.I * (M.up.src ? 1.35 : 1) * (0.15 + 0.85 * arc) * (0.55 + 0.45 * hs), a = (K.ph - H.ph) / 7, b = (K.v - H.v) / 2.6, c = (K.foc - H.foc) / 3.4, u1 = 0.8 * a + 0.6 * b, u2 = 0.85 * b - 0.5 * a, u3 = c + 0.3 * b;
  const Tl = 0.93 * Math.exp(-0.5 * (u1 * u1 + 0.7 * u2 * u2 + u3 * u3)) * (0.82 + 0.18 * h.rf), dE = 0.9 * u1, spread = 1 + 0.55 * u2 * u2 + 0.25 * u1 * u1 + 0.4 * Math.max(0, arc - 0.8);
  const ex = K.x1 - H.x1 - 0.8 * dE, ey = K.y1 - H.y1, T1 = 0.96 * Math.exp(-(ex * ex + ey * ey) / (2 * 1.5 * 1.5)) * (0.9 + 0.1 * h.l1);
  return { s, I, Tl, dE, spread, u1, u2, u3, ex, ey, T1, arc };
}
const kinB = E => { const g = 1 + E / U; return { g, b: Math.sqrt(1 - 1 / (g * g)) }; };
export function ring1(M, sp, E, spill, boost) { // boost: hand over to ring 2 instead of a slow spill
  const { K, hid: H, h, up } = M, F = front(M, sp), s = F.s, k = kinB(s.inj), rev = RING[1].L / (k.b * C0), per = F.I * F.Tl * F.T1 * rev / (s.q1 * QE), n = K.turns, cool = up.cool && s.Z > 1;
  const full = cool ? 46 : 32, et = 1 / (1 + (n / full) ** 4) * Math.exp(-F.ex * F.ex / 14), N0 = per * n * et, eps = 150e-6 * Math.min(1, 0.3 + 0.7 * n / 30);
  const ramp = K.ramp1, V0 = 9 * F.spread * (0.6 + 0.1 * ramp), r = K.rf1 / V0, cap = 1 - Math.exp(-1.6 * r ** 2), Bf = clamp(0.46 / (1 + 0.35 * Math.max(0, r - 1)), 0.2, 0.46);
  const dQ = RP * s.q1 * s.q1 / s.A * N0 * cap / (2 * Math.PI * eps * k.b ** 2 * k.g ** 3 * Bf), qx = K.qx1 + H.dqx1, qy = K.qy1 + H.dqy1, R = resLoss(1, qx, qy, dQ, H.str1, 0.0035 * F.spread * (1 + 0.5 * Math.max(0, r - 1.6))), Tr = Math.exp(-R);
  const Br = bRho(sp, 1, E), B = Br / RING[1].rho, tr = B / ramp, tin = 0.12 + (cool ? 0.35 : 0), t = tin + 2 * tr + 0.25 + (boost ? 0.05 : spill), hold = tin + tr + (boost ? 0 : 0.4 * spill), N1 = N0 * cap * Tr;
  let p = M.vac.r1; const heavy = s.tau < 100; if (heavy) p *= 1 + (N0 - N1) * s.A / 197 / (up.neg ? 6e10 : 1.8e10); const Tv = Math.exp(-hold / (s.tau * 2e-11 / p)), N2 = N1 * Tv;
  const es = (K.s1 - H.s1) / 1.4, Te = boost ? 0.97 : (0.72 + 0.23 * h.sep1) * Math.exp(-0.5 * es * es), N3 = N2 * Te, rip = (1.05 - 0.75 * h.ps1) * (up.spill ? 0.45 : 1) * (1 + 0.03 * spill), duty = 1 / (1 + rip * rip);
  const j = s.A * 1.602e-10; // joule per ion and GeV per nucleon
  return { ...F, per, n, N0, eps, r, cap, dQ, qx, qy, R, Tr, p, Tv, es, Te, N1, N2, N: N3, t, tin, tr, B, Br, spill: boost ? 0 : spill, duty, limit: 2 * Math.PI * eps * k.b ** 2 * k.g ** 3 * 0.42 * 0.25 * s.A / (RP * s.q1 ** 2), lossLow: (per * n - N0 * cap * Tr) * s.inj * j, lossE: ((N1 - N2) * E * 0.5 + (N2 - N3) * E) * j, over: E > eMax(sp, 1) + 1e-6 };
}
export const BOOST = 4;
export function ring2(M, sp, E, spill) {
  const { K, hid: H, h, up } = M, e1 = eMax(sp, 1) * 0.96, A = ring1(M, sp, e1, 0, true), s = A.s, k = kinB(e1), strip = s.q2 !== s.q1 ? 0.9 : 1, ex = K.x2 - H.x2, ey = K.y2 - H.y2, T2 = 0.97 * Math.exp(-(ex * ex + ey * ey) / (2 * 1.25 * 1.25)) * strip, N0 = A.N * BOOST * T2;
  const kin1 = kinB(s.inj), eps = A.eps * (kin1.g * kin1.b) / (k.g * k.b), ramp = K.ramp2, V0 = 85 * (0.7 + 0.15 * ramp) * Math.sqrt(A.spread), r = K.rf2 / V0, cap = 1 - Math.exp(-1.7 * r * r), Bf = clamp(0.42 / (1 + 0.35 * Math.max(0, r - 1)), 0.18, 0.42), dQ = RP * s.q2 ** 2 / s.A * N0 * cap / (2 * Math.PI * eps * k.b ** 2 * k.g ** 3 * Bf);
  const qx = K.qx2 + H.dqx2, qy = K.qy2 + H.dqy2, R = 1.5 * resLoss(2, qx, qy, dQ, H.str2, 0.003 + 0.002 * Math.max(0, r - 1.6)), Tr = Math.exp(-R), B = bRho(sp, 2, E) / RING[2].rho, tr = B / ramp, t = 0.4 + 2 * tr + 0.4 + spill, N1 = N0 * cap * Tr, Tv = Math.exp(-(0.5 + tr + 0.4 * spill) / (s.tau * 25 * 2e-11 / M.vac.r2)), N2 = N1 * Tv, es = (K.s2 - H.s2) / 1.4, Te = (0.72 + 0.23 * h.sep2) * Math.exp(-0.5 * es * es), N3 = N2 * Te, rip = (0.98 - 0.72 * h.ps2) * (up.spill ? 0.45 : 1) * (1 + 0.02 * spill), j = s.A * 1.602e-10;
  return { A, ex2: ex, ey2: ey, T2, N0, r, cap, dQ, qx, qy, R, Tr, Tv, Te, es, N1, N2, N: N3, t, tr, B, spill, duty: 1 / (1 + rip * rip), t1: A.t * BOOST, lossE: (N0 - N2) * e1 * j + (N2 - N3) * E * j, e1, over: E > eMax(sp, 2) + 1e-6 };
}
/* ---------- secondary beams: particles delivered per ion on the production target ---------- */
export const YIELD = { pi: { n: 'π⁻', f: (sp, E) => 2.2e-6 * SPEC[sp].A ** 0.8 * Math.min(1.6, Math.max(0, E - 0.4) / 1.6) }, K: { n: 'K⁻', f: (sp, E) => 4e-8 * SPEC[sp].A ** 0.8 * Math.max(0, E - 6) / 23 }, rib: { n: 'rare isotopes', f: (sp, E) => 1.6e-7 * (sp === 'C' ? 1 : 0.6) * Math.min(1.3, E) } };
/* ---------- supercycle: every beam gets its share of the magnet cycles ----------
   beams: { id, sp, ring (0 linac only), E, spill, n: cycles per supercycle, want: ions or particles per second on target, kind } */
export function supercycle(M, beams, stop = () => false) {
  const L = [], out = { beams: [], T1: 0, T2: 0, T: 1, W: { lin: 0, r1: 0, r2: 0, pt: 0 }, P: 0 };
  for (const b of beams) { const dead = stop(b); let c = null; if (b.ring === 0) { const F = front(M, b.sp); c = { ...F, N: F.I * F.Tl * F.T1 / (F.s.q1 * QE), duty: 0.9, ring0: true }; } else if (b.ring === 1) { c = ring1(M, b.sp, b.E, b.spill); c.t1 = c.t; c.t2 = 0; } else { c = ring2(M, b.sp, b.E, b.spill); c.t2 = c.t; } const y = YIELD[b.kind] ? YIELD[b.kind].f(b.sp, b.E) * (0.4 + 0.6 * M.h.pt) : 1; const e = { b, c, y, dead, n: dead || b.ring === 0 ? 0 : b.n }; out.beams.push(e); if (e.n) { out.T1 += e.n * c.t1; out.T2 += e.n * c.t2; L.push(e); } }
  out.T = Math.max(0.5, out.T1, out.T2); let ohm1 = 0, ohm2 = 0;
  for (const e of out.beams) { const { b, c } = e; if (e.dead) { e.rate = 0; e.f = 0; continue; } if (b.ring === 0) { e.max = c.N * 2e-3 * e.y; e.rate = Math.min(e.max, 1.15 * b.want); e.f = e.rate / e.max; continue; }
    e.max = e.n * c.N * e.y / out.T; e.rate = Math.min(e.max, 1.15 * b.want); e.f = e.max ? e.rate / e.max : 0; const low = (c.A || c).lossLow * (b.ring === 2 ? BOOST : 1), g = e.n * e.f / out.T; out.W.lin += low * g; if (b.ring === 1) out.W.r1 += c.lossE * g; else { out.W.r1 += c.A.lossE * BOOST * g; out.W.r2 += c.lossE * g; } if (e.y < 1) out.W.pt += c.N * b.E * SPEC[b.sp].A * 1.602e-10 * g;
    ohm1 += e.n * (b.ring === 1 ? c.B ** 2 * (c.tr * 0.67 + c.spill) : BOOST * c.A.B ** 2 * c.A.tr * 0.67) / out.T; if (b.ring === 2) ohm2 += e.n * c.tr * 2 * M.K.ramp2 ** 2 / out.T; }
  out.ohm1 = ohm1; out.heat2 = ohm2; out.rms1 = ohm1 * (0.7 + 0.075 * M.K.ramp1); out.P = 4.5 + 2.6 * ohm1 * (0.75 + 0.06 * M.K.ramp1); return out;
}
// magnet field of both rings against time, for the display
export function pattern(sc) { const a = [[0, 0.05]], b = [[0, 0.05]], tag = [], t2 = []; let t = 0, u = 0; for (const e of sc.beams) for (let i = 0; i < e.n; i++) { const c = e.c, one = (k, B) => { const s = t; a.push([t += k.tin, 0.05], [t += k.tr, B], [t += (k.spill || 0.05) + 0.1, B], [t += k.tr, 0.05]); const end = s + k.t; a.push([t = end, 0.05]); tag.push({ e, s, t: end, spill: k.spill ? [s + k.tin + k.tr + 0.05, s + k.tin + k.tr + 0.05 + k.spill] : null }); }; if (e.b.ring === 1) one(c, c.B); else { const s = t; for (let j = 0; j < BOOST; j++) one(c.A, c.A.B); let w = Math.max(u, s); b.push([w, 0.05], [w += c.t1, 0.05], [w += c.tr, c.B], [w += c.spill, c.B], [w += c.tr, 0.05]); t2.push({ e, s: w - c.tr - c.spill, t: w - c.tr }); u = w; } } const T = Math.max(sc.T, t, u); a.push([T, 0.05]); b.push([T, 0.05]); return { a, b, T, tag, t2 }; }
