// Detector catalogue: geometry limits, material constants, performance and price.
// Lengths in metres unless a key says cm. Prices in thousands of euros (k€).
export const ECAL = {
  lead: { name: 'Lead glass', X0: 2.55, RM: 4.2, lam: 33.7, rho: 4.08, a: 0.055, b: 0.012, noise: 0.010, tau: 45, st: 0.45, cc: 0.55, col: 0xe9d9a0, clear: true, note: 'Cherenkov light only. Cheap and fast, modest resolution.' },
  shash: { name: 'Lead–scintillator', X0: 1.7, RM: 3.9, lam: 38, rho: 4.5, a: 0.085, b: 0.018, noise: 0.012, tau: 25, st: 0.25, cc: 0.24, col: 0xcfd6d4, clear: false, note: 'Sampling stack read out by fibres. The price per litre is hard to beat.' },
  NaI: { name: 'NaI(Tl)', X0: 2.59, RM: 4.13, lam: 42.9, rho: 3.67, a: 0.024, b: 0.012, noise: 0.002, tau: 650, st: 0.9, cc: 2.0, col: 0xd9e2e4, clear: true, note: 'Bright and precise at low energy, slow and hygroscopic.' },
  CsI: { name: 'CsI(Tl)', X0: 1.86, RM: 3.57, lam: 39.3, rho: 4.51, a: 0.020, b: 0.011, noise: 0.0015, tau: 2500, st: 1.5, cc: 2.6, col: 0xe3ecd6, clear: true, note: 'Excellent low-energy resolution. Pile-up beyond a few kHz per crystal.' },
  BGO: { name: 'BGO', X0: 1.12, RM: 2.23, lam: 22.8, rho: 7.13, a: 0.021, b: 0.010, noise: 0.002, tau: 420, st: 1.0, cc: 6.5, col: 0xe8efe9, clear: true, note: 'Compact and precise. Good for a small ball around the target.' },
  PWO: { name: 'PbWO₄', X0: 0.89, RM: 2.0, lam: 20.3, rho: 8.28, a: 0.026, b: 0.007, noise: 0.004, tau: 28, st: 0.12, cc: 5.6, col: 0xdfe9f2, clear: true, note: 'Dense and fast: the choice for high energy and high rate.' },
};
export const CHER = {
  aero: { name: 'Aerogel n = 1.05', n: 1.05, npeCm: 2.3, rho: 0.2, X0: 150, cc: 0.012, tMin: 0.03, tMax: 0.12, vessel: 0.25, gas: 0, st: 5e-3 },
  c4f10: { name: 'C₄F₁₀ gas', n: 1.0014, npeCm: 0.20, rho: 0.01, X0: 3400, cc: 1e-5, tMin: 0.5, tMax: 2.5, vessel: 0.15, gas: 0.35, st: 1.1e-3 },
  co2: { name: 'CO₂ gas', n: 1.00045, npeCm: 0.10, rho: 0.002, X0: 18000, cc: 1e-6, tMin: 0.6, tMax: 4, vessel: 0.15, gas: 0.04, st: 0.7e-3 },
  quartz: { name: 'Fused silica', n: 1.47, npeCm: 12, rho: 2.2, X0: 12.3, cc: 0.25, tMin: 0.01, tMax: 0.03, vessel: 0.12, gas: 0, st: 9e-3 },
};
export const ABS = {
  Fe: { name: 'Iron', X0: 1.757, lam: 16.8, dEdx: 11.4e-3, cc: 0.00006 * 7.87 * 1.2, col: 0x7c3b2a, rho: 7.87 },
  W: { name: 'Tungsten', X0: 0.35, lam: 9.95, dEdx: 22e-3, cc: 0.0011 * 19.3, col: 0x5b5f63, rho: 19.3 },
  C: { name: 'Carbon', X0: 19.3, lam: 38.8, dEdx: 3.8e-3, cc: 0.0004 * 2.2, col: 0x2e3133, rho: 2.2 },
  conc: { name: 'Concrete', X0: 11.55, lam: 42.5, dEdx: 3.9e-3, cc: 0.0000018 * 2.3, col: 0xa9a8a2, rho: 2.3 },
};
const R = (min, max, def, step) => ({ min, max, def, step });
/* Shapes beyond wall and barrel. sector: ns identical trapezoidal modules around the beam, each facing the target,
   between polar angles a1 and a2 (degrees), front face at distance dist. sphere: ball shell from a1 to a2. */
const SECT = { ns: R(3, 8, 6, 1), dist: R(0.15, 6, 1, 0.05), a1: R(6, 70, 18, 1), a2: R(20, 100, 80, 1) };
export const FILL = 0.88; // share of each sector that is sensitive; the rest lies in the shadow of frames and coils
export const FORMN = { plane: 'Flat wall', barrel: 'Barrel', sector: 'Sectors', sphere: 'Ball' };
/* sig: signal type accepted by crates. Q charge, T time, D digital front end.
   geometry params shared: w h (plane), r l (barrel, inner radius and length), hole (beam hole, full width) */
