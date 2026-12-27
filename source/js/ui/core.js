// Small helpers shared by all panels.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const UI = { tab: 'hall', stage: null, running: false };
export function toast(t, k = '') { const e = document.createElement('div'); e.className = 'toast ' + k; e.textContent = t; $('#toasts').appendChild(e); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => e.remove(), 3600 + t.length * 28); }
/* data-a="name" on click and data-i="name" on input are routed to handlers[name](element, event) */
export function route(root, H) { root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && root.contains(b) && !b.disabled) H[b.dataset.a]?.(b, e); }); root.addEventListener('input', e => { const b = e.target.closest('[data-i]'); if (b) H[b.dataset.i]?.(b, e); }); root.addEventListener('change', e => { const b = e.target.closest('[data-c]'); if (b) H[b.dataset.c]?.(b, e); }); }
export const paintRange = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min || 1) * 100) + '%');
export const slider = (id, label, v, min, max, step, out, a = 'data-i="sl"') => `<label class="sl" for="${id}"><span>${label}</span><output>${out}</output><input type="range" id="${id}" ${a} data-k="${id}" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${(v - min) / (max - min || 1) * 100}%"></label>`;
let modalDone = null;
export function modal(html, o = {}) { const m = $('#modal'); m.innerHTML = `<div class="card ${o.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${o.noClose ? '' : '<button class="mx" data-m="close" aria-label="Close">×</button>'}${html}</div>`; m.classList.add('on'); return new Promise(r => { modalDone = r; m.dataset.lock = o.noClose ? '1' : ''; m.scrollTop = 0; setTimeout(() => $('.go,.sec', m)?.focus({ preventScroll: true }), 30); }); }
export function closeModal(v) { const m = $('#modal'); if (!m.classList.contains('on')) return; m.classList.remove('on'); m.innerHTML = ''; const d = modalDone; modalDone = null; d?.(v); }
document.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) closeModal(b.dataset.m); else if (e.target.id === 'modal' && !e.target.dataset.lock) closeModal('close'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').classList.contains('on') && !$('#modal').dataset.lock) closeModal('close'); });
