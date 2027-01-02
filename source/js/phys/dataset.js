// From simulated events to candidate lists, spectra, projections and fits.
import { M, P, SPM, SPZ, CH, XS, SECRET } from './data.js';
import { ncoll, npart, meanY } from './ions.js';
import { RNG, hash, Phi, poisQ, voigt, gaus, clamp, relBW } from './math.js';
import { simEvent, produced, THR } from './sim.js';
import { kinOf, mkShape } from './shape.js';

const HY = { 'pi+': [2, 1], 'pi-': [2, -1], 'K+': [3, 1], 'K-': [3, -1], 'p+': [4, 1], 'e+': [0, 1], 'e-': [0, -1], 'mu+': [1, 1], 'mu-': [1, -1], 'h3+': [7, 2], 'h4+': [8, 2] };
const SUBM = { pi0: M.pi0, eta: P.eta.m, Lam: P.Lam.m, Jpsi: P.Jpsi.m };
const REFL = ['rho', 'K0s', 'Kst', 'phi', 'Lam', 'L1520', 'D0'], RCH = ['pipi', 'KK', 'Kpi', 'ppi', 'pK'];
const FB = { gg: 1, pi0g: 2, pipi: 1, pipipi0: 1, pipig: 1.5, pipieta: 1, KK: 0.5, Kpi: 1, ppi: 0.5, ppip: 2.5, pK: 1, Lg: 1, Lpip: 1.5, Lpim: 0.75, LK: 0.75, Kpipi: 1, pKpi: 1, ee: 2.5, mumu: 2.5, Jg: 2, tof: 2, tofp: 5, h3pi: 0.5, h4pi: 0.5 }; // fine grid, MeV

// peak position on the axis of a spectrum: the time-of-flight spectrum is drawn in mass squared
export const posOf = (id, ch) => CH[ch].single ? (P[id].m / (P[id].z || 1)) ** 2 : P[id].m;

/* ---------- event samples, cached per setup ---------- */
export function getSample(S, run, key, tick) {
  const c = S.cache || (S.cache = {}); if (c[key]) return c[key]; const gk = { y: [], pt: [], th: [], p: [], w: [] }, note = (o, w = 1) => { const k = kinOf(run, o); gk.y.push(k[0]); gk.pt.push(k[1]); gk.th.push(k[2]); gk.p.push(k[3]); gk.w.push(w); return k; };
  const ion = !!run.ion, [id, mode] = key.split('|'), rng = RNG(hash(key + '#' + (run.seed || 1)) + (run.mcSalt || 0)), ev = []; let n = 0; const q = run.quality || 1;
  if (id === 'mb') { const N = ion ? Math.round(q * 1100) : Math.round(q * (run.meanTracks > 4 ? 3500 : run.meanTracks > 1 ? 6000 : 16000)); for (let i = 0; i < N; i++) { const e = simEvent(S, run, rng); if (!e) continue; n++; if (!ion) for (const o of e.gen) if (o.sp === 'pi' && o.q < 0) note(o); if (e.pt > 0 && e.obj.length) { ev.push(ion ? { o: e.obj, pt: e.pt, f: e.f, c: e.c, N: e.N } : { o: e.obj, pt: e.pt }); } if (tick && !(i % 500)) tick(); } }
  else if (id[0] === '+' || id[0] === '-') { const sp = id.slice(1), N = Math.round(q * 6000); for (let i = 0; i < N; i++) { const e = simEvent(S, run, rng, null, null, { sp, q: (id[0] === '+' ? 1 : -1) * (sp === 'h3' || sp === 'h4' ? 2 : 1), y: mode }); if (!e) continue; n++; note(e.gen.find(o => o.fc)); if (e.pt > 0) ev.push({ o: e.obj.filter(x => x.fc), pt: e.pt, c: e.c }); } }
  else if (id === 'fK' || id === 'fp') { const N = Math.round(q * 2500); for (let i = 0; i < N; i++) { const e = simEvent(S, run, rng, null, null, id === 'fK' ? 'K' : 'p'); if (!e) continue; n++; { const o = e.gen.find(o => o.fc && o.q < 0); if (o) note(o); } if (e.pt > 0) ev.push({ o: e.obj.filter(x => x.fc), pt: e.pt }); } }
  else if (id === 'pi0' && mode === 'gg') { const N = Math.round(q * (ion ? 4000 : 50000)); for (let i = 0; i < N && ev.length < 2600 * q; i++) { const e = simEvent(S, run, rng, null, 'pi0s'); if (!e) continue; n++; for (const o of e.gen) if (o.sp === 'pi0') o._k4 = note(o, 1 / (e.f || 1)); if (e.pt > 0 && e.obj.length > 1) ev.push({ o: e.obj, pt: e.pt, f: e.f, c: e.c }); if (tick && !(i % 1000)) tick(); } }
  else if (id === 'dal' || id === 'dalEta') { const N = Math.round(q * 9000); for (let i = 0; i < N && ev.length < 1500 * q; i++) { const e = simEvent(S, run, rng, null, 'dal', id === 'dalEta' ? 'eta' : null); if (!e || !e.X) continue; n++; const o = e.obj.filter(x => x.sig && x.k); if (e.pt > 0 && o.length >= 2) ev.push({ o, pt: e.pt, c: e.c }); } }
  else { const nd = CH[mode].d.length, wide = P[id].w > 0.03, max = wide ? 26000 : Math.round(q * 12000), want = wide ? 5000 : Math.round(q * (nd === 2 ? 2400 : 1200)); let tries = 0;
    if (id !== 'DY' && id !== 'RAD') produced(run, id, mode); // sets photon-beam envelope
    while (tries < max && ev.length < want) { tries++; let wt = 1; if (id === 'DY') { const lo = 0.9, hi = 0.85 * run.rs - 0.5; if (hi < 1.2) break; const m = lo * Math.pow(hi / lo, rng.u()); run._dyM = m; wt = m * Math.log(hi / lo) * Math.pow(m, -3) * Math.pow(1 - m / run.rs, 10); }
      if (id === 'RAD') { const T = run.ion.h.trad, mx = Math.min(3, 12 * T), g = m => m * Math.sqrt(m) * Math.exp(-m / T), pk = g(1.5 * T); let m; do { m = 0.03 + mx * rng.u(); } while (rng.u() * pk > g(m)); run._dyM = m; }
      if (tries === 2500 && ev.length < 2 || tries === 5000 && ev.length < 8) break; run._ue = id === 'Jpsi' || ion && id === 'Lam'; const e = simEvent(S, run, rng, id, mode, null, null, nd); if (!e) { if (id === 'DY') n++; if (tries > 400 && !n) break; continue; } n++; const kx = note(e.X), s = e.obj.filter(x => x.sig); if (e.pt > 0 && s.length >= nd) ev.push({ o: s, ue: id === 'Lam' || id === 'Jpsi' ? e.obj.filter(x => !x.sig) : null, pt: e.pt, X: { m: e.X.m, f: e.X.flight || 0, lf: e.X.lamFlight || 0, p: Math.hypot(e.X.px, e.X.py, e.X.pz), k: kx }, wt, c: e.c, f: e.f }); if (tick && !(tries % 500)) tick(); }
    if (tries >= max && ev.length < 3) ev.length = 0; }
  return c[key] = { ev, n, gk };
}