export const DET = {
  scint: { name: 'Plastic scintillator', cat: 'Timing and trigger', forms: ['plane', 'barrel'], sig: 'T', col: 0x9fd6e8,
    text: 'Fast light for triggers, start time, charged-particle veto and time of flight.',
    par: { w: R(0.1, 6, 1.2, 0.1), h: R(0.1, 4, 1.2, 0.1), hole: R(0, 0.6, 0.1, 0.02), r: R(0.03, 2, 0.35, 0.01), l: R(0.1, 4, 0.8, 0.05), th: R(0.2, 5, 1, 0.1), cell: R(0.02, 0.3, 0.1, 0.01) },
    thLabel: 'Thickness (cm)', cellLabel: 'Paddle width (m)' },
  mrpc: { name: 'Resistive plate chamber', cat: 'Timing and trigger', forms: ['plane', 'barrel'], sig: 'T', col: 0xb8c4b0,
    text: 'Multi-gap glass chamber with 55 ps timing over large areas. Dislikes high rates.',
    par: { w: R(0.3, 6, 2, 0.1), h: R(0.3, 4, 2, 0.1), hole: R(0, 0.8, 0.2, 0.02), r: R(0.1, 2, 0.6, 0.01), l: R(0.3, 4, 1.2, 0.05), cell: R(0.02, 0.1, 0.04, 0.01) }, cellLabel: 'Strip pitch (m)' },
  si: { name: 'Silicon tracker', cat: 'Tracking', forms: ['plane', 'barrel'], sig: 'D', col: 0x47528f,
    text: 'Strip or pixel layers with micrometre precision. Put it close to the target to see charm fly.',
    par: { w: R(0.04, 1, 0.12, 0.01), h: R(0.04, 1, 0.12, 0.01), hole: R(0, 0.1, 0.006, 0.002), r: R(0.015, 0.4, 0.04, 0.005), l: R(0.05, 1, 0.3, 0.01), layers: R(1, 8, 4, 1), gap: R(0.01, 0.15, 0.03, 0.01), cell: R(25, 200, 50, 5) }, cellLabel: 'Pitch (µm)', gapLabel: 'Layer spacing (m)' },
  gem: { name: 'GEM tracker', cat: 'Tracking', forms: ['plane'], sig: 'D', col: 0xc98a4b,
    text: 'Micro-pattern gas detector. 70 µm resolution where wire chambers would drown.',
    par: { w: R(0.2, 1.6, 0.8, 0.05), h: R(0.2, 1.2, 0.6, 0.05), hole: R(0, 0.3, 0.06, 0.01), layers: R(1, 6, 3, 1), gap: R(0.03, 0.4, 0.1, 0.01) }, gapLabel: 'Layer spacing (m)' },
  dc: { name: 'Drift chamber', cat: 'Tracking', forms: ['plane'], sig: 'T', col: 0xd8c27a,
    text: 'Planar wire chamber with alternating stereo layers, 150 µm per layer and almost no material.',
    par: { w: R(0.4, 6, 1.6, 0.1), h: R(0.4, 4, 1.2, 0.1), hole: R(0, 0.6, 0.1, 0.02), layers: R(4, 12, 6, 1), cell: R(0.5, 2, 1, 0.1) }, cellLabel: 'Drift cell (cm)' },
  straw: { name: 'Straw tube tracker', cat: 'Tracking', forms: ['barrel', 'plane'], sig: 'T', col: 0xcfd3d6,
    text: 'Aluminised straws around the target or as a wall. Robust, 130 µm per hit, some dE/dx.',
    par: { w: R(0.4, 4, 1.4, 0.1), h: R(0.4, 3, 1.2, 0.1), hole: R(0, 0.6, 0.1, 0.02), r: R(0.06, 0.8, 0.15, 0.01), l: R(0.4, 3, 1.2, 0.05), layers: R(6, 28, 16, 2), cell: R(0.5, 1, 1, 0.1) }, cellLabel: 'Straw diameter (cm)' },
  tpc: { name: 'Time projection chamber', cat: 'Tracking', forms: ['barrel'], sig: 'D', col: 0xb6c7cf,
    text: 'A gas volume that records whole tracks in 3D and identifies them by dE/dx. Slow: the drift takes 50 µs.',
    par: { r: R(0.1, 0.8, 0.15, 0.01), l: R(0.5, 4, 1.4, 0.05), th: R(20, 130, 45, 5) }, thLabel: 'Radial depth (cm)' },
  ecal: { name: 'Electromagnetic calorimeter', cat: 'Calorimetry', forms: ['plane', 'barrel'], sig: 'Q', col: 0xe6dfc0, mats: ECAL,
    text: 'Stops photons and electrons and measures their energy. Depth contains the shower, cell size separates neighbours.',
    par: { w: R(0.2, 4, 1, 0.1), h: R(0.2, 3, 1, 0.1), hole: R(0, 0.6, 0.12, 0.02), r: R(0.1, 1.5, 0.4, 0.01), l: R(0.2, 3, 0.9, 0.05), th: R(8, 28, 16, 1), cell: R(2, 12, 6, 0.5) }, thLabel: 'Depth (X₀)', cellLabel: 'Crystal width (cm)' },
  hcal: { name: 'Hadron calorimeter', cat: 'Calorimetry', forms: ['plane'], sig: 'Q', col: 0x9c5b3e,
    text: 'Iron and scintillator. Stops hadrons, tags neutrons, and separates muons from everything else.',
    par: { w: R(0.6, 5, 2, 0.2), h: R(0.6, 4, 2, 0.2), hole: R(0, 0.6, 0.2, 0.02), th: R(3, 9, 5, 0.5), cell: R(8, 30, 20, 2) }, thLabel: 'Depth (λ)', cellLabel: 'Tower width (cm)' },
  nwall: { name: 'Neutron wall', cat: 'Timing and trigger', forms: ['plane'], sig: 'T', col: 0xb7dfe6,
    text: 'Crossed layers of long scintillator bars, up to three metres deep. Neutrons leave no track, but sooner or later one knocks a proton out and the flash gives place and time.',
    par: { w: R(0.5, 3, 2.5, 0.1), h: R(0.5, 3, 2.5, 0.1), th: R(20, 300, 120, 10) }, thLabel: 'Depth (cm)' },
  cher: { name: 'Threshold Cherenkov', cat: 'Particle identification', forms: ['plane', 'barrel'], sig: 'Q', col: 0x3b6ea8, mats: CHER, matKeys: ['aero', 'c4f10', 'co2'],
    text: 'Fires only for particles faster than light in the radiator. Aerogel splits pions from kaons, gas splits electrons from pions.',
    par: { w: R(0.3, 5, 1.4, 0.1), h: R(0.3, 4, 1.2, 0.1), hole: R(0, 0.6, 0.12, 0.02), r: R(0.1, 1, 0.45, 0.01), l: R(0.2, 3, 1, 0.05), th: R(3, 400, 8, 1), cell: R(5, 30, 15, 1) }, thLabel: 'Radiator (cm)', cellLabel: 'Cell width (cm)' },
  rich: { name: 'Ring-imaging Cherenkov', cat: 'Particle identification', forms: ['plane', 'barrel'], sig: 'D', col: 0x2f5c7f, mats: CHER, matKeys: ['quartz', 'aero', 'c4f10', 'co2'],
    text: 'Measures the Cherenkov angle, and with it the velocity. The best hadron identification money can buy.',
    par: { w: R(0.4, 5, 1.6, 0.1), h: R(0.4, 4, 1.2, 0.1), hole: R(0, 0.6, 0.14, 0.02), r: R(0.2, 1.2, 0.5, 0.01), l: R(0.4, 3, 1.2, 0.05), th: R(1, 400, 4, 1) }, thLabel: 'Radiator (cm)' },
  trd: { name: 'Transition radiation detector', cat: 'Particle identification', forms: ['plane'], sig: 'D', col: 0x8d9f86,
    text: 'X-rays from foil stacks reveal electrons above 1 GeV and suppress pions a hundredfold.',
    par: { w: R(0.4, 5, 1.6, 0.1), h: R(0.4, 4, 1.2, 0.1), hole: R(0, 0.6, 0.14, 0.02), layers: R(2, 10, 5, 1) } },
  muon: { name: 'Muon system', cat: 'Particle identification', forms: ['plane'], sig: 'T', col: 0x6d2f26,
    text: 'Iron absorber interleaved with chambers. Whatever comes out at the back is a muon, mostly.',
    par: { w: R(0.6, 7, 2.4, 0.2), h: R(0.6, 5, 2, 0.2), hole: R(0, 0.8, 0.2, 0.02), th: R(40, 300, 120, 10) }, thLabel: 'Iron depth (cm)' },
  absorber: { name: 'Absorber block', cat: 'Magnets and passive', forms: ['plane'], sig: null, col: 0x7c3b2a, mats: ABS, passive: true,
    text: 'Passive shielding. Directly behind the target it turns a hadron spectrometer into a clean dimuon experiment.',
    par: { w: R(0.2, 4, 0.6, 0.1), h: R(0.2, 4, 0.6, 0.1), hole: R(0, 0.4, 0, 0.02), th: R(10, 300, 100, 10) }, thLabel: 'Depth (cm)' },
  solenoid: { name: 'Superconducting solenoid', cat: 'Magnets and passive', forms: ['barrel'], sig: null, col: 0xb8c0c2, magnet: true,
    text: 'Field along the beam. Surrounds the target and bends particles that leave at large angles.',
    par: { r: R(0.2, 1.8, 0.6, 0.05), l: R(0.6, 4.5, 1.8, 0.1), B: R(0.3, 4, 1.5, 0.1) } },
  dipole: { name: 'Superconducting dipole', cat: 'Magnets and passive', forms: ['plane'], sig: null, col: 0xb23a2a, magnet: true,
    text: 'Horizontal bend for forward tracks. Place trackers before and after it.',
    par: { w: R(0.4, 2.6, 1.2, 0.1), h: R(0.2, 1.6, 0.7, 0.05), l: R(0.4, 3, 1.2, 0.1), B: R(0.3, 4, 1.5, 0.1) } },
  toroid: { name: 'Superconducting toroid', cat: 'Magnets and passive', forms: ['sector'], sig: null, col: 0xd8dde0, magnet: true,
    text: 'Coils arranged around the beam like the segments of an orange. The field runs in circles, so the target stays field-free. Tracks bend in polar angle; put sector chambers before and behind.',
    par: { ns: R(3, 8, 6, 1), dist: R(0.3, 3, 0.75, 0.05), l: R(0.3, 1.6, 0.8, 0.05), a1: R(8, 60, 16, 1), a2: R(30, 95, 84, 1), B: R(0.2, 1.8, 0.8, 0.05) } },
  rq: { name: 'Charge crate (QDC)', cat: 'Readout', forms: ['rack'], rack: 'Q', chan: 512, rate: 12e3, price: 34, power: 1.2, col: 0x35584c, text: '512 charge-integrating channels for calorimeters and Cherenkov counters. 12 kHz.' },
  rt: { name: 'Timing crate (TDC)', cat: 'Readout', forms: ['rack'], rack: 'T', chan: 2048, rate: 25e3, price: 42, power: 1.4, col: 0x35584c, text: '2048 time-to-digital channels for scintillators and wire chambers. 25 kHz.' },
  rf: { name: 'Sampling ADC crate', cat: 'Readout', forms: ['rack'], rack: 'QT', chan: 512, rate: 80e3, price: 95, power: 2.8, col: 0x35584c, text: '512 waveform digitisers. Take charge or time signals, resolve pile-up, 80 kHz.' },
  rd: { name: 'Digital link crate', cat: 'Readout', forms: ['rack'], rack: 'D', chan: 400000, rate: 100e3, price: 62, power: 1.8, col: 0x35584c, text: 'Optical links for silicon, GEM, TPC, RICH and TRD front ends. 100 kHz.' },
};
for (const k in DET) DET[k].id = k;
for (const k of ['scint', 'mrpc', 'gem', 'dc', 'straw', 'ecal', 'cher', 'rich', 'trd']) { DET[k].forms = [...DET[k].forms, 'sector']; DET[k].par = { ...SECT, ...DET[k].par }; }
for (const k of ['scint', 'ecal']) DET[k].forms = [...DET[k].forms, 'sphere'];
export const CATS = ['Timing and trigger', 'Tracking', 'Calorimetry', 'Particle identification', 'Magnets and passive', 'Readout'];

