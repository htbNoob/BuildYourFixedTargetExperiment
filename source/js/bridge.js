// Calls into the simulation: a module worker when the browser allows it, otherwise inline.
let w = null, n = 0, mode = null; const wait = new Map();
const start = () => mode || (mode = new Promise(res => { let done = false; const inline = async () => { if (done) return; done = true; w = null; const m = await import('./phys/api.js'); res({ post: msg => setTimeout(async () => settle(await m.handle(msg)), 20) }); };
  try { w = globalThis.__simWorker ? new Worker(URL.createObjectURL(new Blob([globalThis.__simWorker], { type: 'text/javascript' }))) : new Worker(new URL('./phys/worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (e.data.ready) { if (!done) { done = true; res({ post: msg => w.postMessage(msg) }); } return; } settle(e.data); }; w.onerror = e => { e.preventDefault?.(); inline(); }; setTimeout(inline, 9000); } catch { inline(); } }));
const settle = r => { const p = wait.get(r.id); if (!p) return; wait.delete(r.id); r.err ? p[1](new Error(r.err)) : p[0](r.ok); };
export async function call(fn, a) { const s = await start(), id = ++n; return new Promise((ok, bad) => { wait.set(id, [ok, bad]); s.post({ id, fn, a }); }); }
