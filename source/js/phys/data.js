// Particle, beam, target and channel tables. Units: GeV, m, ns, mb.
// Masses, widths, lifetimes and branching fractions follow the PDG review.
export const C = 0.299792458; // m/ns
export const M = { e: 0.000510999, mu: 0.1056584, pi: 0.1395704, K: 0.493677, p: 0.9382721, d: 1.8756129, n: 0.9395654, pi0: 0.1349768, t: 2.8089211, h3: 2.8083916, h4: 3.7273794 };
// charged species index used by reconstruction
export const SP = ['e', 'mu', 'pi', 'K', 'p', 'd', 't', 'h3', 'h4'];
export const SPZ = [1, 1, 1, 1, 1, 1, 1, 2, 2], NS = SP.length; // charge numbers
export const SPM = SP.map(s => M[s]);
export const SPLABEL = { e: 'e', mu: 'μ', pi: 'π', K: 'K', p: 'p', d: 'd', t: 't', h3: '³He', h4: '⁴He', g: 'γ' };

/* Resonances and decaying particles the player can measure.
   m mass, w width (GeV) or ct (m), J spin (string), lam: decay alignment W ~ 1 + lam cos^2
   xs: { beam: [sigma_inf mb, exponent, sqrt(s) threshold or null] } sigma = sInf (1 - sth/rs)^a
   base: score base. tier: difficulty used by rivals and advice. */