export const defaults = (type, form, mat) => {
  const D = DET[type], o = { type, form: form || D.forms[0] };
  if (D.par) for (const k in D.par) o[k] = D.par[k].def;
  if (D.mats) o.mat = mat || (D.matKeys || Object.keys(D.mats))[0];
  if (o.mat && D.mats === CHER) fixCher(o);
  if (o.form === 'sphere') { o.a1 = 20; o.a2 = 160; o.r = type === 'ecal' ? 0.3 : 0.24; }
  return o;
};
export const fixCher = o => { const c = CHER[o.mat]; o.th = Math.min(c.tMax * 100, Math.max(c.tMin * 100, o.th)); };
export const parRange = (it, k) => {
  const D = DET[it.type], r = { ...D.par[k] };
  if (k === 'th' && D.mats === CHER) { r.min = CHER[it.mat].tMin * 100; r.max = CHER[it.mat].tMax * 100; r.step = r.max > 40 ? 10 : 1; }
  if (k === 'a1') { r.min = it.form === 'sphere' ? 3 : r.min; r.max = it.form === 'sphere' ? 80 : r.max; }
  if (k === 'a2') { r.min = it.form === 'sphere' ? 95 : Math.max(r.min, it.a1 + 8); r.max = it.form === 'sphere' ? 177 : Math.min(r.max, it.a1 + 72); }
  if (k === 'hole' && it.form === 'plane') r.max = Math.min(r.max, 0.7 * Math.min(it.w, it.h));
  return r;
};
// Which parameters apply for the chosen shape
export const parKeys = it => {
  const D = DET[it.type]; if (!D.par) return [];
  if (D.magnet) return Object.keys(D.par);
  const no = { plane: ['r', 'l', 'ns', 'a1', 'a2', 'dist'], barrel: ['w', 'h', 'hole', 'ns', 'a1', 'a2', 'dist'], sector: ['r', 'l', 'w', 'h', 'hole'], sphere: ['w', 'h', 'hole', 'l', 'ns', 'dist'] }[it.form];
  return Object.keys(D.par).filter(k => !no.includes(k));
};

