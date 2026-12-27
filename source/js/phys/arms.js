/* Where things fly behind the magnets now standing in the hall: the primary beam and typical products, traced through the real field. */
import { BEAMS, M, P } from './data.js';
import { buildSetup, transport, isect } from './transport.js';
import { DET } from './detectors.js';
import { RX } from './astro.js';
const U = 0.93149410, STILL = { u: () => 0.5, g: () => 0, int: () => 0 };
// momentum (GeV/c), charge and mass of one beam particle
export function beamPart(beam, E) { const b = BEAMS[beam]; if (!b.q) return null; const A = b.A || 1, m = b.A ? A * U : b.m; return { p: b.A ? A * Math.sqrt(E * E + 2 * E * U) : Math.sqrt((E + b.m) ** 2 - b.m ** 2), q: b.q, m }; }
/* Typical products. k: short name, n: label */
export function species(beam, E) {
  const b = BEAMS[beam], B = beamPart(beam, E), L = [{ k: 'n', n: 'Neutrals', q: 0, p: 1, m: M.n, col: 0xe8eee9 }], v = beam === 'g' ? 0 : B.p / Math.hypot(B.p, B.m), g = 1 / Math.sqrt(1 - v * v), at = (m, f = 1) => m * v * g * f;
  if (b.rib) { const R = RX[beam]; L.push({ k: 'b', n: 'Beam', ...B, col: 0xffffff }, { k: 'f', n: `Fragments, ${R.f.lab}`, q: R.f.z, p: at(R.f.m), m: R.f.m, col: 0xffb52e }); if (R.n.z) L.push({ k: 'p', n: R.n.z === 1 ? 'Protons at beam speed' : 'Helium at beam speed', q: R.n.z, p: at(R.n.m), m: R.n.m, col: 0x8fa2ff }); else L.push({ k: 'p', n: 'Protons at beam speed', q: 1, p: at(M.p), m: M.p, col: 0x8fa2ff }); return L; }
  if (b.ion) { L.push({ k: 'b', n: 'Beam and heavy fragments', ...B, col: 0xffffff }, { k: 'p', n: 'Protons at beam speed', q: 1, p: at(M.p), m: M.p, col: 0x8fa2ff }); const h = Math.max(0.35, at(M.p) * 0.35); L.push({ k: 's', n: `Slow protons and π⁺, ${h.toFixed(1)} GeV/c`, q: 1, p: h, m: M.p, col: 0xff7a5c }, { k: 'm', n: `π⁻, ${h.toFixed(1)} GeV/c`, q: -1, p: h, m: M.pi, col: 0xff7a5c }); return L; }
  const p0 = B ? B.p : 0.9 * E, h = p0 * 0.3; if (B) L.push({ k: 'b', n: 'Beam', ...B, col: 0xffffff }); L.push({ k: 'p', n: `Positive, ${h.toPrecision(2)} GeV/c`, q: 1, p: h, m: M.p, col: 0x8fa2ff }, { k: 'm', n: `Negative, ${h.toPrecision(2)} GeV/c`, q: -1, p: h, m: M.pi, col: 0xff7a5c }); if (h > 1) L.push({ k: 's', n: `Positive, ${(h * 0.35).toPrecision(2)} GeV/c`, q: 1, p: h * 0.35, m: M.pi, col: 0xffb52e }); return L;
}
const magnets = items => { const S = buildSetup(items.filter(i => DET[i.type].magnet), {}); S.vols = S.vols.filter(v => v.k === 10); return S; };
/* Path of one particle that leaves the target along the beam: points x y z from the target on */
export function trace(items, s, z0 = 0, S = magnets(items)) { const path = []; transport(S, STILL, { p: s.p, px: 0, py: 0, pz: s.p, x: 0, y: 0, z: z0, q: s.q, m: s.m, code: s.q ? 3 : 4 }, path); return path; }
export const paths = (items, beam, E) => { const S = magnets(items); return species(beam, E).map(s => ({ ...s, path: trace(items, s, 0, S) })); };
export const hasField = items => items.some(i => DET[i.type].magnet && (i.fs ?? 1) > 0);
/* point and heading at a given flight distance from the target */
export function along(path, d) { let s = 0; for (let i = 3; i < path.length; i += 3) { const dx = path[i] - path[i - 3], dy = path[i + 1] - path[i - 2], dz = path[i + 2] - path[i - 1], l = Math.hypot(dx, dy, dz); if (s + l >= d) { const f = (d - s) / l; return { x: path[i - 3] + dx * f, y: path[i - 2] + dy * f, z: path[i - 1] + dz * f, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) }; } s += l; } return null; }
/* the volumes that the primary beam really crosses, bent by every magnet on its way */
export function beamHits(S, beam, E) { const b = beamPart(beam, E); if (!b || !S.mags.some(m => m.B && !m.cyl)) return; const path = []; transport({ ...S, vols: S.vols.filter(v => v.k === 10) }, STILL, { p: b.p, px: 0, py: 0, pz: b.p, x: 0, y: 0, z: -12, q: b.q, m: b.m, code: 3 }, path);
  for (const v of S.vols) { if (v.k === 10) continue; v.inBeam = false; for (let i = 3; i < path.length && !v.inBeam; i += 3) { const dx = path[i] - path[i - 3], dy = path[i + 1] - path[i - 2], dz = path[i + 2] - path[i - 1], l = Math.hypot(dx, dy, dz); if (l < 1e-9) continue; const h = isect(v, path[i - 3], path[i - 2], path[i - 1], dx / l, dy / l, dz / l); if (h && h[0] < l) v.inBeam = true; } } }
void P;