export const P = {
  pi0: { name: 'π⁰', full: 'neutral pion', q: 'uū−dd̄', m: 0.1349768, w: 7.8e-9, J: '0', P: '−', lam: 0, base: 20, tier: 1,
    modes: { gg: 0.98823 }, predict: '≈ 140 MeV' },
  eta: { name: 'η', full: 'eta meson', q: 'uū+dd̄−2ss̄', m: 0.547862, w: 1.31e-6, J: '0', P: '−', lam: 0, base: 30, tier: 1,
    modes: { gg: 0.3936, pipipi0: 0.2302, pipig: 0.0428 }, predict: '≈ 550 MeV' },
  rho: { name: 'ρ(770)', full: 'rho meson', q: 'uū−dd̄', m: 0.77526, w: 0.1474, J: '1', P: '−', lam: -0.9, base: 30, tier: 1,
    modes: { pipi: 0.999, ee: 4.72e-5, mumu: 4.55e-5 }, predict: '≈ 770 MeV, broad' },
  omega: { name: 'ω(782)', full: 'omega meson', q: 'uū+dd̄', m: 0.78266, w: 0.00868, J: '1', P: '−', lam: -0.7, base: 40, tier: 2,
    modes: { pipipi0: 0.892, pi0g: 0.0835, ee: 7.39e-5, mumu: 7.4e-5, pipi: 0.0153 }, predict: '≈ 780 MeV, narrow' },
  etap: { name: 'η′(958)', full: 'eta-prime meson', q: 'uū+dd̄+ss̄', m: 0.95778, w: 1.88e-4, J: '0', P: '−', lam: 0, base: 60, tier: 2,
    modes: { pipieta: 0.1673, pipig: 0.295, gg: 0.02307 }, predict: '≈ 960 MeV' },
  f2: { name: 'f₂(1270)', full: 'tensor meson', q: 'uū+dd̄', m: 1.2755, w: 0.1866, J: '2', P: '+', lam: 0.7, base: 45, tier: 2,
    modes: { pipi: 0.562, KK: 0.023 }, predict: '≈ 1.28 GeV, broad' },
  f2p: { name: 'f₂′(1525)', full: 'strange tensor meson', q: 'ss̄', m: 1.5174, w: 0.086, J: '2', P: '+', lam: 0.7, base: 70, tier: 2,
    modes: { KK: 0.438, pipi: 0.0055 }, predict: '≈ 1.52 GeV' },
  phi: { name: 'φ(1020)', full: 'phi meson', q: 'ss̄', m: 1.019461, w: 0.004249, J: '1', P: '−', lam: -0.8, base: 50, tier: 2,
    modes: { KK: 0.491, ee: 2.979e-4, mumu: 2.85e-4, pipipi0: 0.154 }, predict: '≈ 1.02 GeV' },
  K0s: { name: 'K⁰ₛ', full: 'neutral kaon (short-lived)', q: 'ds̄', m: 0.497611, ct: 0.026844, J: '0', P: '−', lam: 0, base: 40, tier: 1,
    modes: { pipi: 0.692 }, predict: '≈ 500 MeV, decays in flight' },
  Kst: { name: 'K̄*(892)⁰', full: 'excited kaon', q: 'sd̄', m: 0.89555, w: 0.0473, J: '1', P: '−', lam: -0.7, base: 35, tier: 2,
    modes: { Kpi: 0.6667 }, predict: '≈ 890 MeV' },
  Lam: { name: 'Λ', full: 'lambda hyperon', q: 'uds', m: 1.115683, ct: 0.0789, J: '1/2', P: '+', lam: 0, base: 45, tier: 1, baryon: 1,
    modes: { ppi: 0.641 }, predict: '≈ 1.12 GeV, decays in flight' },
  Dpp: { name: 'Δ(1232)⁺⁺', full: 'delta baryon', q: 'uuu', m: 1.232, w: 0.117, J: '3/2', P: '+', lam: 0.9, base: 30, tier: 1, baryon: 1,
    modes: { ppip: 0.994 }, predict: '≈ 1.23 GeV, broad' },
  Sig0: { name: 'Σ⁰', full: 'sigma hyperon', q: 'uds', m: 1.192642, w: 8.9e-6, J: '1/2', P: '+', lam: 0, base: 55, tier: 2, baryon: 1,
    modes: { Lg: 0.641 }, predict: '≈ 1.19 GeV' },
  S1385: { name: 'Σ(1385)⁺', full: 'excited sigma hyperon', q: 'uus', m: 1.38283, w: 0.0362, J: '3/2', P: '+', lam: 0.8, base: 50, tier: 2, baryon: 1,
    modes: { Lpip: 0.558 }, predict: '≈ 1.38 GeV' },
  L1520: { name: 'Λ(1520)', full: 'excited lambda hyperon', q: 'uds', m: 1.519, w: 0.016, J: '3/2', P: '−', lam: 1.1, base: 60, tier: 2, baryon: 1,
    modes: { pK: 0.225 }, predict: '≈ 1.52 GeV' },
  Xi: { name: 'Ξ⁻', full: 'cascade hyperon', q: 'dss', m: 1.32171, ct: 0.0491, J: '1/2', P: '+', lam: 0, base: 90, tier: 3, baryon: 1,
    modes: { Lpim: 0.640 }, predict: '≈ 1.32 GeV, cascade decay' },
  Om: { name: 'Ω⁻', full: 'omega hyperon', q: 'sss', m: 1.67245, ct: 0.02461, J: '3/2', P: '+', lam: 0.8, base: 180, tier: 3, baryon: 1,
    modes: { LK: 0.4346 }, predict: '≈ 1.67 GeV, the missing decuplet corner' },
  D0: { name: 'D⁰', full: 'charmed meson', q: 'cū', m: 1.86484, ct: 1.230e-4, J: '0', P: '−', lam: 0, base: 160, tier: 4,
    modes: { Kpi: 0.03947 }, predict: '≈ 1.87 GeV, flies 0.1 mm' },
  Dp: { name: 'D⁺', full: 'charged charmed meson', q: 'cd̄', m: 1.86966, ct: 3.098e-4, J: '0', P: '−', lam: 0, base: 170, tier: 4,
    modes: { Kpipi: 0.0938 }, predict: '≈ 1.87 GeV, flies 0.3 mm' },
  Lc: { name: 'Λc⁺', full: 'charmed lambda baryon', q: 'udc', m: 2.28646, ct: 6.07e-5, J: '1/2', P: '+', lam: 0, base: 220, tier: 4, baryon: 1,
    modes: { pKpi: 0.0624 }, predict: '≈ 2.3 GeV, flies 60 µm' },
  Jpsi: { name: 'J/ψ', full: 'charmonium ground state', q: 'cc̄', m: 3.0969, w: 9.26e-5, J: '1', P: '−', lam: 0.45, base: 140, tier: 3,
    modes: { mumu: 0.05961, ee: 0.05971 }, predict: '≈ 3.1 GeV, very narrow' },
  psi2: { name: 'ψ(2S)', full: 'radially excited charmonium', q: 'cc̄', m: 3.6861, w: 2.94e-4, J: '1', P: '−', lam: 0.4, base: 160, tier: 4,
    modes: { mumu: 0.0080, ee: 0.00793 }, predict: '≈ 3.7 GeV' },
  chi1: { name: 'χc1', full: 'P-wave charmonium, J = 1', q: 'cc̄', m: 3.51067, w: 8.4e-4, J: '1', P: '+', lam: 0.4, base: 200, tier: 4,
    modes: { Jg: 0.02045 }, predict: '≈ 3.51 GeV' },
  chi2: { name: 'χc2', full: 'P-wave charmonium, J = 2', q: 'cc̄', m: 3.55617, w: 1.97e-3, J: '2', P: '+', lam: 0.6, base: 200, tier: 4,
    modes: { Jg: 0.01162 }, predict: '≈ 3.56 GeV' },
  Y1: { name: 'Υ(1S)', full: 'bottomonium ground state', q: 'bb̄', m: 9.4604, w: 5.4e-5, J: '1', P: '−', lam: 0.35, base: 260, tier: 5,
    modes: { mumu: 0.0248, ee: 0.0239 }, predict: '≈ 9.5 GeV' },
  Y2: { name: 'Υ(2S)', full: 'radially excited bottomonium', q: 'bb̄', m: 10.0234, w: 3.2e-5, J: '1', P: '−', lam: 0.35, base: 280, tier: 5,
    modes: { mumu: 0.0193, ee: 0.0191 }, predict: '≈ 10.0 GeV' },
  Y3: { name: 'Υ(3S)', full: 'second radial excitation', q: 'bb̄', m: 10.3551, w: 2.0e-5, J: '1', P: '−', lam: 0.35, base: 300, tier: 5,
    modes: { mumu: 0.0218, ee: 0.0218 }, predict: '≈ 10.4 GeV' },
  // particles seen directly in the time-of-flight mass spectrum
  tpi: { name: 'π±', full: 'charged pion', q: 'ud̄', m: 0.1395704, ct: 7.8045, J: '0', P: '−', lam: 0, base: 12, tier: 1, tof: 2, y: 'pip', yn: 'pim', modes: { tof: 1, tofp: 1 }, predict: '≈ 140 MeV' },
  tK: { name: 'K±', full: 'charged kaon', q: 'us̄', m: 0.493677, ct: 3.711, J: '0', P: '−', lam: 0, base: 25, tier: 1, tof: 3, y: 'Kp', yn: 'Km', modes: { tof: 1, tofp: 1 }, predict: '≈ 490 MeV' },
  tp: { name: 'p̄', full: 'antiproton', q: 'ūūd̄', m: 0.9382721, w: 0, J: '1/2', P: '−', lam: 0, base: 60, tier: 2, tof: 4, anti: true, yn: 'pbar', modes: { tof: 1 }, predict: '≈ 940 MeV, negative charge' },
  tpr: { name: 'p', full: 'proton', q: 'uud', m: 0.9382721, w: 0, J: '1/2', P: '+', lam: 0, base: 12, tier: 0, ion: true, tof: 4, y: 'p', modes: { tofp: 1 }, predict: '≈ 940 MeV' },
  td: { name: 'd', full: 'deuteron', q: 'pn', m: 1.8756129, w: 0, J: '1', P: '+', lam: 0, base: 30, tier: 0, ion: true, tof: 5, y: 'd', modes: { tofp: 1 }, predict: '≈ 1.88 GeV, proton and neutron bound' },
  tt: { name: 't', full: 'triton', q: 'pnn', m: 2.8089211, w: 0, J: '1/2', P: '+', lam: 0, base: 45, tier: 0, ion: true, tof: 6, y: 't', modes: { tofp: 1 }, predict: '≈ 2.81 GeV' },
  th: { name: '³He', full: 'helium-3 nucleus', q: 'ppn', m: 2.8083916, w: 0, J: '1/2', P: '+', lam: 0, base: 45, tier: 0, ion: true, tof: 7, z: 2, y: 'h3', modes: { tofp: 1 }, predict: '≈ 2.81 GeV, charge 2: appears at (m/2)²' },
  // hypernuclei: a Λ bound in a nucleus
  H3L: { name: '³ΛH', full: 'hypertriton', q: 'pnΛ', m: 2.99114, ct: 0.0711, J: '1/2', P: '+', lam: 0, base: 110, tier: 0, ion: true, baryon: 1, modes: { h3pi: 0.25 }, predict: '≈ 2.99 GeV, lives about as long as the free Λ' },
  H4L: { name: '⁴ΛH', full: 'hyperhydrogen-4', q: 'pnnΛ', m: 3.9225, ct: 0.0645, J: '0', P: '+', lam: 0, base: 120, tier: 0, ion: true, baryon: 1, modes: { h4pi: 0.5 }, predict: '≈ 3.92 GeV, bound by 2 MeV' },
  /* Not settled in nature. Values vary a little from campaign to campaign, inside what measurements and theory allow, see setSecret. */
  G0: { name: 'f₀(1710)', full: 'scalar glueball candidate', q: 'mostly gluons, if the interpretation is right', m: 1.723, w: 0.149, J: '0', P: '+', lam: 0, base: 260, tier: 6, secret: true,
    modes: { pipi: 0.055, KK: 0.18 }, predict: '1.65–1.8 GeV from lattice QCD, about 150 MeV wide' },
  Ax: { name: 'A′', full: 'dark photon (hypothetical)', q: 'beyond the Standard Model', m: 0.18, w: 1e-9, J: '1', P: '−', lam: 0.6, base: 600, tier: 6, secret: true,
    modes: { ee: 1 }, predict: 'mass unknown. Between 150 and 210 MeV earlier searches leave the most room' },
};
/* Properties of the hot zone, one entry per colliding system and energy range. */
export const HOTPAR = { kin: ['tkin', 'beta', 'npi'], flow: ['v1', 'v2'], rad: ['trad'], fluc: ['kurt'] };
export const SECRET = { mu: 0.55, T: 0.126, eps2: 4e-7, ax: true, s300: 140 }; // critical endpoint and dark photon coupling, see setSecret
{ const R = [['1–2 A GeV', 50, 'dense'], ['2–15 A GeV', 80, 'very dense'], ['15–158 A GeV', 110, 'hot']]; for (const n of ['Ag', 'Au', 'Pb']) R.forEach(([e, b, w], i) => { P['hot' + n + i] = { name: `${n}+${n} ${e}`, full: `${w} matter`, q: 'nuclear matter at several times normal density', m: 0, w: 0, J: '', lam: 0, base: b, tier: 0, ion: true, hot: true, sys: n, reg: i, modes: { kin: 1, flow: 1, fluc: 1, rad: 1 }, predict: ['50–80 MeV', '80–120 MeV', '100–210 MeV'][i] }; }); }
/* Reactions inside stars, measured backwards by breaking up fast nuclei, see astro.js. rk: the quantity a paper quotes */
for (const [id, beam, name, full, b, rk, predict] of [['capB8', 'B8', '⁷Be(p,γ)⁸B', 'proton capture on beryllium-7', 60, 's17', 'S₁₇(0) between 18 and 23 eV b'], ['capC15', 'C15', '¹⁴C(n,γ)¹⁵C', 'neutron capture on carbon-14', 75, 'macs', '4 to 12 µb at 30 keV'], ['capO16', 'O16', '¹²C(α,γ)¹⁶O', 'helium capture on carbon-12', 220, 's300', 'S(300 keV) between 80 and 220 keV b']]) P[id] = { name, full, q: 'a reaction, not a particle', m: 0, w: 0, J: '', lam: 0, base: b, tier: 0, ion: true, hot: true, star: true, sys: beam, reg: -1, rk, modes: { brk: 1 }, predict };
for (const k in P) P[k].id = k;
// lepton-pair continuum (Drell-Yan, Bethe-Heitler), background only
Object.defineProperty(P, 'DY', { enumerable: false, value: { id: 'DY', name: 'continuum', m: 2, w: 0, J: '1', lam: 0.9, base: 0, hidden: true, modes: { ee: 1, mumu: 1 } } });
Object.defineProperty(P, 'RAD', { enumerable: false, value: { id: 'RAD', name: 'thermal radiation', m: 0.4, w: 0, J: '1', lam: 0, base: 0, hidden: true, modes: { ee: 1 } } });