// keep the parameters of a shape consistent after one of them changed
export function fixShape(o) { for (const k of ['a2']) if (k in o && (o.form === 'sector' || o.form === 'sphere')) { const r = parRange(o, k); o[k] = Math.min(r.max, Math.max(r.min, o[k])); } if (o.hole && o.form === 'plane') o.hole = Math.min(o.hole, parRange(o, 'hole').max); return o; }
const RAD = Math.PI / 180;
/* Frame of a sector module: central polar angle, radial distance of its middle plane, height, half-width at height v */
export function sectorGeo(it, T) { const tc = (it.a1 + it.a2) / 2 * RAD, sr = it.dist + T / 2, H = 2 * it.dist * Math.tan((it.a2 - it.a1) / 2 * RAD), tn = Math.tan(Math.PI / it.ns); return { tc, st: Math.sin(tc), ct: Math.cos(tc), sr, H, tn, hw: v => Math.max(0, (sr * Math.sin(tc) + v * Math.cos(tc)) * tn) }; }
/* qT, qX, qD: extra time spread (ns), hit error (m) and response spread left by uncorrected faults, see qa.js */
export function derive(it) { const o = derive0(it); if (it.qT && o.st) o.st = Math.hypot(o.st, it.qT); if (it.qX && o.sx) o.sx = Math.hypot(o.sx, it.qX); if (it.qD) { if (o.dedx) o.dedx *= 1 + 6 * it.qD; if (o.npe) o.npe *= 1 - Math.min(0.6, 1.5 * it.qD); } return o; }
function derive0(it) {
  if (it.form === 'sector' && !DET[it.type].magnet) { const N = it.ns, H = 2 * it.dist * Math.tan((it.a2 - it.a1) / 2 * RAD), w = 2 * it.dist * Math.sin((it.a1 + it.a2) / 2 * RAD) * Math.tan(Math.PI / N) * FILL, o = derive1({ ...it, form: 'plane', w, h: H, hole: 0 }); for (const k of ['chan', 'price', 'power', 'area', 'vol', 'mass', 'gasDay']) if (o[k]) o[k] = k === 'chan' ? o[k] * N : Math.round(o[k] * N * 100) / 100; o.price = Math.round(o.price * 10) / 10; o.N = N; return o; }
  if (it.form === 'sphere') { const cs = Math.cos(it.a1 * RAD) - Math.cos(it.a2 * RAD), aIn = 2 * Math.PI * it.r ** 2 * cs, T = derive1({ ...it, form: 'plane', w: 1, h: 1, hole: 0 }).T, vol = 2 * Math.PI / 3 * ((it.r + T) ** 3 - it.r ** 3) * cs, w = Math.sqrt(vol / T), k = Math.sqrt(vol / T / aIn), o = derive1({ ...it, form: 'plane', w, h: w, hole: 0, cell: it.type === 'ecal' ? it.cell * k : it.cell }); o.area = aIn; if (it.type === 'ecal') { o.cell = it.cell / 100; o.warn = it.cell > 2.6 * ECAL[it.mat].RM ? ['Cells are much wider than the Molière radius: position resolution suffers.'] : []; } if (it.type === 'scint') { o.chan = 2 * Math.ceil(aIn / (it.cell * 0.4)); o.price = Math.round((o.price + o.chan * 0.2) * 10) / 10; } return o; }
  return derive1(it);
}
/* Everything derived from the geometry: physical thickness, channels, price, running cost, material, performance. */
function derive1(it) {
  const D = DET[it.type], o = { sig: D.sig, chan: 0, price: 0, power: 0, gasDay: 0, X0: 0, lam: 0, mass: 0, T: 0.02, warn: [] };
  if (D.rack) { return { ...o, price: D.price, power: D.power, chan: D.chan, w: 0.7, h: 2, T: 0.9 }; }
  const barrel = it.form === 'barrel';
  const lay = it.layers || 1;
  // radial / longitudinal thickness T
  let mat = D.mats && D.mats[it.mat];
  switch (it.type) {
    case 'scint': case 'nwall': o.T = it.th / 100; break;
    case 'mrpc': o.T = 0.05; break;
    case 'si': o.T = Math.max(0.005, (lay - 1) * it.gap + 0.005); break;
    case 'gem': o.T = Math.max(0.03, (lay - 1) * it.gap + 0.03); break;
    case 'dc': o.T = lay * it.cell / 100 * 1.1 + 0.04; break;
    case 'straw': o.T = lay * it.cell / 100 * 0.9 + 0.02; break;
    case 'tpc': o.T = it.th / 100; break;
    case 'ecal': o.T = it.th * mat.X0 / 100; break;
    case 'hcal': o.T = it.th * 0.19; break;
    case 'cher': case 'rich': o.T = it.th / 100 + mat.vessel; break;
    case 'trd': o.T = lay * 0.09 + 0.02; break;
    case 'muon': o.T = it.th / 100 + 0.24; break;
    case 'absorber': o.T = it.th / 100; break;
    case 'solenoid': o.T = 0.16 + 0.05 * it.r; break;
    case 'dipole': case 'toroid': o.T = it.l; break;
  }
  const T = o.T;
  if (it.type === 'toroid') { const g = sectorGeo(it, T), sc = 1 + T / 2 / it.dist, V = it.ns * 2 * g.hw(0) * g.H * sc * T, E = it.B ** 2 / (2 * 4e-7 * Math.PI) * V * 1.25 / 1e6; o.E = E; o.area = V / T; o.vol = V; o.price = Math.round((50 + 9 * it.ns + 270 * Math.pow(E, 0.662)) * 10) / 10; o.X0 = 40; o.lam = 5; o.mass = 700 + it.ns * 260 * T * g.H * sc * 2 + 1500 * E; o.power = 11 + 15 * Math.pow(E, 0.55); o.heDay = 0.15 + 0.06 * E; return o; }
  const area = barrel ? 2 * Math.PI * (it.r + T / 2) * it.l : Math.max(0.001, it.w * it.h - (it.hole || 0) ** 2);
  const areaIn = barrel ? 2 * Math.PI * it.r * it.l : area;
  const vol = barrel ? Math.PI * ((it.r + T) ** 2 - it.r ** 2) * it.l : area * T;
  o.area = area; o.vol = vol;
  const cc = vol * 1e6;
  switch (it.type) {
    case 'scint': { const n = barrel ? Math.ceil(2 * Math.PI * it.r / it.cell) : Math.ceil(it.h / it.cell); const len = barrel ? it.l : it.w;
      o.chan = 2 * n; o.st = 0.055 * Math.sqrt(1 + (len / 2.2) ** 2) * Math.sqrt(2 / Math.min(4, it.th + 0.3)); o.price = 2 + cc * 0.00005 * 12 + o.chan * 0.42; o.X0 = it.th / 42; o.lam = it.th / 78; o.tau = 18; o.mass = cc * 1.03e-3; o.eff = 0.99; o.power = 0.004 * o.chan; o.sx = it.cell / 3.46; break; }
    case 'nwall': { const pl = Math.max(2, Math.round(it.th / 5)); o.chan = 2 * Math.round(pl * (it.w + it.h) / 2 / 0.05); o.st = 0.15; o.sx = 0.015; o.price = 16 + vol * 9 + o.chan * 0.018; o.X0 = it.th / 42; o.lam = it.th / 78; o.tau = 20; o.eff = 0.96; o.mass = cc * 1.03e-3; o.power = 0.002 * o.chan; break; }
    case 'mrpc': { o.chan = Math.ceil((barrel ? 2 * Math.PI * it.r : it.h) / it.cell) * 2 * Math.ceil((barrel ? it.l : it.w) / 1.2); o.st = 0.055; o.price = 6 + area * 9 + o.chan * 0.06; o.X0 = 0.06; o.lam = 0.02; o.tau = 60; o.areaRate = 5e6; o.mass = area * 18; o.eff = 0.96; o.gasDay = 0.02 + area * 0.012; o.power = 0.05 * area; o.sx = 0.01; break; }
    case 'si': { o.chan = Math.round(lay * 2 * (barrel ? 2 * Math.PI * (it.r + T / 2) : it.w) / (it.cell * 1e-6) * Math.max(1, (barrel ? it.l : it.h) / 0.12)); const sa = lay * area; o.price = 14 + sa * 520 + o.chan * 0.0011 * (50 / it.cell > 1 ? 1.3 : 1); o.sx = it.cell * 1e-6 / 3.46 * 0.75; o.X0 = 0.0045 * lay; o.lam = 0.0012 * lay; o.tau = 25; o.mass = sa * 3; o.eff = 0.985; o.power = 0.05 + o.chan * 6e-6; o.n = lay; o.dedx = 0.16; o.cellArea = it.cell * 1e-6 * 0.12; break; }
    case 'gem': { o.chan = Math.round(lay * 2 * (it.w + it.h) / 0.0004 / 2); o.sx = 70e-6; o.price = 8 + lay * area * 34 + o.chan * 0.004; o.X0 = 0.006 * lay; o.lam = 0.001 * lay; o.tau = 90; o.mass = lay * area * 6; o.eff = 0.97; o.gasDay = 0.04 + 0.02 * lay * area; o.power = 0.1 + o.chan * 1e-5; o.n = lay; o.dedx = 0; o.cellArea = 0.0004 * it.h; break; }
    case 'dc': { o.chan = Math.round(lay * ((it.w + it.h) / 2) / (it.cell / 100)); o.sx = 150e-6; o.price = 12 + area * 7 + o.chan * 0.055; o.X0 = 0.0011 * lay; o.lam = 0.0003 * lay; o.tau = 220 * it.cell; o.mass = 20 + area * 20; o.eff = 0.96; o.gasDay = 0.03 + vol * 0.12; o.power = 0.1; o.n = lay; o.dedx = 0; break; }
    case 'straw': { o.chan = Math.round(lay * (barrel ? 2 * Math.PI * (it.r + T / 2) : it.w) / (it.cell / 100)); o.sx = 130e-6; o.price = 14 + o.chan * 0.045 + area * 8; o.X0 = 0.0007 * lay; o.lam = 0.0002 * lay; o.tau = 160 * it.cell; o.mass = 15 + area * 10; o.eff = 0.95; o.gasDay = 0.03 + vol * 0.1; o.power = 0.1; o.n = lay; o.dedx = 0.34; break; }
    case 'tpc': { const rows = Math.floor(it.th / 1.0); const endcap = Math.PI * ((it.r + T) ** 2 - it.r ** 2); o.chan = Math.round(endcap / (0.004 * 0.01) * 0.5); o.sx = 250e-6; o.price = 45 + vol * 55 + o.chan * 0.0045; o.X0 = 0.03; o.lam = 0.008; o.tau = 50000; o.mass = 40 + area * 14; o.eff = 0.98; o.gasDay = 0.1 + vol * 0.35; o.power = 0.4 + o.chan * 1e-5; o.n = Math.max(8, Math.min(60, rows)); o.dedx = 0.34; o.trackArea = endcap; break; }
    case 'ecal': { o.chan = Math.round(areaIn / (it.cell / 100) ** 2); o.price = 6 + cc / 1000 * mat.cc + o.chan * 0.16; o.X0 = it.th; o.lam = T * 100 / mat.lam; o.tau = mat.tau; o.st = mat.st; o.mass = cc * mat.rho / 1000; o.eff = 0.995; o.power = 0.003 * o.chan; o.cell = it.cell / 100; o.RM = mat.RM / 100; break; }
    case 'hcal': { o.chan = Math.round(area / (it.cell / 100) ** 2); o.price = 10 + cc / 1000 * 0.022 + o.chan * 0.22; o.X0 = it.th * 10; o.lam = it.th; o.tau = 40; o.st = 0.6; o.mass = cc * 6.8 / 1000; o.eff = 0.99; o.power = 0.003 * o.chan; o.cell = it.cell / 100; break; }
    case 'cher': { o.chan = Math.round(areaIn / (it.cell / 100) ** 2); o.price = 8 + cc / 1000 * mat.cc * 30 + area * 6 + o.chan * 0.5; o.X0 = it.th / mat.X0 + 0.03; o.lam = 0.01 + it.th / mat.X0 * 0.3; o.tau = 25; o.npe = Math.min(it.th * mat.npeCm, 40); o.nref = mat.n; o.mass = 30 + area * 25; o.eff = 0.99; o.gasDay = vol * mat.gas; o.power = 0.004 * o.chan; break; }
    case 'rich': { o.chan = Math.round(areaIn / (0.006 * 0.006) * (it.mat === 'quartz' ? 0.18 : 0.45)); o.price = 70 + area * 48 + o.chan * 0.0065; o.X0 = it.th / mat.X0 + 0.05; o.lam = 0.02 + it.th / mat.X0 * 0.3; o.tau = 30; o.npe = Math.min(it.th * mat.npeCm * 1.6, 35); o.nref = mat.n; o.sth = mat.st; o.mass = 80 + area * 60; o.eff = 0.98; o.gasDay = vol * mat.gas; o.power = 0.4 + o.chan * 1e-5; break; }
    case 'trd': { o.chan = Math.round(lay * area / 0.0009); o.price = 18 + lay * area * 11 + o.chan * 0.008; o.X0 = 0.022 * lay; o.lam = 0.006 * lay; o.tau = 300; o.mass = 20 + lay * area * 12; o.eff = 0.97; o.n = lay; o.gasDay = lay * area * 0.22; o.power = 0.2 + o.chan * 1e-5; break; }
    case 'muon': { o.chan = Math.round(area * 2 * 4 / 0.12); o.price = 14 + cc * 7.87 / 1e6 * 1.5 * (it.th / (it.th + 24)) + area * 14 + o.chan * 0.05; o.X0 = it.th / 1.757; o.lam = it.th / 16.8; o.tau = 100; o.mass = cc * 7; o.mass = area * it.th / 100 * 7870; o.eff = 0.98; o.dE = it.th * 11.4e-3; o.gasDay = 0.05 + area * 0.02; o.power = 0.2; break; }
    case 'absorber': { o.price = 2 + cc * mat.cc; o.X0 = it.th / mat.X0; o.lam = it.th / mat.lam; o.mass = cc * mat.rho / 1000; o.dE = it.th * mat.dEdx; break; }
    case 'solenoid': { const E = it.B ** 2 / (2 * 4e-7 * Math.PI) * Math.PI * it.r ** 2 * it.l / 1e6; o.E = E; o.price = 45 + 330 * Math.pow(E, 0.662); o.X0 = 0.6 + 0.5 * it.B * it.r; o.lam = 0.15 + 0.12 * it.B * it.r; o.mass = 900 + 2600 * E + 3000 * it.r * it.l; o.power = 9 + 14 * Math.pow(E, 0.55); o.heDay = 0.12 + 0.05 * E; break; }
    case 'dipole': { const E = it.B ** 2 / (2 * 4e-7 * Math.PI) * it.w * it.h * it.l * 1.4 / 1e6; o.E = E; o.price = 60 + 380 * Math.pow(E, 0.662); o.X0 = 999; o.lam = 99; o.mass = 7870 * it.l * ((it.w + 1.0) * (it.h + 1.0) - it.w * it.h) * 0.8; o.power = 9 + 14 * Math.pow(E, 0.55); o.heDay = 0.12 + 0.05 * E; o.yoke = 0.5; break; }
  }
  if (mat && it.type === 'ecal' && it.cell > 2.6 * mat.RM) o.warn.push('Cells are much wider than the Molière radius: position resolution suffers.');
  o.price = Math.round(o.price * 10) / 10;
  if (o.gasDay) o.gasDay = Math.round(o.gasDay * 100) / 100;
  return o;
}
export const elecPrice = 0.27 / 1000; // k€ per kWh
export const runCostDay = (it, d = derive(it)) => d.power * 24 * elecPrice + (d.gasDay || 0) + (d.heDay || 0);
export const standbyWeek = (it, d = derive(it)) => DET[it.type].magnet ? 7 * (d.power * 0.55 * 24 * elecPrice + (d.heDay || 0) * 0.5) : 0;

