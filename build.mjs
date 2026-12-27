// Packs source/ into the single file index.html that GitHub Pages serves.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const S = 'source/', read = f => readFileSync(S + f, 'utf8');
const bundle = async entry => (await build({ entryPoints: [S + entry], bundle: true, write: false, format: 'iife', minify: true, target: 'es2022', legalComments: 'inline', charset: 'utf8', logLevel: 'error' })).outputFiles[0].text;
// text inside a script element must not contain its closing tag
const safe = t => t.replace(/<\/(script)/gi, '<\\/$1').replaceAll('<!--', '<\\!--');
const cut = (s, a, b, mid) => { const i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i) throw new Error('Marker not found in source/index.html: ' + a); return s.slice(0, i) + mid + s.slice(j); };

const [main, worker] = await Promise.all([bundle('js/main.js'), bundle('js/phys/worker.js')]);
const css = read('style.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(S + f).toString('base64')})`);
let html = read('index.html');
const link = '<link rel="stylesheet" href="style.css">';
if (!html.includes(link)) throw new Error('Style sheet link not found in source/index.html');
html = html.split(link).join(`<style>${css}</style>`);
html = cut(html, '<script>\n// Opened from disk', '</body>', `<script>globalThis.__simWorker=${safe(JSON.stringify(worker))};</script>\n<script>${safe(main)}</script>\n`);
writeFileSync('index.html', html);
console.log(`index.html written, ${Math.round(Buffer.byteLength(html) / 1024)} kB`);