/* Inclusive cross sections, sigma = s0 (1 - th/rs)^a, mb per nucleon.
   p: inelastic pN data from PS, SPS, ISR; pi, K: scaled from bubble-chamber data; g: photoproduction. */
export const XS = {
  p: { eta: [11.3, 1.6, 2.424], rho: [15.7, 2.3, 2.652], omega: [15.9, 2.3, 2.66], etap: [2.3, 2.5, 2.834], phi: [0.86, 3.05, 2.896], K0s: [7.4, 3, 2.625], Kst: [5.2, 2.7, 3.27],
    Lam: [5.1, 2.8, 2.548], Dpp: [7, 0.5, 2.17], Sig0: [1.7, 2.8, 2.625], S1385: [0.85, 2.8, 2.82], L1520: [0.7, 2.9, 2.95], Xi: [0.16, 4, 3.25], Om: [0.0035, 5, 4.09],
    D0: [0.066, 5, 5.6], Dp: [0.030, 5, 5.6], Lc: [0.018, 4.5, 5.2], Jpsi: [6.38e-4, 12, 3.0969], psi2: [0.95e-4, 12, 3.686], chi1: [3.3e-4, 12, 3.511], chi2: [4.0e-4, 12, 3.556],
    Y1: [2.9e-6, 12, 9.46], Y2: [0.93e-6, 12, 10.02], Y3: [0.47e-6, 12, 10.36] },
  pi: { eta: [7.5, 1.5, 1.487], rho: [12, 1.5, 1.714], omega: [11, 1.7, 1.721], etap: [1.9, 2.1, 1.897], phi: [0.6, 2.8, 1.96], K0s: [4.8, 2.3, 1.613], Kst: [3.9, 2.2, 2.33],
    Lam: [2.6, 1.4, 1.613], Dpp: [1.4, 1.1, 1.45], Sig0: [0.9, 1.6, 1.69], S1385: [0.45, 1.9, 2.02], L1520: [0.4, 2, 2.02], Xi: [0.09, 3.4, 2.31], Om: [0.0018, 4.5, 3.16],
    D0: [0.055, 4.4, 4.7], Dp: [0.026, 4.4, 4.7], Lc: [0.012, 4, 4.2], Jpsi: [1.0e-3, 9.5, 3.0969], psi2: [1.6e-4, 9.5, 3.686], chi1: [4.2e-4, 9.5, 3.511], chi2: [4.6e-4, 9.5, 3.556],
    Y1: [9e-6, 11, 9.46], Y2: [2.9e-6, 11, 10.02], Y3: [1.4e-6, 11, 10.36] },
  K: { eta: [6.5, 1.5, 1.66], rho: [9, 1.5, 1.9], omega: [8, 1.7, 1.9], etap: [2.4, 1.9, 2.07], phi: [2.0, 1.6, 2.14], K0s: [8, 0.7, 1.5], Kst: [6.5, 1.0, 1.83],
    Lam: [6.0, 0.7, 1.26], Dpp: [1.2, 1.1, 1.8], Sig0: [2.0, 0.8, 1.33], S1385: [1.6, 0.8, 1.53], L1520: [1.0, 0.8, 1.66], Xi: [0.35, 1.1, 1.82], Om: [0.016, 1.8, 2.67],
    D0: [0.05, 4.4, 4.7], Dp: [0.024, 4.4, 4.7], Lc: [0.012, 4, 4.2], Jpsi: [0.9e-3, 9.5, 3.0969], psi2: [1.4e-4, 9.5, 3.686], chi1: [3.8e-4, 9.5, 3.511], chi2: [4.2e-4, 9.5, 3.556] },
  g: { eta: [0.022, 0.7, 1.486], rho: [0.034, 0.5, 1.55], omega: [0.012, 0.6, 1.721], etap: [0.0022, 0.8, 1.896], phi: [7e-4, 0.7, 1.958], K0s: [0.006, 1.5, 1.687], Kst: [0.0034, 1.4, 2.33],
    Lam: [0.0055, 0.9, 1.61], Dpp: [0.055, 0.5, 1.371], Sig0: [0.0035, 0.9, 1.687], S1385: [0.0016, 1.0, 1.877], L1520: [0.0014, 0.9, 2.013], Xi: [4e-5, 2.0, 2.31], Om: [6e-7, 3, 3.16],
    D0: [0.0009, 2.6, 4.67], Dp: [0.0004, 2.6, 4.68], Lc: [0.0005, 3, 4.15], Jpsi: [2.4e-5, 2.4, 4.035], psi2: [3.6e-6, 2.4, 4.62] },
};
const HEAVY = ['Jpsi', 'psi2', 'chi1', 'chi2', 'Y1', 'Y2', 'Y3'];
export const xsec = (beam, id, rs) => {
  if (id === 'Ax') return SECRET.eps2 * (2 * 0.3936 * (1 - (P.Ax.m / P.eta.m) ** 2) ** 3 * xsec(beam, 'eta', rs));
  const x = XS[beam]?.[id]; if (!x) return 0; if (HEAVY.includes(id) && rs < P[id].m + (beam === 'p' ? 2 : 1) * M.p) return 0; // the nucleons have to survive
  const f = 1 - x[2] / rs; return f <= 0 ? 0 : x[0] * Math.pow(f, x[1]);
};
// Total inelastic cross section per nucleon
export const sigInel = (beam, rs) => {
  if (beam === 'g') { const d = (rs - 1.21) / 0.075; return 0.115 + 0.09 * Math.exp(-(rs - 1.2) / 0.5) * (rs > 1.1 ? 1 : 0) + 0.36 * Math.exp(-0.5 * d * d); }
  const b = { p: [30, 2.02], pi: [20.5, 1.25], K: [17.5, 1.45] }[beam]; if (!b) return 0;
  return b[0] * Math.min(1, 0.25 + 0.75 * Math.max(0, 1 - Math.exp(-(rs - b[1]) / 0.45))) * (1 + 0.012 * Math.log(Math.max(1, rs / 5)));
};

