// Grand goals: the long questions a campaign can answer. Reaching one of them wins the game.
import { P, BEAMS, SECRET, beamName } from './phys/data.js';
import { Tcross } from './phys/ions.js';
const mine = (s, id) => s.mine[id], par = (s, id, k) => s.mine[id]?.par[k];
const pc = r => r >= 0.01 ? (r * 100).toFixed(1) + ' %' : (r * 100).toPrecision(2) + ' %';
const TABLE = () => Object.values(P).filter(X => !X.ion && !X.secret && !X.hot);
const hotOf = (s, reg, k) => ['Ag', 'Au', 'Pb'].map(n => par(s, 'hot' + n + reg, k)).filter(Boolean);
/* weighted linear least squares for y = a + b x + c f(x) */
const lsq = (pts, f) => { const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0]; for (const [x, y, e] of pts) { const w = 1 / (e * e), v = [1, x, f ? f(x) : 0]; for (let i = 0; i < 3; i++) { B[i] += w * v[i] * y; for (let j = 0; j < 3; j++) A[i][j] += w * v[i] * v[j]; } } if (!f) A[2][2] = 1; // weak expectation: 1 at zero density, falling slope
  A[0][0] += 1 / 0.15 ** 2; B[0] += 1 / 0.15 ** 2; A[1][1] += 1 / 0.6 ** 2; B[1] += -0.95 / 0.6 ** 2; if (f) A[2][2] += 1e-6; for (let i = 0; i < 3; i++) { for (let r = i + 1; r < 3; r++) { const q = A[r][i] / A[i][i]; for (let c = 0; c < 3; c++) A[r][c] -= q * A[i][c]; B[r] -= q * B[i]; } } const p = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let t = B[i]; for (let c = i + 1; c < 3; c++) t -= A[i][c] * p[c]; p[i] = t / A[i][i]; } let c2 = ((p[0] - 1) / 0.15) ** 2 + ((p[1] + 0.95) / 0.6) ** 2; for (const [x, y, e] of pts) c2 += ((y - p[0] - p[1] * x - (f ? p[2] * f(x) : 0)) / e) ** 2; return { p, c2 }; };
