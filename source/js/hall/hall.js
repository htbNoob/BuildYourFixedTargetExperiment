// The target hall: building, beam line, crane, target station, furniture, people.
import { THREE, Kit, MAT, BY, label, tint } from './kit.js';
export const HALL = { x0: -10, x1: 10, z0: -12, z1: 17, y1: 9.6 };
const V3 = THREE.Vector3;

export function buildHall(scene) {
  const { x0, x1, z0, z1, y1 } = HALL, W = x1 - x0, L = z1 - z0, cz = (z0 + z1) / 2, H = {};
  const wall = (w, h, x, y, z, ry, mat = MAT.concrete, k = 0.2) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * k, uv.getY(i) * h * k); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  // floor
  { const g = new THREE.PlaneGeometry(W, L); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W * 0.16, uv.getY(i) * L * 0.16); const f = new THREE.Mesh(g, MAT.floor); f.rotation.x = -Math.PI / 2; f.position.z = cz; f.receiveShadow = true; f.name = 'floor'; scene.add(f); H.floor = f; }
  // floor markings
  { const paint = (w, l, x, z, col, op = 0.85) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, transparent: true, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z); m.receiveShadow = true; scene.add(m); };
    paint(0.08, L - 1, 0, cz, 0xe9ece6, 0.6); for (let z = -11; z < 17; z++) paint(z % 5 ? 0.25 : 0.55, 0.03, 0, z, 0xe9ece6, 0.6);
    for (const x of [-6.4, 7.6]) paint(0.1, L - 1.2, x, cz, 0xf2b100); paint(14, 0.1, 0.6, -11.3, 0xf2b100); paint(14, 0.1, 0.6, 15.2, 0xf2b100);
    for (const [z, t] of [[-10, '−10 m'], [-5, '−5 m'], [5, '5 m'], [10, '10 m'], [15, '15 m']]) { const l = label([t], { w: 256, h: 96, bg: '#79867f', fg: '#eef1ec', align: 'center', size: 64 }); l.material.transparent = true; l.material.opacity = 0.75; l.scale.set(0.7, 0.7, 1); l.rotation.set(-Math.PI / 2, 0, Math.PI / 2); l.position.set(0.62, 0.006, z); scene.add(l); } }
  wall(L, y1, x0, y1 / 2, cz, Math.PI / 2); wall(L, y1, x1, y1 / 2, cz, -Math.PI / 2); wall(W, y1, 0, y1 / 2, z1, Math.PI);
  // beam wall with the entrance hole
  { const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); const h = new THREE.Path(); h.absarc(0, BY, 0.42, 0, Math.PI * 2, true); s.holes.push(h); const g = new THREE.ShapeGeometry(s, 40); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.2, p.getY(i) * 0.2); const m = new THREE.Mesh(g, MAT.concrete); m.position.z = z0; m.receiveShadow = true; scene.add(m); }
  const K = new Kit();
  // shielding wall made of stacked blocks around the penetration
  { const bw = 2.2, bh = 1.3; for (let r = 0; r < 5; r++) for (let c = -2; c <= 2; c++) { const x = c * bw + (r % 2 ? bw / 2 : 0) - (r % 2 ? 0 : 0), y = bh * (r + 0.5); if (r % 2 && c === 2) continue; if (Math.abs(y - BY) < 1.1 && Math.abs(x) < 1.6) continue; const d = 0.7 + ((r * 7 + c * 3 + 20) % 4) * 0.05; K.rbox(bw - 0.03, bh - 0.03, d, MAT.block, x, y, z0 + d / 2, 0.04); if ((r + c) % 2 === 0) { K.cyl(0.03, 0.16, MAT.dark, x - 0.5, y + bh / 2, z0 + d / 2, 'x', 8); K.cyl(0.03, 0.16, MAT.dark, x + 0.5, y + bh / 2, z0 + d / 2, 'x', 8); } }
    // collar plate
    const s = new THREE.Shape(); s.moveTo(-1.62, BY - 1.32); s.lineTo(1.62, BY - 1.32); s.lineTo(1.62, BY + 1.3); s.lineTo(-1.62, BY + 1.3); s.closePath(); const h = new THREE.Path(); h.absarc(0, BY, 0.42, 0, Math.PI * 2, true); s.holes.push(h); K.add(new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false, curveSegments: 40 }), MAT.block, 0, 0, z0);
    K.push(0, BY, z0 + 0.58); K.shell(0.42, 0.62, 0.08, MAT.red); for (let i = 0; i < 12; i++) K.cyl(0.025, 0.05, MAT.chrome, 0.53 * Math.cos(i * Math.PI / 6), 0.53 * Math.sin(i * Math.PI / 6), 0.05, 'z', 8); K.pop();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x5f6662, side: THREE.BackSide, roughness: 0.95 })); t.rotation.x = Math.PI / 2; t.position.set(0, BY, z0 - 0.9); scene.add(t); const e = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), MAT.hole); e.position.set(0, BY, z0 - 2.4); scene.add(e); }
  beamline(K); dump(K, z1);
  // roof, in its own group so that the view from above can hide it
  { const roof = new THREE.Group(), K = new Kit(); scene.add(roof); H.roof = roof; const c = new THREE.Mesh(new THREE.PlaneGeometry(W, L), tint(0x3a423f, 0.1, 0.9)); c.rotation.x = Math.PI / 2; c.position.set(0, y1, cz); roof.add(c); for (let z = z0 + 2; z < z1; z += 4) { K.box(W, 0.5, 0.18, MAT.grey, 0, y1 - 0.26, z); K.box(W, 0.06, 0.42, MAT.grey, 0, y1 - 0.5, z); } for (let z = z0 + 4; z < z1; z += 4) for (const x of [-5.4, 0, 5.4]) { K.box(2.4, 0.08, 0.34, MAT.dark, x, y1 - 0.62, z); K.box(2.2, 0.02, 0.26, MAT.lamp, x, y1 - 0.67, z); } roof.add(K.build()); }
  // crane rails
  for (const x of [x0 + 0.35, x1 - 0.35]) { K.box(0.34, 0.4, L, MAT.yellow, x, 7.6, cz); K.box(0.08, 0.1, L, MAT.steel, x, 7.86, cz); for (let z = z0 + 1; z < z1; z += 4) K.box(0.5, 0.5, 0.3, MAT.grey, x + (x < 0 ? -0.12 : 0.12), 7.2, z); }
  gallery(K, scene); furniture(K, scene); H.static = K.build(); scene.add(H.static);
  H.crane = crane(scene); H.warn = warning(scene); H.people = people(scene); H.target = target(scene); H.beam = beamGlow(scene);
  { const s = label(['Beam entrance', 'No access during beam'], { w: 640, h: 200, bg: '#f2b100', edge: '#15211d', align: 'center', size: 62 }); s.scale.set(1.5, 1.5, 1); s.position.set(3.2, 4.1, z0 + 0.86); scene.add(s); const t = label(['Beam dump'], { w: 512, h: 130, bg: '#f2b100', edge: '#15211d', align: 'center', size: 70 }); t.scale.set(1.3, 1.3, 1); t.rotation.y = Math.PI; t.position.set(0, BY + 1.75, z1 - 1.72); scene.add(t); const r = label(['Electronics area'], { w: 700, h: 120, bg: '#17392f', fg: '#eef1ec', align: 'center', size: 70 }); r.scale.set(2.6, 2.6, 1); r.rotation.y = Math.PI / 2; r.position.set(x0 + 0.03, 2.85, 3); scene.add(r); }
  return H;
}
function beamline(K) {
  const z0 = HALL.z0; K.push(0, BY, 0);
  K.cyl(0.075, 10.9, MAT.steel, 0, 0, -6.75, 'z', 28); for (const z of [-11, -9.95, -8.55, -7.9, -6.55, -5.2, -3.6, -2.1, -1.3]) { K.cyl(0.125, 0.07, MAT.steel, 0, 0, z, 'z', 28); for (let i = 0; i < 8; i++) K.cyl(0.009, 0.1, MAT.dark, 0.105 * Math.cos(i * 0.785), 0.105 * Math.sin(i * 0.785), z, 'z', 6); }
  // quadrupole doublet
  for (const [z, m] of [[-9.25, MAT.red], [-7.2, MAT.blue]]) { K.push(0, 0, z, 0, 0, 0); for (let i = 0; i < 4; i++) { K.push(0, 0, 0, 0, 0, i * Math.PI / 2); K.box(1.0, 0.2, 0.75, m, 0, 0.42, 0); K.push(0, 0, 0, 0, 0, Math.PI / 4); K.box(0.2, 0.3, 0.72, m, 0, 0.28, 0); K.rbox(0.3, 0.12, 0.95, MAT.copper, 0, 0.3, 0, 0.05); K.box(0.34, 0.2, 0.75, m, 0, 0.52, 0); K.pop(); K.pop(); } K.pop(); K.box(0.9, 0.12, 0.8, MAT.grey, 0, -0.6, z); for (const x of [-0.35, 0.35]) K.box(0.12, BY - 0.64, 0.6, MAT.grey, x, -0.64 - (BY - 0.64) / 2, z); }
  // steering magnet, gate valve, ion pump, profile monitor
  K.box(0.34, 0.34, 0.3, MAT.green, 0, 0, -5.8); for (const s of [-1, 1]) K.rbox(0.12, 0.3, 0.42, MAT.copper, s * 0.2, 0, -5.8, 0.04);
  K.cyl(0.05, 0.5, MAT.steel, 0, 0.3, -4.4); K.rbox(0.2, 0.34, 0.12, MAT.steel, 0, 0.1, -4.4, 0.02); K.cyl(0.06, 0.18, MAT.black, 0, 0.62, -4.4); K.cyl(0.05, 0.4, MAT.steel, 0, -0.25, -3); K.rbox(0.34, 0.3, 0.3, MAT.dark, 0, -0.55, -3, 0.02); K.rbox(0.12, 0.24, 0.12, MAT.alu, 0, 0.18, -2.5, 0.01); K.cyl(0.018, 0.4, MAT.chrome, 0, 0.4, -2.5);
  for (const z of [-4.9, -2.8, -1.7]) { K.box(0.1, BY - 0.12, 0.1, MAT.grey, 0, -0.12 - (BY - 0.12) / 2, z); K.box(0.36, 0.04, 0.36, MAT.grey, 0, -BY + 0.02, z); K.box(0.26, 0.05, 0.12, MAT.alu, 0, -0.12, z); }
  K.add(new THREE.CylinderGeometry(0.02, 0.075, 0.2, 28), MAT.steel, 0, 0, -1.2, Math.PI / 2); K.cyl(0.013, 0.98, MAT.alu, 0, 0, -0.62, 'z', 16); K.pop(); void z0;
}
function dump(K, z1) { const z = z1 - 0.85; const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(1.9, 0); s.lineTo(1.9, BY + 1.4); s.lineTo(-1.9, BY + 1.4); s.closePath(); const h = new THREE.Path(); h.moveTo(-0.45, BY - 0.45); h.lineTo(-0.45, BY + 0.45); h.lineTo(0.45, BY + 0.45); h.lineTo(0.45, BY - 0.45); h.closePath(); s.holes.push(h); K.add(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }), MAT.block, 0, 0, z - 0.8); K.box(0.9, 0.9, 0.2, MAT.iron, 0, BY, z + 0.1); K.frame(0.9, 0.9, 0.06, 0.12, MAT.hazard, 0, BY, z - 0.82); }
function gallery(K, scene) { // counting house on the left wall
  const x = HALL.x0, z = 3, w = 13; K.box(2.2, 0.22, w, MAT.grey, x + 1.1, 4.05, z); for (const s of [-1, -0.33, 0.33, 1]) K.box(0.18, 4, 0.18, MAT.grey, x + 2.05, 2, z + s * (w / 2 - 0.3));
  // office box with windows
  K.box(0.12, 3.1, w - 1.4, tint(0xdfe3dc, 0.05, 0.7), x + 0.9, 5.7, z); const n = 7, ww = (w - 2) / n; for (let i = 0; i < n; i++) { const zz = z - (w - 2) / 2 + ww * (i + 0.5); K.box(0.02, 1.35, ww - 0.22, MAT.warm, x + 0.965, 5.75, zz); K.box(0.05, 1.45, 0.07, MAT.dark, x + 0.99, 5.75, zz - ww / 2 + 0.05); K.box(0.05, 0.06, ww, MAT.dark, x + 0.99, 6.46, zz); K.box(0.05, 0.06, ww, MAT.dark, x + 0.99, 5.05, zz); if (i % 2) { K.box(0.03, 0.42, 0.7, MAT.black, x + 0.985, 5.32, zz - 0.2); } if (i % 3 === 1) { K.cyl(0.13, 0.5, MAT.black, x + 0.985, 5.35, zz + 0.45, 'y', 10); K.add(new THREE.SphereGeometry(0.12, 10, 8), MAT.black, x + 0.985, 5.75, zz + 0.45); } }
  for (let i = 0; i <= 13; i++) K.cyl(0.02, 1.05, MAT.yellow, x + 2.14, 4.65, z - w / 2 + 0.1 + i * (w - 0.2) / 13, 'y', 8); for (const y of [4.7, 5.18]) K.cyl(0.024, w, MAT.yellow, x + 2.14, y, z, 'z', 8);
  // stairs
  for (let i = 0; i < 16; i++) K.box(0.95, 0.04, 0.3, MAT.steel, x + 1.6, 0.25 * (i + 1), z - w / 2 - 4.5 + i * 0.28); for (const s of [-0.5, 0.5]) { K.box(0.06, 0.22, 6.2, MAT.yellow, x + 1.6 + s, 2.05, z - w / 2 - 2.35, -0.725); K.tube([[x + 1.6 + s, 1.1, z - w / 2 - 4.6], [x + 1.6 + s, 5.1, z - w / 2 - 0.1]], 0.022, MAT.yellow, 2); }
  // cable tray under the gallery
  K.box(0.5, 0.03, 22, MAT.steel, x + 2.6, 3.7, 2.5); for (const s of [-0.25, 0.25]) K.box(0.03, 0.12, 22, MAT.steel, x + 2.6 + s, 3.74, 2.5); for (let i = 0; i < 6; i++) K.tube([[x + 2.42 + i * 0.07, 3.76, -8], [x + 2.45 + i * 0.065, 3.77, 0], [x + 2.4 + i * 0.075, 3.76, 7], [x + 2.42 + i * 0.07, 3.76, 13]], 0.022, [MAT.black, MAT.orange, MAT.blue, MAT.black, MAT.yellow, MAT.black][i], 20);
  const l = new THREE.PointLight(0xffc27a, 14, 9, 1.8); l.position.set(x + 2.6, 5.8, z); scene.add(l);
}
function furniture(K, scene) {
  const X = HALL.x1 - 0.6; // gas bottles
  for (let i = 0; i < 5; i++) { const z = -9 + i * 0.36; K.cyl(0.12, 1.35, [MAT.grey, MAT.green, MAT.grey, MAT.red, MAT.grey][i], X, 0.68, z, 'y', 18); K.add(new THREE.SphereGeometry(0.12, 16, 8, 0, 7, 0, 1.57), MAT.grey, X, 1.355, z); K.cyl(0.035, 0.14, MAT.gold, X, 1.52, z); } K.box(0.05, 0.05, 2, MAT.dark, X - 0.16, 1.05, -8.3); K.box(0.05, 1.8, 2, MAT.dark, X + 0.2, 0.9, -8.3);
  // helium dewar
  K.cyl(0.42, 1.2, MAT.steel, X - 0.2, 0.95, -5.6, 'y', 32); K.add(new THREE.SphereGeometry(0.42, 32, 10, 0, 7, 0, 1.57), MAT.steel, X - 0.2, 1.55, -5.6); K.cyl(0.07, 0.4, MAT.chrome, X - 0.2, 2.1, -5.6); K.cyl(0.38, 0.12, MAT.dark, X - 0.2, 0.3, -5.6, 'y', 24); K.tube([[X - 0.2, 2.25, -5.6], [X - 0.2, 2.6, -5.5], [X + 0.4, 2.7, -5.3], [X + 0.55, 3.6, -5.2]], 0.045, MAT.steel, 16, 8);
  // tool trolley, ladder, pallet with blocks, extinguishers
  K.rbox(0.75, 0.8, 0.45, MAT.red, X - 0.4, 0.55, 10, 0.03); for (let i = 0; i < 4; i++) K.box(0.02, 0.02, 0.36, MAT.chrome, X - 0.79, 0.3 + i * 0.17, 10); K.box(0.7, 0.04, 0.42, MAT.rubber, X - 0.4, 0.97, 10); K.cyl(0.03, 0.2, MAT.blue, X - 0.5, 1.04, 9.95, 'z'); for (const a of [-0.3, 0.3]) for (const b of [-0.17, 0.17]) K.cyl(0.06, 0.04, MAT.rubber, X - 0.4 + a, 0.07, 10 + b, 'z', 12);
  for (const s of [-0.22, 0.22]) K.box(0.05, 3, 0.05, MAT.alu, X + 0.3, 1.5, 7.6 + s, 0, 0, 0.1); for (let i = 0; i < 9; i++) K.box(0.04, 0.03, 0.42, MAT.alu, X + 0.42 - i * 0.031, 0.3 + i * 0.3, 7.6);
  for (let i = 0; i < 4; i++) K.box(1.2, 0.03, 0.18, MAT.wood, 7.9, 0.16, 12.6 + i * 0.26); for (const z of [12.6, 13, 13.38]) K.box(1.2, 0.12, 0.08, MAT.wood, 7.9, 0.08, z); for (let i = 0; i < 9; i++) K.rbox(0.28, 0.14, 0.2, MAT.iron, 7.55 + (i % 3) * 0.32, 0.25 + Math.floor(i / 3) * 0.15, 12.9 + (i % 2) * 0.05, 0.01);
  for (const z of [-3, 12]) { K.cyl(0.085, 0.5, MAT.red, HALL.x1 - 0.12, 1.1, z, 'y', 16); K.cyl(0.03, 0.12, MAT.black, HALL.x1 - 0.12, 1.4, z); }
  // rolling shield door
  K.box(0.5, 4.4, 4, MAT.block, HALL.x0 + 0.26, 2.2, 14); K.box(0.06, 0.4, 4.2, MAT.hazard, HALL.x0 + 0.54, 0.35, 14); K.box(0.06, 0.3, 4.2, MAT.hazard, HALL.x0 + 0.54, 4.3, 14);
  // low concrete barriers
  for (const z of [-9.6, 15.9]) for (const x of [-4.8, 4.6]) K.rbox(1.8, 0.8, 0.5, MAT.block, x, 0.4, z, 0.05);
  const pl = new THREE.PointLight(0xfff0d8, 10, 8, 1.8); pl.position.set(8, 3.4, -7); scene.add(pl);
}
function crane(scene) {
  const G = new THREE.Group(), K = new Kit(), W = HALL.x1 - HALL.x0 - 0.8; for (const z of [-0.55, 0.55]) { K.box(W, 0.62, 0.26, MAT.yellow, 0, 8.2, z); K.box(W, 0.05, 0.4, MAT.yellow, 0, 8.52, z); } for (const s of [-1, 1]) { K.rbox(0.5, 0.36, 2.4, MAT.yellow, s * (W / 2 + 0.05), 7.98, 0, 0.04); for (const z of [-0.9, 0.9]) K.cyl(0.14, 0.12, MAT.dark, s * (W / 2 + 0.05), 7.93, z, 'x', 18); }
  G.add(K.build()); const tag = label(['10 t'], { w: 256, h: 128, bg: '#f2b100', align: 'center', size: 100 }); tag.position.set(3, 8.2, 0.69); tag.scale.set(0.9, 0.9, 1); G.add(tag);
  const T = new THREE.Group(), K2 = new Kit(); K2.rbox(1.1, 0.3, 1.5, MAT.yellow, 0, 8.7, 0, 0.04); K2.cyl(0.2, 0.9, MAT.dark, 0, 8.72, 0, 'z', 24); K2.rbox(0.4, 0.34, 0.34, MAT.green, 0.42, 9, 0.3, 0.05); T.add(K2.build());
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6), MAT.dark); const rope2 = rope.clone(); T.add(rope, rope2); const K3 = new Kit(); K3.rbox(0.34, 0.42, 0.2, MAT.yellow, 0, 0, 0, 0.04); K3.box(0.36, 0.1, 0.21, MAT.black, 0, 0.05, 0); K3.add(new THREE.TorusGeometry(0.11, 0.032, 10, 20, 4.4), MAT.dark, 0, -0.33, 0, 0, 0, 2.2); const hook = K3.build(); T.add(hook);
  G.add(T); scene.add(G); const c = { G, T, hook, rope, rope2, y: 6.6, set(x, y, z) { G.position.z = z; T.position.x = x; c.y = y; hook.position.y = y; const l = 8.55 - y; for (const [r, s] of [[rope, -0.1], [rope2, 0.1]]) { r.scale.y = l; r.position.set(s, y + l / 2, 0); } } }; c.set(5.5, 6.8, 12); return c;
}
function warning(scene) { const out = []; for (const [x, y, z] of [[HALL.x0 + 0.62, 4.9, 14], [4.6, 5.9, HALL.z0 + 0.9]]) { const g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 20), MAT.dark), m = new THREE.MeshStandardMaterial({ color: 0x7a1408, emissive: 0xff2a10, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.92 }), dome = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.1, 6, 18), m); dome.position.y = 0.14; g.add(base, dome); g.position.set(x, y, z); const sp = new THREE.SpotLight(0xff3018, 0, 14, 0.55, 0.6, 1.2); sp.position.y = 0.15; g.add(sp, sp.target); scene.add(g); out.push({ m, sp, g }); } return { set(on, t) { out.forEach((o, i) => { const a = t * 5 + i * 2; o.m.emissiveIntensity = on ? 2.2 + 1.5 * Math.sin(t * 9) : 0; o.sp.intensity = on ? 60 : 0; o.sp.target.position.set(Math.cos(a) * 3, -0.3, Math.sin(a) * 3); }); } }; }
function people(scene) {
  const mk = (coat, hel, x, z, ry) => { const K = new Kit(), skin = tint(0xc79a7a, 0, 0.7), tr = tint(0x2c3642, 0, 0.8), ct = tint(coat, 0, 0.75), hm = tint(hel, 0.1, 0.35); for (const s of [-0.09, 0.09]) { K.add(new THREE.CapsuleGeometry(0.075, 0.62, 4, 10), tr, s, 0.45, 0); K.rbox(0.11, 0.09, 0.27, MAT.black, s, 0.045, 0.04, 0.03); } K.add(new THREE.CapsuleGeometry(0.17, 0.42, 6, 14), ct, 0, 1.13, 0); K.cyl(0.21, 0.42, ct, 0, 0.82, 0, 'y', 14, 0.18); for (const s of [-1, 1]) { K.add(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), ct, s * 0.24, 1.12, s > 0 ? 0.07 : 0, s > 0 ? -0.5 : 0, 0, s * 0.12); K.add(new THREE.SphereGeometry(0.05, 10, 8), skin, s * 0.27, s > 0 ? 0.92 : 0.86, s > 0 ? 0.2 : 0.0); } K.cyl(0.055, 0.1, skin, 0, 1.47, 0, 'y', 10); K.add(new THREE.SphereGeometry(0.105, 16, 12), skin, 0, 1.59, 0.005); K.add(new THREE.SphereGeometry(0.135, 18, 10, 0, 7, 0, 1.6), hm, 0, 1.62, 0); K.cyl(0.165, 0.015, hm, 0, 1.625, 0.03, 'y', 18); const g = K.build(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g; };
  const l = [mk(0xf0f2ee, 0xf2b100, 5.6, -3.4, -1.9), mk(0x2a5c9c, 0xeceeea, 6.2, -2.7, -2.4), mk(0xd9661f, 0xf2b100, -7.2, 8.6, 1.2)]; return { l, show(v) { l.forEach(p => p.visible = v); }, tick(t) { l.forEach((p, i) => { p.children.forEach(() => 0); p.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.012; p.position.y = Math.abs(Math.sin(t * 0.6 + i)) * 0.006; }); } };
}
function target(scene) {
  const G = new THREE.Group(); G.position.y = BY; scene.add(G); const api = { G, set(id, thick) { G.clear(); const K = new Kit(), t = Math.max(0.004, thick / 100);
    if (id === 'LH2') { K.cyl(0.0135, t, MAT.kapton, 0, 0, 0, 'z', 24); for (const s of [-1, 1]) K.cyl(0.0145, 0.004, MAT.alu, 0, 0, s * t / 2, 'z', 24); }
    else if (id === 'Ag' || id === 'Au' || id === 'Pb') { const m = { Ag: MAT.steel, Au: MAT.gold, Pb: MAT.grey }[id]; for (let i = -5; i <= 5; i++) { K.cyl(0.0055, 0.0006, m, 0, 0, i * 0.0045, 'z', 20); K.shell(0.0055, 0.0095, 0.0009, MAT.carbon, i * 0.0045); } } // a row of thin foils
    else { K.cyl(0.0125, t, { Be: MAT.grey, C: MAT.carbon, Cu: MAT.copper, W: MAT.dark }[id] || MAT.grey, 0, 0, 0, 'z', 24); K.cyl(0.0142, 0.003, MAT.alu, 0, 0, 0, 'z', 24); }
    K.cyl(0.0022, 1.05, MAT.carbon, 0, 0, -0.5, 'z', 6); const g = K.build(false); G.add(g); } }; api.set('LH2', 10); return api;
}
function beamGlow(scene) { // visible beam during a run
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, a: { value: 0 }, c: { value: new THREE.Color(0.55, 0.85, 1) } }, vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float t,a;uniform vec3 c;varying vec2 u;varying vec3 n;varying vec3 v;void main(){float f=pow(abs(dot(n,v)),2.);float w=.55+.45*pow(.5+.5*sin(u.y*90.+t*34.),6.);gl_FragColor=vec4(c*3.*f*w*a,f*a);}' });
  const g = new THREE.CylinderGeometry(0.011, 0.011, 17, 12, 1, true); const b = new THREE.Mesh(g, m); b.rotation.x = Math.PI / 2; b.position.set(0, BY, 7.4); b.visible = false; scene.add(b);
  const u = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 12, 1, true), m); u.rotation.x = Math.PI / 2; u.position.set(0, BY, -0.65); u.visible = false; scene.add(u);
  return { set(v, col) { b.visible = u.visible = v > 0; m.uniforms.a.value = v; if (col) m.uniforms.c.value.set(...col); }, tick(t) { m.uniforms.t.value = t; } };
}
void V3;