export const BEAMS = {
  g: { id: 'g', name: 'Tagged photons', sym: 'γ', m: 0, q: 0, eMin: 0.5, eMax: [2.5, 6, 12, 12, 12], iMin: 6, iMax: [7.7, 8, 8.3, 8.6, 8.6], unit: 'γ/s', level: 0,
    note: 'Bremsstrahlung photons tagged between 25 % and 93 % of the electron energy. Clean, low multiplicity, small cross sections.' },
  p: { id: 'p', name: 'Protons', sym: 'p', m: M.p, q: 1, eMin: 1.5, eMax: [4, 30, 30, 120, 450], iMin: 4, iMax: [8, 9.5, 10, 11, 12], unit: 'p/s', level: 0,
    note: 'Primary beam. High intensity and everything at once: rich in signals, rich in background.' },
  pi: { id: 'pi', name: 'Negative pions (π⁻)', sym: 'π⁻', m: M.pi, q: -1, eMin: 0.8, eMax: [0, 20, 25, 100, 190], iMin: 4, iMax: [0, 7, 7.7, 8, 8.5], unit: 'π/s', level: 1,
    note: 'Secondary beam, negatively charged. A π⁻ meets a proton and leaves strangeness, charm or just neutral mesons behind. Opens strangeness close to threshold and hidden charm at high momentum.' },
  K: { id: 'K', name: 'Negative kaons (K⁻)', sym: 'K⁻', m: M.K, q: -1, eMin: 0.8, eMax: [0, 0, 12, 40, 70], iMin: 3, iMax: [0, 0, 6, 6.5, 6.7], unit: 'K/s', level: 2,
    note: 'RF-separated K⁻. They bring their own strange quark, which is what makes Ξ and Ω affordable.' },
  Ag: { id: 'Ag', name: 'Silver ions', sym: 'Ag', ion: true, A: 108, Z: 47, m: M.p, q: 47, eMin: 0.6, eMax: [1.65, 11, 11, 40, 158], iMin: 4, iMax: [7, 8, 8.3, 8.3, 8], unit: 'ions/s', level: 0,
    note: 'Medium-heavy nuclei. Fewer tracks per event than gold and a little more energy per nucleon: the easier start into heavy ions.' },
  Au: { id: 'Au', name: 'Gold ions', sym: 'Au', ion: true, A: 197, Z: 79, m: M.p, q: 79, eMin: 0.6, eMax: [1.25, 11, 11, 40, 158], iMin: 4, iMax: [6.7, 7.7, 8, 8, 8], unit: 'ions/s', level: 0,
    note: 'Up to 400 nucleons collide at once. Hundreds of tracks per event, matter at three times nuclear density.' },
  Pb: { id: 'Pb', name: 'Lead ions', sym: 'Pb', ion: true, A: 208, Z: 82, m: M.p, q: 82, eMin: 0.6, eMax: [1.1, 11, 11, 40, 158], iMin: 4, iMax: [6.7, 7.7, 8, 8, 8], unit: 'ions/s', level: 0,
    note: 'The heaviest beam. At full energy a central collision makes more than a thousand particles.' },
  B8: { id: 'B8', name: 'Boron-8 (radioactive)', sym: '⁸B', rib: true, A: 8, Z: 5, m: M.p, q: 5, eMin: 0.15, eMax: [0.35, 0.6, 1, 1, 1], iMin: 3, iMax: [4.3, 4.7, 5, 5.3, 5.6], unit: 'ions/s', level: 0,
    note: 'Lives 0.77 s. Made from carbon in flight, sorted by a fragment separator and sent to you at half the speed of light. On lead it breaks up into ⁷Be and a proton.' },
  C15: { id: 'C15', name: 'Carbon-15 (radioactive)', sym: '¹⁵C', rib: true, A: 15, Z: 6, m: M.p, q: 6, eMin: 0.15, eMax: [0.6, 0.6, 1, 1, 1], iMin: 3, iMax: [4.3, 4.7, 5, 5.3, 5.6], unit: 'ions/s', level: 0,
    note: 'Lives 2.4 s. One neutron orbits far outside a ¹⁴C core. On lead it breaks up into ¹⁴C and a neutron, which only a neutron wall sees.' },
  O16: { id: 'O16', name: 'Oxygen-16', sym: '¹⁶O', rib: true, A: 16, Z: 8, m: M.p, q: 8, eMin: 0.3, eMax: [0, 0.6, 1, 1, 1], iMin: 4, iMax: [0, 6, 6.5, 7, 7.3], unit: 'ions/s', level: 1,
    note: 'Stable, so there is plenty of it. It rarely breaks up into carbon and helium, and both fly on exactly like the beam: a hole in the detectors loses them, no hole drowns them.' },
};
export const beamName = b => BEAMS[b].name[0].toLowerCase() + BEAMS[b].name.slice(1); // for use inside a sentence
// rho g/cm3, lam interaction length cm (inelastic), X0 cm, A
export const TARGETS = {
  LH2: { name: 'Liquid hydrogen', A: 1, rho: 0.0708, X0: 890, lam: 718, tMin: 1, tMax: 30, costDay: 0.9, cost: 60, note: 'No nuclear smearing, few secondaries. Needs a cryostat.' },
  Be: { name: 'Beryllium', A: 9, rho: 1.848, X0: 35.3, lam: 42.1, tMin: 0.05, tMax: 6, costDay: 0, cost: 4, note: 'Light and radiation-thin. The usual compromise.' },
  C: { name: 'Carbon', A: 12, rho: 2.0, X0: 21.4, lam: 42.9, tMin: 0.05, tMax: 6, costDay: 0, cost: 2, note: 'Cheap, robust, moderate.' },
  Cu: { name: 'Copper', A: 63.5, rho: 8.96, X0: 1.436, lam: 15.3, tMin: 0.01, tMax: 5, costDay: 0, cost: 3, note: 'Dense. Converts photons quickly.' },
  W: { name: 'Tungsten', A: 183.8, rho: 19.3, X0: 0.35, lam: 9.95, tMin: 0.005, tMax: 8, costDay: 0, cost: 8, note: 'Highest hard-process rate per centimetre, hopeless for photons.' },
  Ag: { name: 'Silver', A: 107.9, rho: 10.49, X0: 0.854, lam: 15.7, tMin: 0.002, tMax: 3, costDay: 0, cost: 4, foil: true, note: 'Foils for ion beams. Matching beam and target makes a symmetric system, which the hot-matter goals need.' },
  Au: { name: 'Gold', A: 197, rho: 19.32, X0: 0.334, lam: 10.2, tMin: 0.002, tMax: 2, costDay: 0, cost: 11, foil: true, note: 'Thin gold foils in a row. One per cent interaction probability is typical with a gold beam: thicker targets convert photons.' },
  Pb: { name: 'Lead', A: 207.2, rho: 11.35, X0: 0.561, lam: 18.3, tMin: 0.002, tMax: 4, costDay: 0, cost: 3, foil: true, note: 'Foils for the lead beam. Its 82 protons also make it the best breakup target: the electric field is the tool.' },
};

