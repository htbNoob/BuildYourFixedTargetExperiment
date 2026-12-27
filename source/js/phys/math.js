// Random numbers, special functions and small helpers.
export function RNG(seed) {
  let a = (seed >>> 0) || 1, spare = 0, has = false;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = () => { if (has) { has = false; return spare; } let x, y, r; do { x = 2 * u() - 1; y = 2 * u() - 1; r = x * x + y * y; } while (r >= 1 || r === 0); const f = Math.sqrt(-2 * Math.log(r) / r); spare = y * f; has = true; return x * f; };
  const pois = l => { if (l <= 0) return 0; if (l > 40) return Math.max(0, Math.round(l + Math.sqrt(l) * g())); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= u(); } while (p > L); return k - 1; };
  return { u, g, pois, exp: () => -Math.log(1 - u() + 1e-300), int: n => Math.floor(u() * n) };
}
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// normal cdf
export const Phi = x => { if (x > 8) return 1; if (x < -38) return 0; const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989422804 * Math.exp(-x * x / 2); const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; };
// inverse normal (Acklam)
export const iPhi = p => { const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]; if (p <= 0) return -8; if (p >= 1) return 8; let q, r; if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (p > 0.97575) return -iPhi(1 - p); q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); };
// Poisson quantile: monotonic in lambda for a fixed u, so spectra grow and shrink consistently
export const poisQ = (l, u) => { if (l <= 1e-12) return 0; if (l > 60) { const z = iPhi(u); return Math.max(0, Math.round(l + z * Math.sqrt(l) + (z * z - 1) / 6)); } let k = 0, p = Math.exp(-l), s = p; while (u > s && k < 400) { k++; p *= l / k; s += p; } return k; };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// Breit-Wigner convolved with a Gaussian: pseudo-Voigt (Thompson et al.), normalised to unit area
export const voigt = (x, m, s, G) => {
  const fg = 2.354820045 * Math.abs(s), fl = Math.abs(G); if (fg < 1e-9 && fl < 1e-9) return 0;
  const f = Math.pow(fg ** 5 + 2.69269 * fg ** 4 * fl + 2.42843 * fg ** 3 * fl ** 2 + 4.47163 * fg ** 2 * fl ** 3 + 0.07842 * fg * fl ** 4 + fl ** 5, 0.2);
  const r = fl / f, eta = 1.36603 * r - 0.47719 * r * r + 0.11116 * r * r * r, d = x - m;
  const sg = f / 2.354820045; return eta * (f / 2 / Math.PI) / (d * d + f * f / 4) + (1 - eta) * Math.exp(-0.5 * d * d / (sg * sg)) / (sg * 2.506628275);
};
export const gaus = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (Math.abs(s) * 2.506628275);

// Relativistic Breit-Wigner with mass-dependent width (P wave for l = 1), not normalised
export const relBW = (m, M0, G0, thr, l) => { if (m <= thr) return 0; const r = Math.sqrt(Math.max(1e-9, m * m - thr * thr) / Math.max(1e-9, M0 * M0 - thr * thr)), G = G0 * (l ? r * r * r * 2 / (1 + r * r) : r) * M0 / m; return m * m * G / ((m * m - M0 * M0) ** 2 + (M0 * G) ** 2) * Math.exp(-(m - M0) / 1.2); };