export const shape = d => 2.9 * Math.exp(-0.5 * (d / 0.03) ** 2) - 0.75 * Math.exp(-0.5 * ((d + 0.085) / 0.04) ** 2);
/* Where does the fluctuation scan put the critical endpoint? */
export function fitScan(scan) {
  const pts = (scan || []).map(q => [q.mu, q.v, q.e]).sort((a, b) => a[0] - b[0]); if (pts.length < 3) return { n: pts.length, sig: 0 }; const flat = lsq(pts); let best = null; const C = []; for (let m = 0.2; m <= 0.8; m += 0.002) { const r = lsq(pts, x => shape(x - m)); if (r.p[2] < 0.2) { C.push([m, flat.c2]); continue; } C.push([m, r.c2]); if (!best || r.c2 < best.c2) best = { ...r, m }; } if (!best) return { n: pts.length, sig: 0, flat };
  let a = best.m, b = best.m; for (const [m, c] of C) if (c < best.c2 + 1) { a = Math.min(a, m); b = Math.max(b, m); } const e = Math.hypot(Math.max(0.002, (b - a) / 2), 0.004), left = pts.some(p => p[0] < best.m - 0.02 && p[0] > best.m - 0.13), right = pts.some(p => p[0] > best.m + 0.02 && p[0] < best.m + 0.13); return { n: pts.length, sig: Math.sqrt(Math.max(0, flat.c2 - best.c2)), m: best.m, e, p: best.p, flat, left, right, T: Tcross(best.m) };
}
const span = s => { const m = (s.scan || []).map(q => q.mu); return m.length ? Math.max(...m) - Math.min(...m) : 0; };
export const QUESTS = [
  { id: 'cep', name: 'Find the critical endpoint', field: 'Heavy ions', beams: ['Ag', 'Au', 'Pb'], short: 'Map the phase diagram of nuclear matter',
    text: 'Heat or squeeze nuclear matter enough and protons dissolve into quarks and gluons. At low density the change is smooth, at high density theory expects a boiling point, and where that line ends sits the critical endpoint. Nobody has found it. Close to it the number of protons per event fluctuates wildly.',
    how: 'Scan the beam energy with gold or lead ions. Every energy probes another density. Measure net-proton fluctuations at each stop and look for a dip followed by a peak.',
    steps: [
      { t: 'Measure temperature and flow of the matter in all three energy ranges', n: 3, v: s => [0, 1, 2].filter(r => hotOf(s, r, 'tkin').length).length },
      { t: 'Measure proton fluctuations at seven different energies', n: 7, v: s => (s.scan || []).length },
      { t: 'Let the scan span 250 MeV in baryon chemical potential', n: 250, u: ' MeV', v: s => Math.round(span(s) * 1000) },
      { t: 'See the dip and peak with 5 σ', n: 5, u: ' σ', v: s => Math.min(99, +fitScan(s.scan).sig.toFixed(1)) },
      { t: 'Pin the position to 15 MeV with measurements on both sides, then claim it', n: 1, v: s => s.won?.cep ? 1 : 0, claim: true },
    ] },
  { id: 'glue', name: 'Make the case for the glueball', field: 'Hadron physics', beams: ['p', 'pi', 'K'], short: 'Find a particle made of force alone',
    text: 'Gluons carry the strong charge themselves, so they should stick together without any quarks. Lattice calculations put the lightest one near 1.7 GeV with spin 0. The f₀(1710) fits best, but it sits among ordinary mesons and mixes with them, so nobody has settled the case.',
    how: 'Run a forward spectrometer with a RICH in a proton beam of 100 GeV or more and look in K⁺K⁻ above the f₂′(1525): collisions full of gluons make it best. A glueball has no charges inside, so photons hardly make it.',
    steps: [
      { t: 'Observe the f₀(1710)', n: 1, v: s => mine(s, 'G0')?.obs ? 1 : 0 },
      { t: 'Measure its width to 40 %', best: 0.4, r: s => par(s, 'G0', 'width')?.rel },
      { t: 'Show that its spin is 0', n: 1, v: s => par(s, 'G0', 'spin') ? 1 : 0 },
      { t: 'Observe its neighbour f₂′(1525), an ordinary meson made of strange quarks, to compare with', n: 1, v: s => mine(s, 'f2p')?.obs ? 1 : 0 },
      { t: 'Show with a photon beam of 5 GeV or more that photons hardly make it', n: 1, v: s => s.nogamma ? 1 : 0, act: 'photons' },
    ] },
  { id: 'stars', name: 'Explain what neutron stars are made of', field: 'Heavy ions', beams: ['Ag', 'Au', 'Pb'], short: 'Strange nuclei and the stiffness of dense matter',
    text: 'The core of a neutron star is so dense that hyperons should appear, yet the heaviest stars need matter stiffer than hyperons seem to allow. The answer lies in how a Λ is bound to nucleons and in how hard dense matter pushes back.',
    how: 'Gold on gold at 1 to 11 A GeV makes hypernuclei and squeezes matter to three times nuclear density. The sideways push of protons measures the stiffness.',
    steps: [
      { t: 'Observe the hypertriton ³ΛH', n: 1, v: s => mine(s, 'H3L')?.obs ? 1 : 0 },
      { t: 'Observe ⁴ΛH', n: 1, v: s => mine(s, 'H4L')?.obs ? 1 : 0 },
      { t: 'Measure the hypertriton lifetime to 10 %', best: 0.1, r: s => par(s, 'H3L', 'life')?.rel },
      { t: 'Weigh both to 0.02 %: the missing mass is the binding of the Λ', best: 2e-4, r: s => { const a = par(s, 'H3L', 'mass')?.rel, b = par(s, 'H4L', 'mass')?.rel; return a && b ? Math.max(a, b) : undefined; } },
      { t: 'Measure the directed flow of protons in two energy ranges to 8 %', n: 2, v: s => [0, 1, 2].filter(r => hotOf(s, r, 'v1').some(p => p.rel < 0.08)).length },
      { t: 'Observe the doubly strange Ξ⁻', n: 1, v: s => mine(s, 'Xi')?.obs ? 1 : 0 },
    ] },
  { id: 'burn', name: 'Measure how stars burn', field: 'Nuclear astrophysics', beams: ['B8', 'C15', 'O16'], short: 'Run the reactions of the stars backwards',
    text: 'Stars live from reactions so slow that a laboratory would wait for years to see one. The trick: send the finished nucleus past lead at half the speed of light. One photon of the electric field breaks it up again, and the breakup tells how often the pieces would have fused in a star.',
    how: 'Radioactive beams from a fragment separator, a thin lead target, a dipole spectrometer for the charged pieces and a deep neutron wall behind the magnet. The relative energy of the two pieces is the temperature scale of the star.',
    steps: [
      { t: 'Study the reaction that makes the solar neutrinos, ⁷Be(p,γ)⁸B', n: 1, v: s => mine(s, 'capB8')?.obs ? 1 : 0 },
      { t: 'Measure its S-factor to 9 %', best: 0.09, r: s => par(s, 'capB8', 's17')?.rel },
      { t: 'Catch the neutrons: measure ¹⁴C(n,γ)¹⁵C to 10 %', best: 0.1, r: s => par(s, 'capC15', 'macs')?.rel },
      { t: 'See the breakup of oxygen into carbon and helium', n: 1, v: s => mine(s, 'capO16')?.obs ? 1 : 0 },
      { t: 'Measure ¹²C(α,γ)¹⁶O at 300 keV to 20 %, the number that decides how massive stars end', best: 0.2, r: s => par(s, 'capO16', 's300')?.rel },
    ] },
  { id: 'dark', name: 'Settle the dark photon', field: 'New physics', beams: ['p', 'g'], short: 'Find a new force, or rule it out',
    text: 'Most matter in the universe is dark. If it has a force of its own, the carrier may mix with the photon and show up as a needle-thin line in the mass of electron pairs. Many experiments have looked and found nothing. Between 150 and 210 MeV they leave the most room. Whether the line exists is open here too: ruling it out counts as much as finding it.',
    how: 'Light trackers, a strong field, excellent electron identification and as many protons on hydrogen as the detector takes, with the electron-pair trigger. Apply for ω in e⁺e⁻: the search uses the same data.',
    steps: [
      { t: 'Prove that you see thin lines: a paper on ω or φ in e⁺e⁻', n: 1, v: s => s.papers.some(p => ['omega', 'phi'].includes(p.pid) && p.ch.includes('ee')) ? 1 : 0 },
      { t: 'Search your e⁺e⁻ data once and set a limit on the coupling ε²', n: 1, v: s => s.dark || mine(s, 'Ax')?.obs ? 1 : 0, act: 'dark' },
      { t: 'Push the limit below 1·10⁻⁶', n: 1, v: s => mine(s, 'Ax')?.obs || s.dark?.best < 1e-6 ? 1 : 0 },
      { t: 'Reach 5·10⁻⁷, where the best searches so far end', n: 1, v: s => mine(s, 'Ax')?.obs || s.dark?.best < 5e-7 ? 1 : 0 },
      { t: 'Settle it: a line at 5 σ, or nothing above 1.5·10⁻⁷ anywhere between 150 and 210 MeV', n: 1, v: s => mine(s, 'Ax')?.obs || s.dark?.worst < 1.5e-7 ? 1 : 0 },
    ] },
  { id: 'table', name: 'Complete the table', field: 'Everything', beams: ['g', 'K'], short: 'Observe every particle yourself',
    text: 'From the pion of 1947 to the upsilon of 1977, thirty years of discoveries by a hundred groups. You have one hall. See them all, and measure what makes them different.',
    how: 'Every beam, every technique: calorimeters for the neutral mesons, vertex detectors for charm, absorbers for charmonium and the upsilons.',
    steps: [
      { t: 'Observe every established particle', n: 32, v: s => TABLE().filter(X => mine(s, X.id)?.obs).length },
      { t: 'Measure the spin of eight of them', n: 8, v: s => TABLE().filter(X => par(s, X.id, 'spin')).length },
      { t: 'Measure ten masses to 0.02 % or better', n: 10, v: s => TABLE().filter(X => par(s, X.id, 'mass')?.rel < 2e-4).length },
    ] },
];
QUESTS.find(q => q.id === 'table').steps[0].n = TABLE().length;
export const questOf = id => QUESTS.find(q => q.id === id);
export const stepState = (st, s) => { if (st.best) { const r = st.r(s); return { done: r !== undefined && r <= st.best, f: r === undefined ? 0 : Math.min(1, st.best / r), txt: r === undefined ? 'open' : `now ${pc(r)}` }; } const v = st.v(s), f = Math.min(1, v / st.n); return { done: v >= st.n, f, txt: st.n === 1 ? (v ? 'done' : 'open') : `${v} of ${st.n}${st.u || ''}` }; };
export const questState = (q, s) => { const st = q.steps.map(x => stepState(x, s)); return { steps: st, done: st.every(x => x.done), f: st.reduce((a, x) => a + x.f, 0) / st.length, n: st.filter(x => x.done).length }; };
export const beamsText = q => q.beams.map(b => beamName(b)).join(', ').replace(/, ([^,]*)$/, ' and $1');
export const endpointOK = f => Math.abs(f.m - SECRET.mu) < Math.max(0.02, 3 * f.e);