/* Final states. d: daughters as hypotheses, sub: composite built first, range GeV, bin default MeV */
export const CH = {
  gg: { label: 'γγ', d: ['g', 'g'], range: [0.0, 1.2], bin: 5, need: 'Photon calorimeter with fine enough cells to separate both showers.' },
  pi0g: { label: 'π⁰γ', d: ['g', 'g', 'g'], sub: 'pi0', range: [0.2, 1.3], bin: 10, need: 'Calorimeter with large acceptance: all three photons have to be caught.' },
  pipi: { label: 'π⁺π⁻', d: ['pi+', 'pi-'], range: [0.28, 2.2], view: [0.28, 1.4], bin: 5, need: 'Magnet and trackers.' },
  pipipi0: { label: 'π⁺π⁻π⁰', d: ['pi+', 'pi-', 'g', 'g'], sub: 'pi0', range: [0.42, 1.3], bin: 6, need: 'Magnet, trackers and a photon calorimeter.' },
  pipig: { label: 'π⁺π⁻γ', d: ['pi+', 'pi-', 'g'], range: [0.3, 1.3], bin: 6, need: 'Magnet, trackers and a photon calorimeter.' },
  pipieta: { label: 'π⁺π⁻η', d: ['pi+', 'pi-', 'g', 'g'], sub: 'eta', range: [0.84, 1.5], bin: 4, need: 'Magnet, trackers and a photon calorimeter.' },
  KK: { label: 'K⁺K⁻', d: ['K+', 'K-'], range: [0.988, 2.3], view: [0.988, 1.4], bin: 2, need: 'Magnet, trackers and kaon identification.' },
  Kpi: { label: 'K⁻π⁺', d: ['K-', 'pi+'], range: [0.64, 2.3], bin: 10, need: 'Magnet, trackers and kaon identification. Silicon close to the target for charm.', cc: true },
  ppi: { label: 'pπ⁻', d: ['p+', 'pi-'], range: [1.08, 1.6], bin: 2, need: 'Magnet and trackers.' },
  ppip: { label: 'pπ⁺', d: ['p+', 'pi+'], range: [1.08, 1.8], bin: 10, need: 'Magnet, trackers and proton identification.' },
  pK: { label: 'pK⁻', d: ['p+', 'K-'], range: [1.435, 1.9], bin: 4, need: 'Magnet, trackers and kaon identification.' },
  Lg: { label: 'Λγ', d: ['p+', 'pi-', 'g'], sub: 'Lam', range: [1.12, 1.6], bin: 4, need: 'Λ reconstruction plus a sensitive photon calorimeter.' },
  Lpip: { label: 'Λπ⁺', d: ['p+', 'pi-', 'pi+'], sub: 'Lam', range: [1.25, 1.9], bin: 6, need: 'Magnet and trackers with good acceptance for pions.' },
  Lpim: { label: 'Λπ⁻', d: ['p+', 'pi-', 'pi-'], sub: 'Lam', range: [1.25, 1.7], bin: 3, need: 'Trackers with displaced-vertex capability.' },
  LK: { label: 'ΛK⁻', d: ['p+', 'pi-', 'K-'], sub: 'Lam', range: [1.6, 2.1], bin: 3, need: 'Displaced vertices and kaon identification.' },
  Kpipi: { label: 'K⁻π⁺π⁺', d: ['K-', 'pi+', 'pi+'], range: [1.6, 2.2], bin: 6, need: 'Silicon vertexing, magnet, kaon identification.', cc: true },
  pKpi: { label: 'pK⁻π⁺', d: ['p+', 'K-', 'pi+'], range: [2.0, 2.6], bin: 6, need: 'Silicon vertexing, magnet, proton and kaon identification.' },
  ee: { label: 'e⁺e⁻', d: ['e+', 'e-'], range: [0.02, 12], bin: 10, view: [0.02, 1.3], need: 'Magnet, trackers and electron identification.' },
  mumu: { label: 'μ⁺μ⁻', d: ['mu+', 'mu-'], range: [0.22, 12], bin: 25, view: [2, 5], need: 'Magnet, trackers and a muon system behind an absorber.' },
  Jg: { label: 'J/ψ γ', d: ['mu+', 'mu-', 'g'], sub: 'Jpsi', range: [3.2, 4.0], bin: 10, need: 'Muon system plus a photon calorimeter with good energy resolution.' },
  h3pi: { label: '³He π⁻', d: ['h3+', 'pi-'], ion: true, range: [2.95, 3.3], bin: 2, need: 'Magnet, trackers with displaced-vertex capability, and time of flight plus dE/dx to recognise helium.' },
  h4pi: { label: '⁴He π⁻', d: ['h4+', 'pi-'], ion: true, range: [3.87, 4.2], bin: 2, need: 'Magnet, trackers with displaced-vertex capability, and time of flight plus dE/dx to recognise helium.' },
  tof: { label: 'm² from time of flight', d: ['x'], single: true, sg: -1, range: [-0.6, 2.4], bin: 10, need: 'Magnet, trackers and a time-of-flight wall.' },
  tofp: { label: '(m/z)², positive tracks', d: ['x'], single: true, sg: 1, ion: true, range: [-0.6, 9.5], bin: 40, need: 'Magnet, trackers and a time-of-flight wall.' },
  kin: { label: 'mT spectra', d: ['x'], hot: true, ion: true, range: [0, 1], bin: 40, need: 'Magnet, trackers and time of flight with acceptance around the centre-of-mass rapidity.' },
  flow: { label: 'Collective flow', d: ['x'], hot: true, ion: true, range: [0, 1], bin: 40, need: 'Charged-particle tracking with timing all around the beam.' },
  fluc: { label: 'Net-proton fluctuations', d: ['x'], hot: true, ion: true, range: [0, 1], bin: 40, need: 'Large acceptance for identified protons around the centre-of-mass rapidity and many millions of central collisions.' },
  rad: { label: 'e⁺e⁻ excess', d: ['e+', 'e-'], hot: true, ion: true, range: [0, 1], bin: 40, need: 'Electron pairs: a RICH or TRD that ignores hadrons, tracking and a magnet.' },
  brk: { label: 'Breakup on lead', d: ['x'], hot: true, star: true, ion: true, range: [0, 1], bin: 40, need: 'Trackers before and behind a dipole and a timing wall for the charged pieces. If one piece is a neutron, a neutron wall straight ahead.' },
};
for (const k in CH) CH[k].id = k;
export const LEVELS = [
  { pts: 0, name: 'Test beam user', text: 'Photons to 2.5 GeV, protons to 4 GeV, ion beams at 1 to 2 A GeV, radioactive beams' },
  { pts: 150, name: 'Principal investigator', text: 'Protons to 30 GeV, π⁻ beam to 20 GeV, ions to 11 A GeV' },
  { pts: 600, name: 'Spokesperson', text: 'Separated K⁻ beam, photons to 12 GeV' },
  { pts: 1500, name: 'Collaboration leader', text: 'Protons to 120 GeV, π⁻ to 100 GeV, ions to 40 A GeV' },
  { pts: 2800, name: 'Laboratory legend', text: 'Protons to 450 GeV at 10¹² per second, ions to 158 A GeV' },
];
export const levelOf = pts => { let l = 0; LEVELS.forEach((x, i) => { if (pts >= x.pts) l = i; }); return l; };
export const rsOf = (beam, E) => { // E: kinetic (hadron) or photon/electron endpoint energy
  const b = BEAMS[beam], Eb = beam === 'g' ? 0.93 * E : E + b.m; return Math.sqrt(b.m * b.m + M.p * M.p + 2 * Eb * M.p);
};
export const isPrompt = id => !P[id].ct;