export const ecalRes = (it, E) => { const m = ECAL[it.mat], Ec = 0.010, tm = Math.log(Math.max(1.5, E / Ec)) + 0.5, leak = Math.min(0.6, 1.3 * Math.exp(-(it.th - tm) / 2.7));
  return { s: Math.sqrt(m.a * m.a / E + m.b * m.b + (m.noise / E) ** 2 + (0.45 * leak) ** 2 + (it.qE || 0) ** 2), leak }; };
export const ecalPos = (it, E) => { const m = ECAL[it.mat], c = it.cell / 100, wide = it.cell / (2.5 * m.RM); return c / 3.46 * (wide > 1 ? 1 : Math.min(1, 0.45 / Math.sqrt(E) * 0.6 + 0.12) + (wide > 0.8 ? 0.2 : 0)) + 0.0012; };

export const ROUND = f => f === 'barrel' || f === 'sector' || f === 'sphere';
/* Overall size of a round object: outer radius around the beam axis and range along it. */
export function extent(it, d = derive(it)) {
  if (it.form === 'barrel') return { R: it.r + d.T, z0: -it.l / 2, z1: it.l / 2 };
  if (it.form === 'sphere') { const R = it.r + d.T, a = it.a1 * RAD, b = it.a2 * RAD; return { R: a < Math.PI / 2 && b > Math.PI / 2 ? R : R * Math.max(Math.sin(a), Math.sin(b)), z0: R * Math.cos(b), z1: R * Math.cos(a) }; }
  const g = sectorGeo(it, d.T), h = g.H / 2, n = g.sr + d.T / 2, m = g.sr - d.T / 2; return { R: n * g.st + h * Math.abs(g.ct), z0: m * g.ct - h * g.st, z1: n * g.ct + h * g.st, edge: { r: n * g.st + h * g.ct, z: n * g.ct - h * g.st } };
}