/* ---------- candidates ---------- */
const V = () => ({ px: 0, py: 0, pz: 0, E: 0 });
function smear(o, h, run, rng, v) {
  if (o.k === 0) { const E = Math.max(0.005, o.E * (1 + o.sE * rng.g()) * (1 + run.dCal)); const a = o.sa * rng.g(), b = o.sa * rng.g(); const x = o.dx + a, y = o.dy + b * (1 - 0.3 * Math.abs(o.dy)), z = o.dz - (o.dx * a + o.dy * b) / (Math.abs(o.dz) > 0.2 ? o.dz : 0.2 * (o.dz < 0 ? -1 : 1)), l = E / Math.hypot(x, y, z); v.px = x * l; v.py = y * l; v.pz = z * l; v.E = E; return; }
  const p = o.p / Math.max(0.2, 1 + o.sk * rng.g()) * (1 + run.dTrk), a = o.sb * rng.g(), b = o.sn * rng.g(), n = o.bd, cx = o.dy * n[2] - o.dz * n[1], cy = o.dz * n[0] - o.dx * n[2], cz = o.dx * n[1] - o.dy * n[0];
  const x = o.dx + a * n[0] + b * cx, y = o.dy + a * n[1] + b * cy, z = o.dz + a * n[2] + b * cz, l = p / Math.hypot(x, y, z); v.px = x * l; v.py = y * l; v.pz = z * l; v.E = Math.sqrt(p * p + h * h);
}
const mass = vs => { let a = 0, b = 0, c = 0, e = 0; for (const v of vs) { a += v.px; b += v.py; c += v.pz; e += v.E; } return Math.sqrt(Math.max(0, e * e - a * a - b * b - c * c)); };
class Cands {
  constructor(nd) { this.nd = nd; this.m = []; this.w = []; this.d = []; this.f = []; this.v = []; this.ct = []; this.cs = []; this.pt = []; this.eg = []; this.mt = []; this.kp = []; this.kt = []; this.r = []; this.tk = []; this.cn = null; }
  get n() { return this.m.length; }
}
/* Build all candidates of a final state. Every candidate keeps the information the cuts act on, so cut
   efficiencies are evaluated analytically and spectra stay smooth at any luminosity. */