/* What nobody has settled yet, drawn once per campaign inside today's limits.
   f0(1710): Breit-Wigner mass 1723 +7 -6 MeV and width 149 +- 10 MeV (PDG 2026), pole estimate 1680-1820 MeV; K+K- : pi+pi- from Gamma(pipi)/Gamma(KK) = 0.23.
   Dark photon: below the muon-pair threshold, mixing eps^2 just under the limits of BaBar, A1 and NA48/2 (some 10^-7). Its rate follows from
   the eta rate: BR(eta -> gamma A') = 2 eps^2 (1 - m^2/m_eta^2)^3 BR(eta -> gamma gamma).
   Critical endpoint: lattice QCD excludes mu_B < 450 MeV and T > 130 MeV, proton fluctuations at 3 to 3.9 GeV and at 7.7 GeV follow
   the baseline, recent estimates scatter around 580 to 650 MeV. That leaves the unmeasured gap between them. */
export function setSecret(seed) {
  const r = n => { let x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  P.Ax.m = Math.round((0.15 + 0.055 * r(1)) * 1e5) / 1e5; SECRET.eps2 = (3 + 3 * r(2)) * 1e-7; SECRET.ax = r(6) < 0.5; // whether it exists is open in nature, so it is open here
  P.G0.m = Math.round((1.705 + 0.045 * r(3)) * 1e4) / 1e4; P.G0.w = Math.round((0.135 + 0.028 * r(4)) * 1e4) / 1e4;
  SECRET.s300 = Math.round(120 + 40 * r(7)); SECRET.mu = Math.round((0.53 + 0.05 * r(5)) * 1e3) / 1e3; SECRET.T = 0.1565 * (1 - 0.0158 * (SECRET.mu / 0.1565) ** 2);
}
// f0(1710): as strong in K+K- as the f2'(1525) next to it, as seen in central production at 450 GeV
Object.assign(XS.p, { f2: [3.1, 2.4, 3.15], f2p: [0.35, 2.9, 3.4], G0: [1.1, 3, 3.6] }); Object.assign(XS.pi, { f2: [4.2, 1.6, 2.22], f2p: [0.28, 2.4, 2.46], G0: [0.65, 2.4, 2.65] }); Object.assign(XS.K, { f2: [2.2, 1.6, 2.7], f2p: [0.9, 1.6, 2.95], G0: [0.25, 2, 3.1] }); Object.assign(XS.g, { f2: [2.2e-3, 0.8, 2.22], f2p: [2.5e-4, 0.8, 2.46], G0: [1.2e-5, 0.8, 2.66] });
setSecret(1);
