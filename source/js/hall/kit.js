// Modelling kit: procedural textures, shared materials, and a builder that merges parts per material.
import * as THREE from '../../vendor/three.module.min.js';
import { mergeGeometries } from '../../vendor/a/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../../vendor/a/geometries/RoundedBoxGeometry.js';
export { THREE };
export const BY = 2.6; // beam height above the floor (m)

/* ---------- textures ---------- */
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function noiseField(n, oct) { // tiling value noise
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0, g = 4; o < oct; o++, g *= 2, amp *= 0.55) { const v = new Float32Array(g * g); for (let i = 0; i < v.length; i++) v[i] = rnd(); tot += amp;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x / n * g, fy = y / n * g, x0 = fx | 0, y0 = fy | 0; let tx = fx - x0, ty = fy - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty); const x1 = (x0 + 1) % g, y1 = (y0 + 1) % g; out[y * n + x] += amp * ((v[y0 * g + x0] * (1 - tx) + v[y0 * g + x1] * tx) * (1 - ty) + (v[y1 * g + x0] * (1 - tx) + v[y1 * g + x1] * tx) * ty); } }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
const tex = (c, rx = 1, ry = rx, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const paintNoise = (g, w, h, nf, base, amp) => { const im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const k = (nf[i] - 0.5) * amp; im.data[i * 4] = base[0] + k; im.data[i * 4 + 1] = base[1] + k; im.data[i * 4 + 2] = base[2] + k * 0.95; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); };
export function makeTextures() {
  const N = 512, n1 = noiseField(N, 7), n2 = noiseField(N, 5), T = {};
  // cast concrete, one tile = 5 m, 2.5 m formwork panels
  const seams = (g, s, a) => { g.strokeStyle = `rgba(20,24,22,${a})`; g.lineWidth = s; g.beginPath(); for (const p of [0, 0.5]) { g.moveTo(0, p * N + 1); g.lineTo(N, p * N + 1); g.moveTo(p * N + 1, 0); g.lineTo(p * N + 1, N); } g.stroke(); };
  const holes = (g, a) => { g.fillStyle = `rgba(16,20,18,${a})`; for (const x of [0.12, 0.38, 0.62, 0.88]) for (const y of [0.13, 0.37, 0.63, 0.87]) { g.beginPath(); g.arc(x * N, y * N, 4, 0, 7); g.fill(); } };
  T.concrete = tex(cv(N, N, (g, w, h) => { paintNoise(g, w, h, n1, [176, 178, 172], 62); g.globalAlpha = 0.10; for (let i = 0; i < 26; i++) { const x = rnd() * w, l = 60 + rnd() * 260; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, '#2b2f2a'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(x, rnd() * h * 0.5, 2 + rnd() * 10, l); } g.globalAlpha = 1; seams(g, 3, 0.45); holes(g, 0.6); }));
  T.concreteBump = tex(cv(N, N, (g, w, h) => { paintNoise(g, w, h, n1, [150, 150, 150], 70); seams(g, 4, 0.8); holes(g, 0.9); }), 1, 1, false);
  T.floor = tex(cv(N, N, (g, w, h) => { paintNoise(g, w, h, n2, [122, 134, 126], 26); g.globalAlpha = 0.09; g.strokeStyle = '#1b211e'; for (let i = 0; i < 40; i++) { g.lineWidth = 0.6 + rnd() * 1.6; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 160 - 80, y + rnd() * 160 - 80, x + rnd() * 260 - 130, y + rnd() * 260 - 130); g.stroke(); } g.globalAlpha = 1; }));
  T.floorRough = tex(cv(N, N, (g, w, h) => { paintNoise(g, w, h, n1, [108, 108, 108], 110); }), 1, 1, false);
  T.brushed = tex(cv(256, 256, (g, w, h) => { g.fillStyle = '#b9bdbd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,66,66'},${0.03 + rnd() * 0.06})`; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd() * 2 - 1); g.stroke(); } }));
  T.hazard = tex(cv(128, 128, (g, w, h) => { g.fillStyle = '#f0b400'; g.fillRect(0, 0, w, h); g.fillStyle = '#191c1a'; for (const o of [-64, 0, 64, 128]) { g.beginPath(); g.moveTo(o, h); g.lineTo(o + 32, h); g.lineTo(o + 32 + 128, 0); g.lineTo(o + 128, 0); g.fill(); } }));
  T.pcb = tex(cv(256, 256, (g, w, h) => { g.fillStyle = '#1d4e9a'; g.fillStyle = '#25386f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,205,240,.32)'; g.lineWidth = 1; for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } g.strokeStyle = '#d9b45a'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#c99c3c'; for (let i = 6; i < w; i += 14) g.fillRect(i, h - 14, 7, 8); }));
  T.wires = tex(cv(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(235,220,170,.85)'; for (let i = 2; i < w; i += 8) { g.lineWidth = 0.9; g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } }));
  T.scint = null;
  return T;
}
/* ---------- materials ---------- */
export let MAT = {};
export function makeMaterials(T) {
  const S = (color, metalness, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
  MAT = {
    concrete: S(0xdcddd6, 0, 0.92, { map: T.concrete, bumpMap: T.concreteBump, bumpScale: 1.2 }),
    block: S(0xc2c2b8, 0, 0.9, { map: T.concrete, bumpMap: T.concreteBump, bumpScale: 1.6 }),
    floor: S(0xe0e6e0, 0.04, 0.66, { map: T.floor, roughnessMap: T.floorRough }),
    steel: S(0xc3c8c8, 0.9, 0.34, { map: T.brushed }), dark: S(0x2b302f, 0.6, 0.55), black: S(0x141716, 0.2, 0.6), alu: S(0xd8dcdc, 0.85, 0.42), chrome: S(0xe8ecec, 1, 0.14),
    yellow: S(0xf2b100, 0.15, 0.45), red: S(0xb8321f, 0.15, 0.42), blue: S(0x2a5c9c, 0.2, 0.42), green: S(0x35685a, 0.15, 0.5), white: S(0xeceeea, 0.05, 0.5), grey: S(0x8c9692, 0.25, 0.55), orange: S(0xd9661f, 0.1, 0.5),
    copper: S(0xc77a45, 0.95, 0.3), gold: S(0xd9ab4f, 0.95, 0.28), hazard: S(0xffffff, 0.05, 0.6, { map: T.hazard }), iron: S(0x7a3f2f, 0.35, 0.7), rubber: S(0x1c1f1e, 0, 0.9), wood: S(0xb48a58, 0, 0.8), kapton: S(0xc8862e, 0.4, 0.35), carbon: S(0x202425, 0.35, 0.4),
    pcb: S(0xffffff, 0.45, 0.25, { map: T.pcb }), glass: new THREE.MeshStandardMaterial({ color: 0xcfe3e6, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false }),
    wires: new THREE.MeshStandardMaterial({ map: T.wires, color: 0xfff2c8, transparent: true, opacity: 0.55, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false }),
    mylar: new THREE.MeshStandardMaterial({ color: 0xd8d2bd, metalness: 0.7, roughness: 0.25, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.5, 2.35) }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.92, 0.52) }), ledG: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.4, 0.9) }), ledR: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.25, 0.15) }), hole: new THREE.MeshBasicMaterial({ color: 0x050706 }),
  };
  for (const k in MAT) MAT[k].name = k; return MAT;
}
export const tint = (() => { const c = {}; return (hex, metalness = 0.1, roughness = 0.45, o = {}) => { const k = hex + '_' + metalness + '_' + roughness + JSON.stringify(o); return c[k] || (c[k] = Object.assign(new THREE.MeshStandardMaterial({ color: hex, metalness, roughness, ...o }), { name: 't' + k })); }; })();
/* ---------- builder ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export class Kit {
  constructor() { this.b = new Map(); this.stack = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.stack.push(this.top.clone().multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s))); return this; }
  pop() { this.stack.pop(); return this; }
  get top() { return this.stack[this.stack.length - 1]; }
  add(g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed(); g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); g.applyMatrix4(this.top);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (mat.map && !mat.userData.keepUV) planarUV(g, mat.name === 'concrete' || mat.name === 'block' || mat.name === 'floor' ? 0.2 : mat.name === 'hazard' ? 2.2 : mat.name === 'pcb' ? 10 : mat.name === 'wires' ? 1.2 : 1);
    if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(g); return this;
  }
  box(w, h, d, mat, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
  rbox(w, h, d, mat, x, y, z, r = 0.02, rx, ry, rz) { return this.add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z, rx, ry, rz); }
  cyl(r, l, mat, x, y, z, axis = 'y', seg = 20, r2 = r, open = false) { return this.add(new THREE.CylinderGeometry(r2, r, l, seg, 1, open), mat, x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0); }
  shell(r1, r2, l, mat, z = 0, seg = 48) { // hollow cylinder along z
    const s = new THREE.Shape(); s.absarc(0, 0, r2, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, r1, 0, Math.PI * 2, true); s.holes.push(h); return this.add(new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: seg }), mat, 0, 0, z - l / 2); }
  frame(w, h, t, b, mat, x = 0, y = 0, z = 0) { const W = w / 2 + b / 2, H = h / 2 + b / 2; this.box(w + 2 * b, b, t, mat, x, y + H, z); this.box(w + 2 * b, b, t, mat, x, y - H, z); this.box(b, h, t, mat, x - W, y, z); return this.box(b, h, t, mat, x + W, y, z); }
  tube(pts, r, mat, seg = 24, rs = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), seg, r, rs), mat); }
  build(shadow = true) { const G = new THREE.Group(); for (const [mat, l] of this.b) { const g = l.length > 1 ? mergeGeometries(l, false) : l[0]; const m = new THREE.Mesh(g, mat); m.castShadow = shadow && !mat.transparent && !(mat.isMeshBasicMaterial); m.receiveShadow = !mat.isMeshBasicMaterial; if (mat.transparent) m.renderOrder = 2; G.add(m); } return G; }
}
function planarUV(g, k) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); } uv[i * 2] = u * k; uv[i * 2 + 1] = v * k; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
export function label(lines, o = {}) { // small printed plate as a texture
  const W = o.w || 512, H = o.h || 160, c = cv(W, H, g => { g.fillStyle = o.bg || '#f3f5f2'; g.fillRect(0, 0, W, H); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); } g.fillStyle = o.fg || '#15211d'; g.textAlign = o.align || 'left'; g.textBaseline = 'middle'; lines.forEach((t, i) => { g.font = `${i ? 500 : 700} ${o.size || 54}px "Barlow Semi Condensed", "Arial Narrow", Arial, sans-serif`; g.fillText(t, o.align === 'center' ? W / 2 : 24, H * (i + 0.5) / lines.length); }); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: o.glow || 0x000000, emissiveMap: o.glow ? t : null })); return m;
}