export function buildDataset(S, run, chId, tick) {
  const ch = CH[chId], nd = ch.d.length, rng = RNG(hash('c' + chId + run.seed)), procs = [];
  const slots = ch.d.map(s => s === 'g' ? { g: 1 } : s === 'x' ? { x: 1 } : { h: HY[s][0], q: HY[s][1] });
  const nsub = ch.sub === 'pi0' || ch.sub === 'eta' ? 2 : ch.sub ? 2 : 0, subAt = chId === 'pi0g' ? 0 : ch.sub === 'pi0' || ch.sub === 'eta' ? 2 : 0;
  const hasG = slots.some(s => s.g), lep = chId === 'ee' ? 'fe' : chId === 'mumu' || chId === 'Jg' ? 'fm' : null;
  const add = (kind, id, mode, key, nExp, kern) => { const smp = getSample(S, run, key, tick); if (!smp.n || !smp.ev.length) { procs.push({ kind, id, mode, nExp, c: new Cands(nd), kern, n: smp.n, scale: 0 }); return; }
    const sh = kind === 'sig' ? mkShape(run, id, smp.gk) : null; if (sh) for (const e of smp.ev) if (e.X?.k) e.X.r = sh.r(e.X.k); const c = fill(kind, id, smp, kern, sh); procs.push({ kind, id, mode, nExp, c, kern, n: smp.n, gk: smp.gk, sh, scale: nExp / smp.n * run.live }); };
  const tmp = Array.from({ length: 6 }, V);
  function fill(kind, id, smp, kern, sh) {
    const c = new Cands(nd), isMB = kind === 'mb', ion = !!run.ion, crowd = ion && (isMB || kind === 'ue' || id === 'pi0' && chId === 'gg'), rep = isMB && ion ? 2 : isMB ? (hasG && nd < 4 || nd === 2 ? 4 : 2) : kind === 'sig' ? (nd === 2 ? 4 : 6) : 3, cap = isMB ? 60000 : 60000, X = id ? P[id] : null; let stop = false; if (ion) c.cn = []; let wA = 1;
    const use = [];
    const emit = (ev, truth, narrow) => {
      // photon separation
      for (let i = 0; i < nd; i++) if (use[i].k === 0) for (let j = 0; j < i; j++) if (use[j].k === 0) { const a = Math.hypot(use[i].dx - use[j].dx, use[i].dy - use[j].dy, use[i].dz - use[j].dz); if (a < Math.max(use[i].sep, use[j].sep) && use[i].cal === use[j].cal) return; }
      const pr0 = kind === 'sig' && id === 'pi0' && chId === 'gg' ? use[0].pi0 : null, rr = kind !== 'sig' ? 1 : pr0 ? pr0._k4 ? sh.r(pr0._k4) : 1 : ev.X?.r || 1; let w0 = ev.pt * (ev.wt || 1) * rr; if (crowd) { let k = 0; for (let i = kind === 'ue' ? 2 : 0; i < nd; i++) { const a = use[i].pi0 || use[i]; let old = false; for (let j = 0; j < i; j++) if ((use[j].pi0 || use[j]) === a) old = true; if (!old) k++; } w0 *= wA / Math.pow(ev.f || 1, k); } for (const o of use) if (o.k) { if (o.ghost && !lep) return; if (lep === 'fm' && !o.mu) return; if (lep === 'fe' && !o.eTag) return; w0 *= o.ghost ? 1 : o.ew; }
      for (let r = 0; r < rep; r++) {
        for (let i = 0; i < nd; i++) smear(use[i], slots[i].g ? 0 : SPM[slots[i].h], run, rng, tmp[i]);
        let ms = 0;
        if (nsub) { ms = mass(tmp.slice(subAt, subAt + 2)); const M0 = SUBM[ch.sub]; const a = use[subAt], b = use[subAt + 1]; let sg = a.k === 0 ? 0.5 * M0 * Math.hypot(a.sE, b.sE, (a.sa + b.sa) / Math.max(0.02, Math.hypot(a.dx - b.dx, a.dy - b.dy, a.dz - b.dz))) : ch.sub === 'Jpsi' ? 0.5 * M0 * Math.hypot(a.sk, b.sk, 0.004) : Math.max(0.0012, 0.045 * Math.hypot(a.sk, b.sk)); if (Math.abs(ms - M0) > 2.5 * sg) continue; }
        let m = mass(tmp.slice(0, nd)); if (nsub) m += SUBM[ch.sub] - ms;
        if (m < ch.range[0] - 0.02 || m > ch.range[1] + 0.05) continue;
        let px = 0, py = 0, pz = 0, E = 0; for (let i = 0; i < nd; i++) { px += tmp[i].px; py += tmp[i].py; pz += tmp[i].pz; E += tmp[i].E; } const pp = Math.hypot(px, py, pz);
        c.m.push(m); c.w.push(w0 / rep); let eg = 9; for (let i = 0; i < nd; i++) { const o = use[i]; if (slots[i].g) { c.d.push(99); c.f.push(1); eg = Math.min(eg, tmp[i].E); } else { const h = slots[i].h; if (o.si === h) { c.d.push(o.dn); c.f.push(1); } else { c.d.push(-o.d[h]); c.f.push(lep === 'fe' ? o.fe : lep === 'fm' ? o.fm : 0.0015); } } }
        c.eg.push(eg); if (ion) c.cn.push(ev.c || 0); c.pt.push(Math.hypot(px, py)); c.kp.push(pp); c.kt.push(Math.acos(clamp(pz / pp, -1, 1))); c.r.push(rr); c.tk.push(kind !== 'sig' ? null : pr0 ? pr0._k4 || null : ev.X?.k || null); c.mt.push(truth ? ev.X.m : 0);
        // vertex: flight distance over its resolution (0 = prompt)
        let vs = 0, ct = -1; const tr = use.filter(o => o.k); if (tr.length >= 2) { const a = tr[0], b = tr[tr.length - 1], ca = Math.min(1, a.dx * b.dx + a.dy * b.dy + a.dz * b.dz), sa = Math.sqrt(Math.max(1e-10, 1 - ca * ca)), sL = 1.2 * Math.hypot(a.ip, b.ip) / sa;
          const Lt = truth || kind === 'refl' ? (chId === 'Lg' || chId === 'Lpip' ? ev.X.lf : ev.X.f) : kind === 'ue' && (chId === 'Lg' || chId === 'Lpip') ? ev.X.f : 0; const Lm = Lt + sL * rng.g(); vs = Lt ? Lt / sL : 0; if (truth && X.ct) ct = Math.max(0, Lm * m / pp); else ct = Math.abs(sL * rng.g()) * m / pp * (rng.u() < 0.03 ? 6 : 1); }
        c.v.push(vs); c.ct.push(ct);
        // decay angle of the first daughter (or of the composite) in the rest frame, against the flight direction
        { let a = tmp[0]; if (nsub && subAt === 0) { a = V(); for (let i = 0; i < 2; i++) { a.px += tmp[i].px; a.py += tmp[i].py; a.pz += tmp[i].pz; a.E += tmp[i].E; } } const mr = Math.sqrt(Math.max(1e-9, E * E - pp * pp)), g = E / mr, b = pp / E, pl = (a.px * px + a.py * py + a.pz * pz) / pp, pst = Math.sqrt(Math.max(1e-12, a.E * a.E - a.px * a.px - a.py * a.py - a.pz * a.pz)); const ps = g * (pl - b * a.E), Es = g * (a.E - b * pl), pm = Math.sqrt(Math.max(1e-12, Es * Es - pst * pst)); c.cs.push(clamp(ps / pm, -1, 1)); }
      }
      if (c.n > cap) stop = true;
    };
    // recursive assignment of objects to slots
    const rec = (ev, list, i) => {
      if (stop) return; if (i === nd) { if (chId !== 'gg' || id !== 'pi0') void 0; let truth = kind === 'sig' && !(id === 'pi0' && chId === 'gg'); if (truth) for (let j = 0; j < nd; j++) { const o = use[j]; if (o.k && slots[j].h !== o.si || o.k === 0 && o.fake) { truth = false; break; } if (nsub && ((j >= subAt && j < subAt + 2) !== !!o.sub)) { truth = false; break; } }
        if (kind === 'sig' && !truth && id !== 'pi0') return; if (kind === 'refl' && use.every((o, j) => slots[j].h === o.si)) return;
        if (chId === 'gg' && (isMB || id === 'pi0')) { const same = use[0].pi0 && use[0].pi0 === use[1].pi0; if (isMB && same || !isMB && !same) return; if (same) { emit({ pt: ev.pt, f: ev.f, c: ev.c, X: { m: M.pi0, f: 0, lf: 0 } }, true); return; } }
        emit(ev, truth); return; }
      const s = slots[i];
      for (let a = 0; a < list.length; a++) { const o = list[a]; if (use.includes(o)) continue; if (s.g ? o.k !== 0 : !o.k || o.q !== s.q) continue;
        // identical neighbours: keep one ordering
        if (i && ch.d[i] === ch.d[i - 1] && !(chId === 'Lpim' && i === 2) && !(chId === 'pi0g' && i === 2) && list.indexOf(use[i - 1]) > a) continue;
        if (!s.g && o.si !== s.h && !lep) { if (o.d[s.h] > 11) continue; }
        if (crowd && isMB) { const a = Math.min(1, kap * imp(o, s)); if (rng.u() > a) continue; const w1 = wA; wA /= a; use[i] = o; rec(ev, list, i + 1); use.length = i; wA = w1; continue; }
        use[i] = o; rec(ev, list, i + 1); use.length = i; }
    };
    // crowded events have far more combinations than needed: draw them in proportion to how well they pass identification
    var kap = 1; var imp = (o, s) => s.g ? 1 : lep ? (lep === 'fe' ? (o.eTag ? 0.02 + o.fe : 1e-9) : o.mu ? 0.02 + o.fm : 1e-9) : 0.04 + (o.si === s.h ? pidPass(o.dn, 1, 2) : pidPass(-o.d[s.h], 0.0015, 2));
    if (crowd && isMB) { let comb = 0; for (const ev of smp.ev) { let k = 1; for (const s of slots) { let q = 0; for (const o of ev.o) if (s.g ? o.k === 0 : o.k && o.q === s.q && (o.si === s.h || lep || o.d[s.h] <= 11)) q += imp(o, s); k *= q; } comb += k; } kap = Math.max(1e-4, Math.min(30, Math.pow(26000 / Math.max(1, comb), 1 / nd))); }
    let ne = 0;
    for (const ev of smp.ev) { ne++; if (stop) break;
      if (kind === 'ue') { // true sub-composite combined with unrelated particles
        const sb = ev.o; if (sb.length < 2 || !ev.ue.length) continue; const a = sb.find(o => o.k && o.q === slots[0].q), b = sb.find(o => o.k && o !== a && o.q === slots[1].q); if (!a || !b || a.si !== slots[0].h) continue; use[0] = a; use[1] = b;
        for (const o of ev.ue) { const s = slots[2]; if (s.g ? o.k !== 0 : !o.k || o.q !== s.q) continue; use[2] = o; emit(ev, false); } use.length = 0; continue; }
      const list = kind === 'sig' || kind === 'refl' || kind === 'dal' ? ev.o : ev.o; if (list.length < nd) continue; rec(ev, list, 0); use.length = 0; }
    if (stop && ne < smp.ev.length) c.renorm = smp.ev.length / ne;
    return c;
  }
  if (ch.single) { // time-of-flight mass spectrum of negative tracks
    const ion = !!run.ion, sg = ch.sg, m2lo = ch.range[0], m2hi = ch.range[1]; for (const [key, id, si, n] of !ion ? [['mb', 'tpi', 2, 1], ['fK', 'tK', 3, null], ['fp', 'tp', 4, null]] : sg < 0 ? [['-pi|pim', 'tpi', 2, 0], ['-K|Km', 'tK', 3, 0], ['-p|pbar', 'tp', 4, 0]] : [['+pi|pip', 'tpi', 2, 0], ['+K|Kp', 'tK', 3, 0], ['+p|p', 'tpr', 4, 0], ['+d|d', 'td', 5, 0], ['+t|t', 'tt', 6, 0], ['+h3|h3', 'th', 7, 0], ['+h4|h4', 'td', 8, 0]]) {
      const smp = getSample(S, run, key, tick), c = new Cands(1); if (ion) c.cn = []; const nk = ion ? meanY(key.split('|')[1], run.rs, run.ion.Am) : n ?? run._mult[si === 3 ? 0 : 1], Z = SPZ[si]; if (!smp.n || !nk) continue; const sh = si === 8 ? null : mkShape(run, id, smp.gk), ngen = smp.gk.w.length / smp.n;
      for (const ev of smp.ev) for (const o of ev.o) { if (!o.k || o.q * sg < 0 || !o.tl || o.ghost || o.si !== si && !(n && o.si < 3)) continue; if (n && o.si !== si) continue; const rr = sh ? sh.r(kinOf(run, { px: o.p * o.dx, py: o.p * o.dy, pz: o.p * o.dz, m: SPM[si] })) : 1;
        for (let r = 0; r < 8; r++) { const p = o.p / Z / Math.max(0.2, 1 + o.sk * rng.g()) * (1 + run.dTrk), t = (o.tt + o.ts * rng.g()) * 0.299792458 / o.tl, m2 = p * p * (t * t - 1); if (m2 < m2lo || m2 > m2hi) continue; c.m.push(m2); c.w.push(ev.pt / 8 * rr); c.r.push(rr); c.kp.push(p); c.kt.push(Math.acos(clamp(o.dz, -1, 1))); c.d.push(99); c.f.push(1); c.v.push(0); c.ct.push(-1); c.cs.push(0); c.pt.push(o.p * Math.hypot(o.dx, o.dy)); c.eg.push(p); if (ion) c.cn.push(ev.c); c.mt.push((SPM[si] / Z) ** 2); } }
      procs.push({ kind: si === 8 ? 'refl' : 'sig', id, mode: chId, nExp: run.nInt * nk * ngen, c, kern: si === 8 ? 0.5 : 0, n: smp.n, gk: smp.gk, sh, gen: { n: run.nInt * nk * ngen, sig: (ion ? 1 : run._sInel) * nk * ngen }, scale: run.nInt * nk / smp.n * run.live });
    }
    const c = new Cands(1), smp = getSample(S, run, 'mb'); // wrongly timed tracks: flat tail
    for (let i = 0; i < 1500; i++) { c.m.push(ch.range[0] + (ch.range[1] - ch.range[0]) * rng.u()); c.w.push(1 / 1500); c.d.push(99); c.f.push(1); c.v.push(0); c.ct.push(-1); c.cs.push(0); c.pt.push(0.4 * rng.exp()); c.eg.push(2 * rng.exp()); c.mt.push(0); c.r.push(1); c.kp.push(0.1 + 1.2 * rng.exp()); c.kt.push(Math.acos(1 - 1.2 * rng.u() ** 2)); }
    let tr = 0; for (const ev of smp.ev) for (const o of ev.o) if (o.k && o.q * ch.sg > 0 && o.tl) tr += ev.pt / (ev.f || 1); procs.push({ kind: 'mb', c, kern: 1, n: 1, scale: run.nInt * run.live * tr / Math.max(1, smp.n) * (ch.sg > 0 ? 0.0012 : 0.004) });
    return finish();
  }
  add('mb', null, null, 'mb', run.nInt, 1);
  if (chId === 'gg') { add('sig', 'pi0', 'gg', 'pi0|gg', produced(run, 'pi0', 'gg').n, 0); const p = procs[procs.length - 1]; if (p.c.n) { let s = 0; for (const w of p.gk.w) s += w; p.scale = run.nInt / p.n * run.live; p.nExp = run.nInt * s / p.n; p.gen = { n: p.nExp, sig: (run.ion ? 1 : run._sInel) * s / p.n }; } }
  for (const id in P) { const X = P[id]; if (X.tof || X.hot || !X.modes[chId] || id === 'pi0' && chId === 'gg') continue; const pr = produced(run, id, chId); if (!(pr.n > 0.5)) continue; add('sig', id, chId, id + '|' + chId, pr.n, 0); }
  if (RCH.includes(chId)) for (const id of REFL) { const X = P[id], md = Object.keys(X.modes).find(m => RCH.includes(m)); if (md === chId || !md) continue; if (id === 'phi' && chId === 'pipi') continue; const pr = produced(run, id, md); if (pr.n > 1) add('refl', id, md, id + '|' + md, pr.n, 0.5); }
  if (['Lg', 'Lpip', 'Lpim', 'LK'].includes(chId)) { const pr = produced(run, 'Lam', 'ppi'); if (pr.n > 1) add('ue', 'Lam', chId, 'Lam|ppi', pr.n, 1); }
  if (chId === 'Jg') { const pr = produced(run, 'Jpsi', 'mumu'); if (pr.n > 1) add('ue', 'Jpsi', chId, 'Jpsi|mumu', pr.n, 1); }
  if (chId === 'ee') { const n0 = produced(run, 'pi0').n; add('dal', 'pi0', 'dal', 'dal', n0 * 0.0117, 0.5); const ne = produced(run, 'eta').n; if (ne > 1) add('dal', 'eta', 'dal', 'dalEta', ne * 0.0069, 0.5); }
  if (chId === 'ee' || chId === 'mumu') { const sDY = { p: 1.6e-5, pi: 4e-5, K: 3e-5, g: 4e-7 }[run.beam]; let T; if (run.ion) { let a = 0; for (let i = 0; i < 20; i++) a += ncoll(npart(run.ion.Am, 2.5 + 5 * i)) / 20; T = run.nInt * a * 1.6e-5 / 30; } else T = run.nInt * sDY / run._sInel * Math.pow(run._A || 9, 0.95 - run._alpha); if (run.rs > 2.6) add('dy', 'DY', chId, 'DY|' + chId, T, 0.5); }
  if (chId === 'ee' && run.ion) add('rad', 'RAD', 'ee', 'RAD|ee', run.nInt * meanY('RAD', run.rs, run.ion.Am), 0.5);
  return finish();

  function finish() {
    // the search needs to know what a dark photon of a given coupling would look like, whether or not there is one
    const ax = procs.findIndex(p => p.kind === 'sig' && p.id === 'Ax'), axp = ax >= 0 ? procs[ax] : null; if (ax >= 0 && !SECRET.ax) procs.splice(ax, 1);
    if (run.nz) { const D = ch.d, nzf = Math.max(D.includes('g') ? run.nz[0] : 0, D.some(d => d !== 'g') || ch.single ? run.nz[1] : 0); for (const p of procs) if (p.kind === 'mb' || p.kind === 'ue') p.scale *= 1 + nzf; } // noise hits fake extra clusters and tracks
    const fb = FB[chId] / 1000, lo = ch.range[0], nb = Math.round((ch.range[1] - lo) / fb), ds = { axp, id: chId, fb, lo, nb, procs, runSeed: run.seed, nd, thr: ch.single ? -9 : ch.d.reduce((s, x) => s + (x === 'g' ? 0 : SPM[HY[x][0]]), 0) };
    // resolution versus mass from true signal candidates
    const pts = []; for (const p of procs) if (p.kind === 'sig' && p.c.n > 20) { let s = 0, sw = 0; const r = []; for (let i = 0; i < p.c.n; i++) r.push(Math.abs(p.c.m[i] - p.c.mt[i] * (1))); r.sort((a, b) => a - b); void s; void sw; const sg = r[Math.floor(0.683 * r.length)]; p.res = Math.max(1e-4, sg); p.shape = twoGauss(r, p.res); pts.push([posOf(p.id, chId), p.res, p.shape, P[p.id].w > 0.03 ? accept(p) : null]); }
    pts.sort((a, b) => a[0] - b[0]); ds.res = pts;
    const u = new Float32Array(nb), rg = RNG(hash('u' + chId + run.seed)); for (let i = 0; i < nb; i++) u[i] = rg.u(); ds.u = u; return ds;
  }
}
/* Acceptance across a broad line: ratio of accepted to generated line shape, exp(quadratic) */
function accept(p) { const X = P[p.id], thr = THR[Object.keys(X.modes)[0]] || 0, a = Math.max(thr + 0.002, X.m - 1.8 * X.w), b = X.m + 2.5 * X.w, n = 14, y = new Array(n).fill(0), g = new Array(n).fill(0); for (let i = 0; i < p.c.n; i++) { const k = Math.floor((p.c.mt[i] - a) / (b - a) * n); if (k >= 0 && k < n) y[k] += p.c.w[i] / p.c.r[i]; } for (let i = 0; i < n * 10; i++) g[Math.floor(i / 10)] += relBW(a + (b - a) * (i + 0.5) / n / 10, X.m, X.w, thr, 1); const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0]; for (let k = 0; k < n; k++) if (y[k] > 0) { const t = (a + (b - a) * (k + 0.5) / n - X.m) / X.w, v = Math.log(y[k] / g[k]), T = [1, t, t * t]; for (let i = 0; i < 3; i++) { B[i] += y[k] * v * T[i]; for (let j = 0; j < 3; j++) A[i][j] += y[k] * T[i] * T[j]; } } for (let i = 0; i < 3; i++) A[i][i] *= 1.001; const s = solve(A, B); return s ? [s.x[1], s.x[2], X.m, X.w] : null; }
const accF = (k, v) => { if (!k) return 1; const t = clamp((v - k[2]) / k[3], -2, 3); return Math.exp(clamp(k[0] * t + k[1] * t * t, -8, 4)); };
export const accAt = (ds, m) => { let b = null; for (const q of ds.res) if (q[3] && (!b || Math.abs(q[0] - m) < Math.abs(b[0] - m))) b = q; return b && Math.abs(b[0] - m) < 0.15 ? b[3] : null; };
// Response function as a sum of two Gaussians (EM fit to simulated residuals): [core fraction, s1/res, s2/res]
export function twoGauss(r, s0) { let f = 0.7, a = 0.7 * s0, b = 2 * s0; const n = r.length, st = Math.max(1, Math.floor(n / 3000)); for (let it = 0; it < 40; it++) { let w1 = 0, w2 = 0, v1 = 0, v2 = 0; for (let i = 0; i < n; i += st) { const x = r[i]; if (x > 7 * s0) break; const g1 = f / a * Math.exp(-0.5 * x * x / a / a), g2 = (1 - f) / b * Math.exp(-0.5 * x * x / b / b), t = g1 / (g1 + g2 + 1e-300); w1 += t; w2 += 1 - t; v1 += t * x * x; v2 += (1 - t) * x * x; } f = Math.min(0.97, Math.max(0.03, w1 / (w1 + w2))); a = Math.max(0.1 * s0, Math.sqrt(v1 / Math.max(1e-9, w1))); b = Math.max(a, Math.sqrt(v2 / Math.max(1e-9, w2))); } return [f, a / s0, b / s0]; }
export const shapeAt = (ds, m) => { const r = ds.res; if (!r.length) return [1, 1, 1]; let b = r[0]; for (const q of r) if (Math.abs(q[0] - m) < Math.abs(b[0] - m)) b = q; return b[2] || [1, 1, 1]; };
export const resAt = (ds, m) => { const r = ds.res; if (!r.length) return 0.01; if (m <= r[0][0]) return r[0][1] * Math.max(0.5, m / r[0][0]); for (let i = 1; i < r.length; i++) if (m <= r[i][0]) { const t = (m - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return r[i - 1][1] + t * (r[i][1] - r[i - 1][1]); } const l = r[r.length - 1]; return l[1] * m / l[0]; };

/* ---------- cuts ---------- */
export const pidPass = (d, f, c) => { if (c <= 0) return 1; const k = c - 1; if (d >= 99) return 1; if (d > 0.02) return Phi(d / 2 - k / d); if (d < -0.02) { const a = -d; return Math.max(Math.min(f, 1), Phi(-a / 2 - k / a)); } return k <= 0 ? 1 : 0; };
const vtxPass = (v, c, nd) => c <= 0 ? 1 : v > 0 ? Phi(v - c) : Math.max(Phi(-c), (nd >= 3 ? 5e-4 : 3e-3) * Math.exp(-c / 7));
export function weightOf(p, i, cut, ds) {
  const c = p.c, nd = c.nd; if (cut.pt && c.pt[i] < cut.pt || cut.cn && c.cn && c.cn[i] > cut.cn) return 0; if (cut.eg && (CH[ds.id].single ? c.eg[i] > cut.eg : c.eg[i] < cut.eg)) return 0; let w = c.w[i];
  if (cut.pid || ds.id === 'ee' || ds.id === 'mumu' || ds.id === 'Jg') for (let j = 0; j < nd; j++) { w *= pidPass(c.d[i * nd + j], c.f[i * nd + j], Math.max(cut.pid || 0, ds.id === 'ee' || ds.id === 'mumu' || (ds.id === 'Jg' && j < 2) ? 1.5 : 0)); if (w === 0) return 0; }
  if (cut.vtx) w *= vtxPass(c.v[i], cut.vtx, nd); return w;
}
function smooth(a, s) { // three box passes approximate a Gaussian of width s bins, reflecting at the lower edge
  if (s < 0.15) return a; const n = a.length; if (s < 1.4) { const q = s * s / 6; let x = a; for (let k = 0; k < 3; k++) { const o = new Float64Array(n); for (let i = 0; i < n; i++) o[i] = (1 - 2 * q) * x[i] + q * (x[i ? i - 1 : 0] + x[i < n - 1 ? i + 1 : n - 1]); x = o; } return x; } const r = Math.max(1, Math.round(Math.sqrt(s * s * 12 / 3 + 1) / 2 - 0.5)); let x = a;
  for (let k = 0; k < 3; k++) { const y = new Float64Array(n); let sum = 0; const g = i => i < 0 ? x[Math.min(n - 1, -i - 1)] : i >= n ? 0 : x[i]; for (let i = -r; i <= r; i++) sum += g(i); for (let i = 0; i < n; i++) { y[i] = sum / (2 * r + 1); sum += g(i + r + 1) - g(i - r); } x = y; } return x;
}
/* Smooth background template: maximum-likelihood fit of exp(Chebyshev) x sqrt(m - threshold), so that the limited
   number of simulated events never shows up as structure in spectra with millions of entries. */
function smoothML(h, ds, neff, thr, lg) {
  const K = clamp(Math.floor(1.2 + Math.log2(Math.max(1, neff) / 60)), 1, 6), n = 70, { fb, lo, nb } = ds; let first = nb, last = 0, tot = 0; for (let i = 0; i < nb; i++) if (h[i] > 0) { if (i < first) first = i; last = i; tot += h[i]; } if (last - first < 40 || !tot) return smooth(h, Math.max(2, 0.1 * (last - first)));
  const last0 = last; last = Math.min(nb - 1, Math.round(last + 0.12 * (last - first)));
  const U = lg ? m => Math.log(m) : m => Math.sqrt(Math.max(0, m - thr)), W = lg ? m => 1 / m : m => Math.sqrt(Math.max(0, m - thr)), a = U(lo + first * fb), b = U(lo + (last + 1) * fb), y = new Float64Array(n), wt = new Float64Array(n);
  for (let i = first; i <= last; i++) { const m = lo + (i + 0.5) * fb, k = clamp(Math.floor((U(m) - a) / (b - a) * n), 0, n - 1); y[k] += h[i] / tot * neff; wt[k] += W(m); } { let s = 0; for (let k = 0; k < n; k++) s += wt[k]; for (let k = 0; k < n; k++) wt[k] *= neff / s; }
  const cheb = t => { const o = [1, t]; for (let j = 2; j <= K; j++) o.push(2 * t * o[j - 1] - o[j - 2]); return o; }, B = Array.from({ length: n }, (_, k) => cheb(-1 + 2 * (k + 0.5) / n)); let c = new Array(K + 1).fill(0);
  const L = c => { let s = 0; for (let k = 0; k < n; k++) { if (!wt[k]) continue; let e = 0; for (let j = 0; j <= K; j++) e += c[j] * B[k][j]; e = Math.min(30, e); s += wt[k] * Math.exp(e) - y[k] * e; } for (let j = 2; j <= K; j++) s += 0.05 * c[j] * c[j]; return s; }; let cur = L(c);
  for (let it = 0; it < 40; it++) { const G = new Array(K + 1).fill(0), H = Array.from({ length: K + 1 }, () => new Array(K + 1).fill(0)); for (let k = 0; k < n; k++) { if (!wt[k]) continue; let e = 0; for (let j = 0; j <= K; j++) e += c[j] * B[k][j]; const f = wt[k] * Math.exp(Math.min(30, e)); for (let j = 0; j <= K; j++) { G[j] += (y[k] - f) * B[k][j]; for (let l = 0; l <= K; l++) H[j][l] += f * B[k][j] * B[k][l]; } } for (let j = 0; j <= K; j++) { if (j > 1) { G[j] -= 0.1 * c[j]; H[j][j] += 0.1; } H[j][j] += 1e-6; } const s = solve(H, G); if (!s) break; let st = 1, ok = false; for (let q = 0; q < 12; q++) { const c2 = c.map((v, j) => v + st * s.x[j]), L2 = L(c2); if (L2 < cur) { if (cur - L2 < 1e-7) it = 99; c = c2; cur = L2; ok = true; break; } st /= 2; } if (!ok) break; }
  const o = new Float64Array(nb); let S = 0; if (!isFinite(cur) || c.some(v => !isFinite(v))) return smooth(h, 0.05 * (last - first)); for (let i = 0; i < nb; i++) { const m = lo + (i + 0.5) * fb; if (!lg && m <= thr) continue; const t = -1 + 2 * (U(m) - a) / (b - a); if (i > last) break; const tail = i > last0 ? 1 - (i - last0) / (last - last0 + 1) : 1; const T = cheb(clamp(t, -1, 1)); let e = 0; for (let j = 0; j <= K; j++) e += c[j] * T[j]; o[i] = W(m) * Math.exp(Math.min(30, e)) * tail; S += o[i]; } if (!(S > 0)) return smooth(h, 0.05 * (last - first)); for (let i = 0; i < nb; i++) o[i] *= tot / S; return o;
}
function smoothLog(h, ds, s) { const n = 1200, a0 = Math.log(ds.lo), a1 = Math.log(ds.lo + ds.nb * ds.fb), dl = (a1 - a0) / n, L = new Float64Array(n), o = new Float64Array(ds.nb); let hi = 0; for (let i = 0; i < ds.nb; i++) if (h[i]) { L[Math.min(n - 1, Math.floor((Math.log(ds.lo + (i + 0.5) * ds.fb) - a0) / dl))] += h[i]; hi = i; } void hi; const S = smooth(L, s / dl); let t0 = 0, t1 = 0; for (let i = 0; i < ds.nb; i++) { const m = ds.lo + (i + 0.5) * ds.fb, x = (Math.log(m) - a0) / dl - 0.5, k = Math.floor(x), f = x - k; o[i] = ((S[clamp(k, 0, n - 1)] || 0) * (1 - f) + (S[clamp(k + 1, 0, n - 1)] || 0) * f) * ds.fb / (m * dl); t0 += h[i]; t1 += o[i]; } if (t1 > 0) for (let i = 0; i < ds.nb; i++) o[i] *= t0 / t1; return o; }
/* Expected spectrum on the fine grid, split into processes. */
export function expected(ds, cut, wantParts, sel) { // sel: for every process the candidates of one bin in phase space, [indices, weights]
  const { fb, lo, nb } = ds, tot = new Float64Array(nb), parts = [];
  for (let ip = 0; ip < ds.procs.length; ip++) { const p = ds.procs[ip], h = new Float64Array(nb), c = p.c, S = sel && sel[ip]; if (!c.n || sel && !S) continue; let sw = 0, sw2 = 0, sm = 0, smm = 0; const sc = p.scale * (c.renorm || 1);
    for (let j = 0, J = S ? S[0].length : c.n; j < J; j++) { const i = S ? S[0][j] : j, w = S ? S[1][j] : weightOf(p, i, cut, ds); if (!w) continue; const b = Math.floor((c.m[i] - lo) / fb); if (b < 0 || b >= nb) continue; h[b] += w * sc; sw += w; sw2 += w * w; sm += w * c.m[i]; smm += w * c.m[i] * c.m[i]; }
    if (!sw) continue; const neff = sw * sw / sw2, rms = Math.sqrt(Math.max(1e-12, smm / sw - (sm / sw) ** 2)); let s;
    if (p.kern === 0) s = 0.28 * (p.res || 0.004) * clamp(Math.pow(1500 / neff, 0.2), 0.7, 2) , s = P[p.id].w > 0.002 ? Math.hypot(s, clamp(0.42 * P[p.id].w * Math.pow(neff / 5, -0.2), 0.03 * P[p.id].w, 0.3 * P[p.id].w)) : s; else s = clamp((p.kern === 1 ? 1.15 : 0.7) * rms * Math.pow(neff, -0.2), fb * 1.2, p.kern === 1 ? 0.12 * (ds.nb * fb < 3 ? ds.nb * fb : 3) : 0.05);
    // one bin of phase space may hold a handful of simulated pairs only: each of them then stands for the whole width of its process
    if (S && p.kern !== 0 && neff < 80) { if (p._rms === undefined) { let a = 0, b = 0; for (let i = 0; i < c.n; i++) { a += c.m[i]; b += c.m[i] ** 2; } p._rms = Math.sqrt(Math.max(0, b / c.n - (a / c.n) ** 2)); } s = Math.max(s, 0.8 * p._rms * Math.pow(Math.max(1, neff), -0.4)); }
    const hs = (p.kern === 1 || p.kind === 'dy') && neff > 25 ? smoothML(h, ds, S ? Math.min(neff, 900) : neff, ds.thr, ds.id === 'ee' || ds.id === 'mumu') : (ds.id === 'ee' || ds.id === 'mumu') && p.kern ? smoothLog(h, ds, p.kind === 'refl' ? 0.03 : p.kind === 'dal' ? 0.05 : clamp(0.55 * Math.pow(neff, -0.2), 0.05, 0.2)) : smooth(h, s / fb); for (let i = 0; i < nb; i++) tot[i] += hs[i]; if (wantParts) parts.push({ kind: p.kind, id: p.id, h: hs, sum: sw * sc });
  }
  return { tot, parts };
}
export function rebin(ds, fine, lo, hi, bw, u) { // user histogram; u given: Poisson sampled
  const k = Math.max(1, Math.round(bw / ds.fb)), i0 = Math.max(0, Math.round((lo - ds.lo) / ds.fb)), n = Math.max(1, Math.floor((Math.min(ds.nb, Math.round((hi - ds.lo) / ds.fb)) - i0) / k)), y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) { const b = i0 + i * k + j; if (b < ds.nb) s += u ? poisQ(fine[b], u[b]) : fine[b]; } y[i] = s; }
  return { lo: ds.lo + i0 * ds.fb, bw: k * ds.fb, n, y };
}
/* Projection of a signal window on proper time (ct) or decay angle, with sidebands and simulated efficiency. */
export function project(ds, cut, varName, m0, sW, id, run, nBins, tmax) {
  const n = nBins, sig = new Float64Array(n), side = new Float64Array(n), under = new Float64Array(n), wide = varName === 'cs' && (P[id].w > 0.03 || ds.id === 'ee' || ds.id === 'mumu'), acc = new Float64Array(n), wIn = 2.5 * sW, a1 = 4 * sW, a2 = 9 * sW; const X = P[id];
  const bin = varName === 'ct' ? v => v < 0 ? -1 : Math.floor(v / tmax * n) : v => Math.min(n - 1, Math.floor((v + 1) / 2 * n));
  let bgIn = 0, bgSide = 0; const vu = new Float64Array(n), vs = new Float64Array(n);
  for (const p of ds.procs) { const c = p.c, sc = p.scale * (c.renorm || 1), arr = varName === 'ct' ? c.ct : c.cs, isX = p.kind === 'sig' && p.id === id; if (!c.n) continue;
    for (let i = 0; i < c.n; i++) { const dm = Math.abs(c.m[i] - m0); if (dm > a2) continue; const w = weightOf(p, i, cut, ds) * sc; if (!w) continue; const b = bin(arr[i]); if (b < 0 || b >= n) continue;
      if (dm < wIn) { sig[b] += w; if (!isX) { bgIn += w; under[b] += w; vu[b] += w * w; } if (isX) { if (varName === 'cs') acc[b] += w / (1 + X.lam * c.cs[i] ** 2); else acc[b] += w; } } else if (dm > a1) { side[b] += w; vs[b] += w * w; if (!isX) bgSide += w; } } }
  const rg = RNG(hash('pj' + varName + ds.id + id + run.seed)), rt = wIn / (a2 - a1), y = [], e = [], A = [];
  let norm = 0; if (varName === 'ct') { const T = X.ct || 1; for (let i = 0; i < n; i++) { const g = Math.exp(-i * tmax / n / T) - Math.exp(-(i + 1) * tmax / n / T); A[i] = acc[i] / Math.max(1e-300, g); } } else for (let i = 0; i < n; i++) A[i] = acc[i];
  norm = Math.max(...A, 1e-300);
  const S1 = A; // efficiency from the same simulation as the data; 1.5 % per bin is added for its limited statistics
  // broad states: the mass spectrum is fitted in every angular bin instead of using sidebands
  if (wide) { const g2 = RNG(hash('pw' + id + run.seed)); for (let i = 0; i < n; i++) { const a = poisQ(sig[i], rg.u()), ef = S1[i] / norm, N = a - under[i] * (1 + 0.004 * g2.g()), er = Math.sqrt(2 * Math.max(1, a) + (0.004 * under[i]) ** 2 + (0.02 * N) ** 2); if (ef > 0.12) { y.push(N / ef); e.push(er / ef); } else { y.push(NaN); e.push(NaN); } } return { y, e, eff: S1.map(v => v / norm), n, tmax, raw: [...sig], var: varName }; }
  // decay angle of narrow states: the background is taken from a fit in every bin, known to a few per cent. Sidebands far from the peak have another angular shape
  if (varName === 'cs') { const g2 = RNG(hash('pn' + id + run.seed)); for (let i = 0; i < n; i++) { const a = poisQ(sig[i], rg.u()), ef = S1[i] / norm, N = a - under[i] * (1 + 0.03 * g2.g()), er = Math.sqrt(1.3 * Math.max(1, a) + (0.04 * under[i]) ** 2 + (0.02 * N) ** 2); if (ef > 0.12) { y.push(N / ef); e.push(er / ef); } else { y.push(NaN); e.push(NaN); } } return { y, e, eff: S1.map(v => v / norm), n, tmax, raw: [...sig], var: varName }; }
  // The sidebands show the background under the peak. Where few background pairs were simulated, both would differ by chance alone:
  // the two are then averaged, and what is left of the difference goes into the error
  for (let i = 0; i < n; i++) { const r = rt * side[i], V = rt * rt * vs[i] + (0.02 * under[i]) ** 2, k = vu[i] > 0 ? V / (V + vu[i]) : 0, bg = k * under[i] + (1 - k) * r, dv = k * Math.sqrt(vu[i] + rt * rt * vs[i]); const a = poisQ(sig[i] - under[i] + bg, rg.u()), b = poisQ(side[i], rg.u()), ef = S1[i] / norm; const N = a - rt * b, er = Math.sqrt(Math.max(1, a) + rt * rt * b + (0.015 * N) ** 2 + dv * dv); if (ef > 0.12) { y.push(N / ef); e.push(er / ef); } else { y.push(NaN); e.push(NaN); } }
  return { y, e, eff: S1.map(v => v / norm), n, tmax, raw: [...sig], var: varName };
}

/* ---------- fits ---------- */
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, ...b.map((_, j) => i === j ? 1 : 0)]); for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; if (Math.abs(M[p][i]) < 1e-300) return null; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i]; for (let c = 0; c < 2 * n; c++) M[i][c] /= d; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i]; if (f) for (let c = 0; c < 2 * n; c++) M[r][c] -= f * M[i][c]; } } const inv = M.map(r => r.slice(n)); return { x: inv.map(r => r.reduce((s, v, j) => s + v * b[j], 0)), inv }; }
export const TOL = 4.9e-5; // 0.7 % bin-to-bin shape uncertainty from the simulation, matters only for huge samples
export function lm(x, y, err, f, p0, step, lim, maxIt = 60, fix = null) { const ymx = err ? 0 : Math.max(...y), fl = (0.003 * ymx) ** 2, vv = m => 1 + TOL * m + fl / m; // err: null for Poisson counts (weights from the model), else array
  let p = p0.slice(); const n = x.length, k = p.length; const chi = q => { let s = 0; for (let i = 0; i < n; i++) { const v = f(x[i], q); if (err) { if (err[i] > 0) s += ((y[i] - v) / err[i]) ** 2; } else { const m = Math.max(v, 1e-3); s += 2 * (m - y[i] + (y[i] > 0 ? y[i] * Math.log(y[i] / m) : 0)) / vv(m); if (v < 0) s += v * v * 10; } } return s; };
  const bound = q => q.map((v, i) => lim && lim[i] ? clamp(v, lim[i][0], lim[i][1]) : v); let c = chi(p), la = 1e-2, inv = null;
  for (let it = 0; it < maxIt; it++) { const A = Array.from({ length: k }, () => new Array(k).fill(0)), B = new Array(k).fill(0); const base = x.map(v => f(v, p)), J = []; for (let j = 0; j < k; j++) { const q = p.slice(), h = step[j] * 1e-2 + Math.abs(p[j]) * 1e-6; q[j] += h; J.push(x.map((v, i) => (f(v, q) - base[i]) / h)); }
    for (let i = 0; i < n; i++) { if (err && !(err[i] > 0)) continue; const w = err ? 1 / (err[i] * err[i]) : 1 / (Math.max(base[i], 0.4) * vv(Math.max(base[i], 0.4))), d = y[i] - base[i]; for (let a = 0; a < k; a++) { const wa = w * J[a][i]; B[a] += wa * d; for (let b = 0; b <= a; b++) A[a][b] += wa * J[b][i]; } } for (let a = 0; a < k; a++) for (let b = 0; b < a; b++) A[b][a] = A[a][b]; if (fix) for (let a = 0; a < k; a++) if (fix[a]) { for (let b = 0; b < k; b++) A[a][b] = A[b][a] = 0; A[a][a] = 1; B[a] = 0; }
    const S0 = A.map(r => r.slice()); let ok = false; for (let t = 0; t < 8; t++) { const A2 = A.map((r, i) => r.map((v, j) => i === j ? v * (1 + la) + 1e-30 : v)), s = solve(A2, B); if (!s) { la *= 10; continue; } const q = bound(p.map((v, i) => v + s.x[i])), c2 = chi(q); if (c2 < c + 1e-9) { const dc = c - c2; p = q; c = c2; la = Math.max(1e-9, la / 8); ok = true; if (dc < 1e-4 * Math.max(1, c) * 0.01) it = maxIt; break; } la *= 8; } const f0 = solve(S0.map((r, i) => r.map((v, j) => i === j ? v * (1 + 1e-10) + 1e-30 : v)), B); if (f0) inv = f0.inv; if (!ok) break; }
  return { p, chi2: c, ndf: err ? err.filter(e => e > 0).length - k : n - k, err: inv ? inv.map((r, i) => fix && fix[i] ? 0 : Math.sqrt(Math.max(0, r[i]))) : p.map(() => Infinity), cov: inv };
}
/* Line shapes. gauss: free width. mc: simulated response, width parameter scales it. bw: Breit-Wigner folded with the response. */
const nCache = []; const bwNorm = (m, w, thr, ac) => { for (const c of nCache) if (c[0] === m && c[1] === w && c[2] === thr && c[3] === ac) return c[4]; let s = 0; const a = Math.max(thr, m - 6 * w), b = m + 7 * w, n = 160; for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; s += relBW(x, m, w, thr, 1) * accF(ac, x); } const v = s * (b - a) / n || 1; nCache.unshift([m, w, thr, ac, v]); if (nCache.length > 6) nCache.length = 6; return v; };
export const line = (v, m, w, k, bin) => { const h = bin / 3.46; if (k.shape === 'bw' && k.thr && w > 0.03 && k.res < 0.45 * w) { const W = Math.hypot(w, 0); let s = 0; for (let j = -2; j <= 2; j++) s += [0.0544, 0.2442, 0.4026, 0.2442, 0.0544][j + 2] * relBW(v + j * k.res, m, W, k.thr, 1); return s * accF(k.acc, v) / bwNorm(m, W, k.thr, k.acc); } if (k.shape === 'gauss') return gaus(v, m, Math.hypot(w, h)); const t = k.tg || [1, 1, 1], s = k.shape === 'mc' ? w : k.res, a = Math.hypot(t[1] * s, h), b = Math.hypot(t[2] * s, h); return k.shape === 'mc' ? t[0] * gaus(v, m, a) + (1 - t[0]) * gaus(v, m, b) : t[0] * voigt(v, m, a, w) + (1 - t[0]) * voigt(v, m, b, w); };
/* Fit peaks on a polynomial background. peaks: [{m, shape:'gauss'|'bw', res}] */
export function fitPeaks(h, lo, hi, peaks, order, bgExp) {
  const i0 = Math.max(0, Math.ceil((lo - h.lo) / h.bw - 0.01)), i1 = Math.min(h.n, Math.floor((hi - h.lo) / h.bw + 0.01)), x = [], y = []; for (let i = i0; i < i1; i++) { x.push(h.lo + (i + 0.5) * h.bw); y.push(h.y[i]); }
  const np = peaks.length, nb = order + 1; if (x.length < 3 * np + nb + 2) return { fail: 'The fit range holds too few bins. Widen it or use finer bins.' };
  const xm = (x[0] + x[x.length - 1]) / 2, xs = (x[x.length - 1] - x[0]) / 2 || 1, ymax = Math.max(...y, 1), edge = (y.slice(0, 3).reduce((a, b) => a + b, 0) + y.slice(-3).reduce((a, b) => a + b, 0)) / 6;
  const p0 = [], st = [], lim = [], fix = peaks.some(k => k.fix) ? new Array(3 * np + nb).fill(false) : null; if (fix) peaks.forEach((k, i) => { if (k.fix) fix[3 * i + 1] = fix[3 * i + 2] = true; }); const kk = Math.max(1, Math.round(0.5 / 1));
  for (const pk of peaks) { const ib = clamp(Math.round((pk.m - x[0]) / h.bw), 0, y.length - 1); let top = 0; for (let j = -kk; j <= kk; j++) top = Math.max(top, y[clamp(ib + j, 0, y.length - 1)]); const amp = Math.max(1, top - Math.min(edge, top * 0.8)), wd = pk.fix ? pk.w0 : pk.shape === 'bw' ? Math.max(pk.w0 || 0.01, h.bw) : Math.max(pk.res * 1.1, h.bw * 0.6); const area = amp * (pk.shape === 'bw' ? wd * 1.57 + pk.res * 2 : wd * 2.5) / h.bw; p0.push(area, pk.m, wd); st.push(Math.sqrt(area) + 1, pk.res * 0.2 + 1e-5, wd * 0.2); lim.push([-area, 1e13], [pk.m - 0.25 * (hi - lo), pk.m + 0.25 * (hi - lo)], pk.shape === 'bw' || pk.fix ? [1e-6, hi - lo] : [h.bw * 0.25, (hi - lo) * 0.6]); }
  { const L = v => Math.log(Math.max(0.3, v)), eL = y.slice(0, 3).reduce((a, b) => a + b, 0) / 3, eR = y.slice(-3).reduce((a, b) => a + b, 0) / 3; for (let j = 0; j < nb; j++) { p0.push(bgExp ? (j === 0 ? (L(eL) + L(eR)) / 2 : j === 1 ? (L(eR) - L(eL)) / 2 : 0) : j === 0 ? (eL + eR) / 2 : j === 1 ? (eR - eL) / 2 : 0); st.push(bgExp ? 0.1 : Math.sqrt(edge) + 0.5); lim.push(bgExp ? [-40, 40] : null); } }
  const bg = (v, p) => { const t = (v - xm) / xs; let a = 1, b = t, s = p[3 * np]; for (let j = 1; j < nb; j++) { s += p[3 * np + j] * b; const c = 2 * t * b - a; a = b; b = c; } return bgExp ? Math.exp(Math.min(60, s)) : s; };
  const pkf = (v, p, i) => { const q = 3 * i; return p[q] * h.bw * line(v, p[q + 1], p[q + 2], peaks[i], h.bw); };
  const f = (v, p) => { let s = bg(v, p); for (let i = 0; i < np; i++) s += pkf(v, p, i); return s; };
  let r = lm(x, y, null, f, p0, st, lim, 80, fix); { const r2 = lm(x, y, null, f, r.p, st, lim, 60, fix); if (r2.chi2 <= r.chi2 + 1e-6) r = r2; }
  const out = { chi2: r.chi2, ndf: r.ndf, p: r.p, lo: x[0] - h.bw / 2, hi: x[x.length - 1] + h.bw / 2, order, peaks: [], np, xm, xs, bw: h.bw, bgExp: !!bgExp };
  for (let i = 0; i < np; i++) { const q = 3 * i, N = r.p[q], eN = r.err[q], m = r.p[q + 1], wd = Math.abs(r.p[q + 2]), sW = peaks[i].shape === 'bw' ? Math.hypot(peaks[i].res, wd / 2.355) : wd; let B = 0; for (let v = m - 2 * sW; v < m + 2 * sW; v += h.bw) B += Math.max(0, bg(clamp(v, x[0], x[x.length - 1]), r.p)); const S = Math.max(0, N) * 0.954; const sf = Math.sqrt(Math.max(1, r.chi2 / Math.max(1, r.ndf)));
    { const k = peaks[i]; if (k.shape !== 'bw' && 0) void k; } out.peaks.push({ N, eN: eN * sf, m, em: r.err[q + 1] * sf, w: wd, ew: r.err[q + 2] * sf, shape: peaks[i].shape, res: peaks[i].res, tg: peaks[i].tg, thr: peaks[i].thr, acc: peaks[i].acc, S, B, sig: S > 0 && isFinite(eN) && eN > 0 ? Math.min(S / Math.sqrt(S + B + 1e-9), S > 0 && B > 0 ? Math.sqrt(2 * ((S + B) * Math.log(1 + S / B) - S)) : 1e9, 1e6) : 0 }); }
  return out;
}
/* Model uncertainty: repeat the fit with neighbouring background orders and a shorter range, take the spread. */
export function vary(h, lo, hi, peaks, order, bgExp, r) {
  const P0 = r.peaks, V = P0.map(() => [[], [], []]), start = peaks.map((k, i) => ({ ...k, m: P0[i].m, w0: k.shape === 'bw' ? P0[i].w : k.w0 })), a = Math.min(...P0.map(p => p.m)), b = Math.max(...P0.map(p => p.m)), c0 = r.chi2 / Math.max(1, r.ndf);
  for (const [f, o, e] of [[1, order + 1, bgExp], [1, Math.max(0, order - 1), bgExp], [0.8, order, bgExp], [1, order, !bgExp], [0.9, order + 1, bgExp]]) { const q = fitPeaks(h, a - f * (a - lo), b + f * (hi - b), start, o, e); if (q.fail) continue; const c = q.chi2 / Math.max(1, q.ndf); if (c > 2 * c0 + 1.5) continue; q.peaks.forEach((p, i) => { if (isFinite(p.em) && p.N > 0 && p.em < 0.3 * p.m) { V[i][0].push(p.m - P0[i].m); V[i][1].push(p.w - P0[i].w); V[i][2].push(p.N / P0[i].N - 1); } }); }
  const rms = a => { a = a.map(Math.abs).sort((x, y) => x - y); if (a.length > 2) a.pop(); return a.length ? Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length) : 0; }; P0.forEach((p, i) => { p.vm = Math.min(rms(V[i][0]), 0.05 * p.m); p.vw = Math.min(rms(V[i][1]), 0.6 * p.w); p.vN = Math.min(rms(V[i][2]), 0.5); }); return r;
}
export const evalFit = (r, v, what) => { const { np, xm, xs } = r, p = r.p, nb = r.order + 1; const t = (v - xm) / xs; let a = 1, b = t, s = p[3 * np]; for (let j = 1; j < nb; j++) { s += p[3 * np + j] * b; const c = 2 * t * b - a; a = b; b = c; } if (r.bgExp) s = Math.exp(Math.min(60, s)); if (what === 'bg') return s; for (let i = 0; i < np; i++) { const q = 3 * i, k = r.peaks[i]; s += p[q] * r.bw * line(v, p[q + 1], p[q + 2], k, r.bw); } return s; };
export function fitLife(pr) { const x = [], y = [], e = []; const d = pr.tmax / pr.n; for (let i = 0; i < pr.n; i++) if (isFinite(pr.y[i])) { x.push((i + 0.5) * d); y.push(pr.y[i]); e.push(pr.e[i]); } if (x.length < 4) return { fail: 'Too few usable time bins. Loosen the vertex cut.' }; const y0 = Math.max(...y, 1); const r = lm(x, y, e, (t, p) => p[0] * Math.exp(-t / p[1]), [y0, pr.tmax / 4], [y0 * 0.1, pr.tmax * 0.02], [[0, 1e15], [pr.tmax * 0.01, pr.tmax * 10]]); const sf = Math.sqrt(Math.max(1, r.chi2 / Math.max(1, r.ndf))); return { ct: r.p[1], ect: r.err[1] * sf, A: r.p[0], chi2: r.chi2, ndf: r.ndf }; }
/* Decay angle: fit 1 + a cos² θ. Isotropic decays are compatible with J = 0 (or 1/2); an anisotropy needs J ≥ 1 (or 3/2). */
export function fitAngle(pr) { const x = [], y = [], e = []; for (let i = 0; i < pr.n; i++) if (isFinite(pr.y[i])) { x.push(-1 + (i + 0.5) * 2 / pr.n); y.push(pr.y[i]); e.push(pr.e[i]); } if (x.length < 5) return { fail: 'The detector covers too little of the decay angle.' }; const y0 = y.reduce((a, b) => a + b, 0) / y.length; const r = lm(x, y, e, (c, p) => p[0] * (1 + p[1] * c * c), [y0, 0], [y0 * 0.05, 0.1], [[0, 1e15], [-1.2, 20]]), sf = Math.sqrt(Math.max(1, r.chi2 / Math.max(1, r.ndf))); return { a: r.p[1], ea: r.err[1] * sf, A: r.p[0], chi2: r.chi2, ndf: r.ndf }; }
/* Acceptance times efficiency of a signal, from simulation */
export function effOf(ds, id, cut) { const p = ds.procs.find(q => q.kind === 'sig' && q.id === id); if (!p || !p.c.n) return 0; let s = 0; for (let i = 0; i < p.c.n; i++) s += weightOf(p, i, cut, ds) / p.c.r[i]; return s * p.scale * (p.c.renorm || 1) / p.nExp; }
