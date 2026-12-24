import { hasAdminPassword, isAdmin } from '../auth.js';
import { clientDictionary, resolveLang, t } from './i18n.js';

const ICONS = {
	bolt: '<path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z"/>',
	sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
	moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
	search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
	copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
	check: '<path d="M20 6 9 17l-5-5"/>',
	book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
	sliders: '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6"/>',
	wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 12h.01"/>',
	sparkles: '<path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9L12 3z"/><path d="M5 3v4M3 5h4M19 17v4m-2-2h4"/>',
	gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
	layers: '<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
	shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
	activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
	users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
	key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
	settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
	refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
	logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5m5 5H9"/>',
	lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
	plus: '<path d="M12 5v14M5 12h14"/>',
	trash: '<path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
	power: '<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/>',
	external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
	terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
	cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M20 9h3m-3 6h3M1 9h3m-3 6h3"/>',
	database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
	globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
	code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
};

function icon(name, className = 'h-4 w-4') {
	return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

const BASE_CSS = `
html[data-theme="violet"]{color-scheme:light;--p:54.134% 0.2466 293.01;--pc:100% 0 0;--s:70.897% 0.1592 293.54;--sc:22.088% 0.0663 297.89;--a:81.116% 0.1013 293.57;--ac:22.088% 0.0663 297.89;--n:27.808% 0.0296 256.85;--nc:98.463% 0.0017 247.84;--b1:100% 0 0;--b2:96.914% 0.0161 293.76;--b3:94.335% 0.0284 294.59;--bc:27.808% 0.0296 256.85;--in:62.308% 0.188 259.81;--inc:100% 0 0;--su:69.587% 0.1491 162.48;--suc:100% 0 0;--wa:76.859% 0.1647 70.08;--wac:22.088% 0.0663 297.89;--er:63.683% 0.2078 25.33;--erc:100% 0 0;--rounded-box:1rem;--rounded-btn:.625rem;--rounded-badge:1.9rem;--animation-btn:.2s;--animation-input:.2s;--btn-focus-scale:.97;--border-btn:1px}
html[data-theme="violet-dark"]{color-scheme:dark;--p:60.563% 0.2189 292.72;--pc:100% 0 0;--s:70.897% 0.1592 293.54;--sc:22.088% 0.0663 297.89;--a:81.116% 0.1013 293.57;--ac:22.088% 0.0663 297.89;--n:37.293% 0.0306 259.73;--nc:98.463% 0.0017 247.84;--b1:16.486% 0.0429 291.98;--b2:20.891% 0.0662 292.95;--b3:27.701% 0.0768 292.45;--bc:93.092% 0.0367 294.17;--in:71.374% 0.1434 254.62;--inc:16.486% 0.0429 291.98;--su:77.294% 0.1535 163.22;--suc:16.486% 0.0429 291.98;--wa:83.686% 0.1644 84.43;--wac:22.088% 0.0663 297.89;--er:71.063% 0.1661 22.22;--erc:22.088% 0.0663 297.89;--rounded-box:1rem;--rounded-btn:.625rem;--rounded-badge:1.9rem;--animation-btn:.2s;--animation-input:.2s;--btn-focus-scale:.97;--border-btn:1px}
body{font-family:'Inter',ui-sans-serif,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
.wrap{max-width:1200px;margin-left:auto;margin-right:auto;padding-left:1.5rem;padding-right:1.5rem}
.hero-grid-bg{background-image:linear-gradient(oklch(var(--bc)/.07) 1px,transparent 1px),linear-gradient(90deg,oklch(var(--bc)/.07) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse 70% 65% at 50% 35%,#000 25%,transparent 78%);-webkit-mask-image:radial-gradient(ellipse 70% 65% at 50% 35%,#000 25%,transparent 78%)}
.theme-icon-dark{display:none}
html[data-theme="violet-dark"] .theme-icon-light{display:none}
html[data-theme="violet-dark"] .theme-icon-dark{display:inline-flex}
.fade-up{animation:fadeUp .5s cubic-bezier(.22,1,.36,1) both}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes popIn{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
.pop-in{animation:popIn .25s cubic-bezier(.22,1,.36,1) both}
.tab-panel{display:none}
.tab-panel.active{display:block;animation:fadeUp .35s cubic-bezier(.22,1,.36,1) both}
.nav-item.active{background:oklch(var(--p)/.12);color:oklch(var(--p));font-weight:600;box-shadow:inset 3px 0 0 oklch(var(--p))}
.progress{transition:all .5s cubic-bezier(.22,1,.36,1)}
tr.model-row{cursor:pointer;transition:background-color .15s ease}
tr.model-row:hover{background:oklch(var(--p)/.07)}
tr.model-row:focus-visible{outline:2px solid oklch(var(--p));outline-offset:-2px}
.card-lift{transition:transform .2s ease,box-shadow .2s ease}
.card-lift:hover{transform:translateY(-3px);box-shadow:0 18px 40px -18px oklch(var(--p)/.35)}
.alert-slot{display:none}
.alert-slot.show{display:flex}
.tiny{font-size:.78rem;color:oklch(var(--bc)/.6)}
.docs{max-width:56rem;padding-top:2.5rem;padding-bottom:5rem;line-height:1.75}
.docs h1{font-size:2.1rem;font-weight:800;letter-spacing:-.02em;margin:0 0 .75rem;color:oklch(var(--bc))}
.docs h2{font-size:1.35rem;font-weight:700;margin:2rem 0 .6rem;padding-bottom:.35rem;border-bottom:1px solid oklch(var(--b3))}
.docs h3{font-size:1.05rem;font-weight:650;margin:1.25rem 0 .45rem}
.docs p,.docs li{color:oklch(var(--bc)/.72);font-size:.95rem}
.docs strong{color:oklch(var(--bc))}
.docs a{color:oklch(var(--p));text-decoration:underline;text-underline-offset:3px}
.docs code{background:oklch(var(--b2));border:1px solid oklch(var(--b3));border-radius:.375rem;padding:.1rem .35rem;font-size:.82rem;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.docs pre{background:oklch(var(--b2));border:1px solid oklch(var(--b3));border-radius:.75rem;padding:1rem;overflow:auto;font-size:.82rem;line-height:1.6}
.docs pre code{background:none;border:0;padding:0}
.docs .table-scroll{overflow-x:auto;border:1px solid oklch(var(--b3));border-radius:.75rem;margin:1rem 0;background:oklch(var(--b1))}
.docs table{width:100%;border-collapse:collapse;font-size:.86rem}
.docs th{text-align:left;padding:.6rem .75rem;background:oklch(var(--b2));font-weight:650;border-bottom:1px solid oklch(var(--b3))}
.docs td{padding:.6rem .75rem;border-bottom:1px solid oklch(var(--b3));vertical-align:top}
.docs tr:last-child td{border-bottom:0}
.docs .callout{border-left:3px solid oklch(var(--p));background:oklch(var(--b2));padding:.85rem 1rem;border-radius:0 .6rem .6rem 0;margin:1.1rem 0}
.docs ul,.docs ol{padding-left:1.25rem}
::selection{background:oklch(var(--p)/.25)}
*{scrollbar-width:thin;scrollbar-color:oklch(var(--bc)/.22) transparent}
::-webkit-scrollbar{width:8px;height:8px}
::-webkit-scrollbar-thumb{background:oklch(var(--bc)/.2);border-radius:999px}
::-webkit-scrollbar-thumb:hover{background:oklch(var(--p)/.45)}
:focus-visible{outline:2px solid oklch(var(--p)/.55);outline-offset:2px}
@keyframes drift{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(26px,-20px,0) scale(1.07)}}
.orb{position:absolute;border-radius:9999px;filter:blur(64px);pointer-events:none;will-change:transform}
.orb-a{animation:drift 18s ease-in-out infinite}
.orb-b{animation:drift 22s ease-in-out infinite reverse}
.text-gradient{background-image:linear-gradient(135deg,oklch(var(--bc)) 32%,oklch(var(--p)) 105%);-webkit-background-clip:text;background-clip:text;color:transparent}
.table-shell{overflow:auto;max-height:min(70vh,760px)}
.table-shell thead th{position:sticky;top:0;z-index:2;background:oklch(var(--b2));box-shadow:inset 0 -1px 0 oklch(var(--b3))}
.model-avatar{display:grid;place-items:center;width:2rem;height:2rem;flex:none;border-radius:.6rem;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;background:linear-gradient(135deg,oklch(var(--p)/.18),oklch(var(--s)/.16));color:oklch(var(--p));border:1px solid oklch(var(--p)/.2)}
.card-sheen{position:relative;overflow:hidden}
.card-sheen::before{content:"";position:absolute;inset:0;background:linear-gradient(140deg,oklch(var(--p)/.09),transparent 45%);pointer-events:none}
.nav-item{transition:background .18s ease,color .18s ease,box-shadow .18s ease}
.nav-item:hover{background:oklch(var(--p)/.08);color:oklch(var(--bc))}
.nav-item.active{background:linear-gradient(90deg,oklch(var(--p)/.16),oklch(var(--p)/.02));color:oklch(var(--p));font-weight:600;box-shadow:inset 3px 0 0 oklch(var(--p))}
.history-bar{transition:height .6s cubic-bezier(.22,1,.36,1),filter .2s ease}
.history-bar:hover{filter:brightness(1.15)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.001ms!important;transition-duration:.001ms!important;scroll-behavior:auto!important}}
`;

const CLIENT_HELPERS = `
const $=(s,r=document)=>r.querySelector(s);const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=(v)=>String(v??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=window.__I18N__||{};
const T=(k,v={})=>String(I[k]??k).replace(/\\{(\\w+)\\}/g,(_,n)=>v[n]==null?'':String(v[n]));
const ICON=Object.assign({}, window.__ICONS__||{}, {
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 trash:'<path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
 power:'<path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/>',
 external:'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14 21 3"/>',
 refresh:'<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>'
});
const icon=(name,cls)=>'<svg class="'+(cls||'h-4 w-4')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON[name]||'')+'</svg>';
async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{'Content-Type':'application/json',...(opt.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||d.error||('HTTP '+r.status));return d}
function nf(n){return Number(n||0).toLocaleString(window.__LANG__==='zh'?'zh-CN':'en-US')}
function money(v){return Number(v)<0.01?'$'+Number(v).toFixed(4):'$'+Number(v).toFixed(3)}
function copyText(text){return navigator.clipboard.writeText(text)}
function taskLabel(t){return T('task.'+t)}
function caps(m){const c=m.capabilities||{};return [c.reasoning&&T('cap.reasoning'),c.function_calling&&T('cap.tools'),c.vision&&T('cap.vision'),(c.audio_input||c.audio_output)&&T('cap.voice'),c.audio_input&&T('cap.audio_in'),c.audio_output&&T('cap.audio_out'),(c.decision||m.task==='text-classification'||m.task==='image-classification')&&T('cap.decision'),(c.embedding||m.task==='text-embeddings'||m.task==='multimodal-embeddings')&&T('cap.embedding'),(c.image_generation||m.task==='text-to-image')&&T('cap.image_generation'),(c.transcription||m.task==='automatic-speech-recognition')&&T('cap.transcription'),(c.speech_synthesis||m.task==='text-to-speech')&&T('cap.speech_synthesis'),c.structured_output&&T('cap.json'),c.streaming&&T('cap.streaming')].filter((v,i,a)=>v&&a.indexOf(v)===i)}
function capBadge(x){return '<span class="badge badge-xs whitespace-nowrap border-primary/20 bg-primary/10 font-medium text-primary">'+esc(x)+'</span>'}
function tierOf(m){return m.performance?.tier||'C'}
function tierBadge(t){const map={S:'badge-primary',A:'badge-secondary',B:'badge-accent',C:'badge-ghost',D:'badge-outline'};return '<span class="badge '+(map[t]||'badge-ghost')+' badge-sm font-mono font-bold">'+esc(t)+'</span>'}
function priceOf(m){const t=m.pricing?.tokens||{};if(t.input_usd_per_million!=null||t.output_usd_per_million!=null){const i=t.input_usd_per_million!=null?money(t.input_usd_per_million):'—';const o=t.output_usd_per_million!=null?money(t.output_usd_per_million):'—';return i+' / '+o+' /M'}return m.pricing?.display||'—'}
function priceKind(k){const key='price.'+k;return I[key]?T(key):k}
function toast(msg,ok=true){const box=$('#toasts');if(!box)return;const el=document.createElement('div');el.className='alert '+(ok?'alert-success':'alert-error')+' shadow-lg pop-in text-sm';el.innerHTML='<span>'+esc(msg)+'</span>';box.appendChild(el);setTimeout(()=>{el.style.opacity='0';el.style.transition='opacity .3s';setTimeout(()=>el.remove(),320)},3200)}
function setMsg(el,text,ok=true){if(!el)return;el.textContent=text;el.className='alert alert-slot show '+(ok?'alert-success':'alert-error')+' text-sm'}
function toggleTheme(){const d=document.documentElement;const dark=d.getAttribute('data-theme')==='violet-dark';const next=dark?'violet':'violet-dark';d.setAttribute('data-theme',next);d.classList.toggle('dark',!dark);try{localStorage.setItem('theme',next)}catch(e){}}
document.addEventListener('click',(e)=>{if(e.target.closest('[data-theme-toggle]'))toggleTheme()});
`;

function escapeAttr(value) {
	return String(value || '').replace(/[&<>"']/g, (char) => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
	}[char]));
}

function shell({ title, description = '', body, script = '', authenticated = null, lang = 'zh' }) {
	const dictionary = JSON.stringify(clientDictionary(lang)).replace(/</g, '\\u003c');
	const authScript = authenticated === null ? '' : `window.__AUTHENTICATED__=${authenticated ? 'true' : 'false'};`;
	return `<!doctype html><html lang="${lang === 'zh' ? 'zh-CN' : 'en'}" data-theme="violet"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeAttr(title)}</title><meta name="description" content="${escapeAttr(description)}">
<script src="https://cdn.tailwindcss.com?plugins=typography"></script>
<link href="https://cdn.jsdelivr.net/npm/daisyui@4.12.10/dist/full.min.css" rel="stylesheet" type="text/css" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<script>(function(){var d=document.documentElement;var t='violet';try{var s=localStorage.getItem('theme');if(s==='violet-dark'||s==='dark')t='violet-dark';}catch(e){}d.setAttribute('data-theme',t);d.classList.toggle('dark',t==='violet-dark');})();</script>
<style>${BASE_CSS}</style></head><body class="min-h-screen bg-base-200 text-base-content antialiased">${body}
<div id="toasts" class="toast toast-end z-[60]"></div>
<script>window.__LANG__=${JSON.stringify(lang)};window.__I18N__=${dictionary};window.__ICONS__=${JSON.stringify(ICONS).replace(/</g, '\\u003c')};${authScript}</script>
<script>${CLIENT_HELPERS}${script}</script></body></html>`;
}

function nav(lang, { status = false } = {}) {
	return `<header class="sticky top-0 z-40 border-b border-base-300/70 bg-base-100/80 backdrop-blur-xl">
<div class="wrap flex h-16 items-center gap-2 sm:gap-3">
<a class="flex items-center gap-2.5 text-[15px] font-bold tracking-tight" href="/?lang=${lang}">
<span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/25">${icon('bolt', 'h-5 w-5')}</span>
<span class="hidden sm:inline">${t(lang, 'brand.name')}</span>
</a>
${status ? `<span class="badge badge-outline hidden gap-2 border-base-300 bg-base-100/60 py-3 text-[11px] font-medium text-base-content/70 md:inline-flex"><span id="health-dot" class="h-2 w-2 rounded-full bg-success shadow-[0_0_0_3px_oklch(var(--su)/.2)]"></span><span id="health-text">${t(lang, 'nav.status.checking')}</span></span>` : ''}
<span class="flex-1"></span>
<a class="btn btn-ghost btn-sm hidden sm:inline-flex" href="/docs/api?lang=${lang}">${t(lang, 'nav.docs')}</a>
<button class="btn btn-ghost btn-sm btn-square" data-theme-toggle aria-label="${t(lang, 'nav.theme')}" title="${t(lang, 'nav.theme')}">
<span class="theme-icon-light">${icon('moon', 'h-[18px] w-[18px]')}</span>
<span class="theme-icon-dark">${icon('sun', 'h-[18px] w-[18px]')}</span>
</button>
<div class="join" role="group" aria-label="Language">
<a href="?lang=zh" hreflang="zh" class="join-item btn btn-xs ${lang === 'zh' ? 'btn-active' : 'btn-ghost'}">${t(lang, 'nav.lang.zh')}</a>
<a href="?lang=en" hreflang="en" class="join-item btn btn-xs ${lang === 'en' ? 'btn-active' : 'btn-ghost'}">${t(lang, 'nav.lang.en')}</a>
</div>
<a class="btn btn-primary btn-sm gap-1.5 shadow-md shadow-primary/20" href="/admin?lang=${lang}">${icon('sliders', 'h-4 w-4')}<span class="hidden sm:inline">${t(lang, 'nav.admin')}</span></a>
</div></header>`;
}

const LANDING_SCRIPT = `
const state={models:[],meta:{},caps:new Set()};
const CAP_KEYS=[['reasoning','reasoning'],['function_calling','function_calling'],['vision','vision'],['audio','audio_input'],['decision','decision'],['embedding','embedding'],['image_generation','image_generation'],['transcription','transcription'],['speech_synthesis','speech_synthesis'],['structured_output','structured_output'],['streaming','streaming']];
const CAP_LABEL={reasoning:'cap.reasoning',function_calling:'cap.tools',vision:'cap.vision',audio:'cap.voice',decision:'cap.decision',embedding:'cap.embedding',image_generation:'cap.image_generation',transcription:'cap.transcription',speech_synthesis:'cap.speech_synthesis',structured_output:'cap.json',streaming:'cap.streaming'};
function hasCap(m,key){const c=m.capabilities||{};if(key==='audio')return !!(c.audio_input||c.audio_output||m.task==='automatic-speech-recognition'||m.task==='text-to-speech');if(key==='decision')return !!(c.decision||m.task==='text-classification'||m.task==='image-classification');if(key==='embedding')return !!(c.embedding||m.task==='text-embeddings'||m.task==='multimodal-embeddings');if(key==='image_generation')return !!(c.image_generation||m.task==='text-to-image');if(key==='transcription')return !!(c.transcription||m.task==='automatic-speech-recognition');if(key==='speech_synthesis')return !!(c.speech_synthesis||m.task==='text-to-speech');return !!c[key]}
async function load(){
  try{
    const [cat,stats]=await Promise.all([api('/api/catalog?include_paid=0'),api('/api/stats').catch(()=>({}))]);
    state.models=cat.data||[];state.meta=cat.meta||{};
    $('#health-text').textContent=state.meta.stale?T('nav.status.cached'):T('nav.status.live');
    $('#health-dot').className='h-2 w-2 rounded-full '+(state.meta.stale?'bg-warning':'bg-success');
    $('#stat-models').textContent=nf(state.meta.free_models??state.models.length);
    $('#stat-neurons').textContent=nf(state.meta.free_daily_neurons||10000);
    $('#stat-accounts').textContent=nf(stats.total_accounts||0);
    const pct=Number(stats.usage_percentage)||0;
    $('#stat-usage').textContent=pct.toFixed(pct>=10?0:1)+'%';
    $('#usage-fill').value=Math.min(100,pct);
    const daily=Number(stats.free_daily_neurons)||10000;
    const total=daily*(Number(stats.total_accounts)||0);
    $('#stat-remaining').textContent=total?nf(Math.max(0,Math.round(total*(1-pct/100)))):'—';
    $('#stat-backend').textContent=stats.quota_backend||'—';
    const authors=Object.keys(state.meta.authors||{}).length;
    $('#coverage').textContent=T('landing.coverage',{free:state.meta.free_models??state.models.length,partners:state.meta.partner_models??0,authors});
    const tasks=[...new Set(state.models.map(m=>m.task))].sort();
    $('#task-filter').innerHTML='<option value="">'+esc(T('common.allTasks'))+'</option>'+tasks.map(t=>'<option value="'+esc(t)+'">'+esc(taskLabel(t))+'</option>').join('');
    renderChips();
    render();
  }catch(e){
    $('#health-text').textContent=T('nav.status.offline');
    $('#health-dot').className='h-2 w-2 rounded-full bg-error';
    const el=$('#error');if(el){el.textContent=e.message;el.className='alert alert-error mt-4 text-sm'}
  }
}
function renderChips(){
  const box=$('#cap-chips');if(!box)return;
  box.innerHTML=CAP_KEYS.map(([key])=>{const active=state.caps.has(key);return '<button type="button" data-cap="'+key+'" class="btn btn-xs rounded-full '+(active?'btn-primary shadow-sm shadow-primary/25':'btn-outline border-base-300 bg-base-100')+'">'+esc(T(CAP_LABEL[key]))+'</button>'}).join('')+(state.caps.size?'<button type="button" class="btn btn-ghost btn-xs rounded-full gap-1 text-base-content/60" onclick="clearFilters()">'+icon('close','h-3 w-3')+esc(T('landing.clearFilters'))+'</button>':'');
}
function clearFilters(){state.caps.clear();$('#search').value='';$('#task-filter').value='';renderChips();render()}
function render(){
  const q=($('#search').value||'').toLowerCase();const task=$('#task-filter').value;
  let rows=state.models.filter(m=>(!task||m.task===task)&&(!q||(m.id+' '+m.name+' '+m.description).toLowerCase().includes(q))&&([...state.caps].every(c=>hasCap(m,c))));
  const sort=$('#sort').value;
  const cmp={performance:(a,b)=>(b.performance?.score||0)-(a.performance?.score||0),price:(a,b)=>{const av=a.pricing?.tokens?.output_usd_per_million??a.pricing?.items?.[0]?.usd??Infinity;const bv=b.pricing?.tokens?.output_usd_per_million??b.pricing?.items?.[0]?.usd??Infinity;return av-bv},context:(a,b)=>(b.context_window||0)-(a.context_window||0),name:(a,b)=>a.name.localeCompare(b.name),updated:(a,b)=>(Date.parse(b.created_at||0)||0)-(Date.parse(a.created_at||0)||0)};
  rows=[...rows].sort(cmp[sort]||cmp.performance);
  $('#model-rows').innerHTML=rows.map((m,i)=>{
    const t=m.performance||{};const c=caps(m);const tier=tierOf(m);
    const initial=esc(String(m.name||m.id||'?').trim().charAt(0).toUpperCase());
    return '<tr class="model-row fade-up" style="animation-delay:'+Math.min(i*18,280)+'ms" data-id="'+esc(m.id)+'" tabindex="0">'+
      '<td><span class="badge badge-ghost badge-sm font-mono">'+(t.rank||i+1)+'</span></td>'+
      '<td><div class="flex items-start gap-3"><span class="model-avatar">'+initial+'</span><div class="min-w-0"><div class="font-semibold leading-tight">'+esc(m.name)+'</div><div class="break-all font-mono text-[11px] text-base-content/50">'+esc(m.id)+'</div>'+(m.deprecated?'<span class="badge badge-warning badge-outline badge-sm mt-1">'+esc(T('common.deprecated'))+'</span>':'')+'</div></div></td>'+
      '<td><span class="badge badge-outline badge-sm whitespace-nowrap border-base-300">'+esc(taskLabel(m.task))+'</span></td>'+
      '<td class="whitespace-nowrap font-mono text-xs">'+(m.context_window?nf(m.context_window)+' tok':'—')+'</td>'+
      '<td><div class="flex max-w-xs flex-wrap gap-1">'+(c.length?c.map(capBadge).join(''):'<span class="text-base-content/40">—</span>')+'</div></td>'+
      '<td class="font-mono text-xs">'+esc(priceOf(m))+'</td>'+
      '<td class="whitespace-nowrap font-mono text-xs">'+(m.free_daily_output_tokens?nf(m.free_daily_output_tokens)+' tok/day':'—')+'</td>'+
      '<td class="whitespace-nowrap">'+tierBadge(tier)+' <span class="font-mono text-[11px] text-base-content/50">'+(t.score??'—')+'</span></td></tr>';
  }).join('')||'<tr><td colspan="8" class="py-14 text-center"><div class="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">'+icon('search','h-5 w-5')+'</div><div class="text-sm font-semibold">'+esc(T('landing.emptyTitle'))+'</div><div class="mt-1 text-xs text-base-content/50">'+esc(T('landing.emptyHint'))+'</div><button type="button" class="btn btn-outline btn-xs mt-4" onclick="clearFilters()">'+esc(T('landing.clearFilters'))+'</button></td></tr>';
  const hid=state.meta;const hiddenNote=((hid.hidden_low_performance||0)+(hid.hidden_old||0))?' · '+T('landing.hidden',{low:hid.hidden_low_performance||0,old:hid.hidden_old||0}):'';
  $('#model-count').textContent=T('landing.count',{shown:rows.length,total:state.models.length})+hiddenNote;
}
function openModel(id){
  const m=state.models.find(x=>x.id===id);if(!m)return;
  const t=m.performance||{};const c=caps(m);
  const items=(m.pricing?.items||[]).map(it=>'<li class="flex items-center justify-between gap-3 border-b border-base-300/60 py-2 text-sm last:border-0"><span class="font-mono text-xs text-base-content/60">'+esc(priceKind(it.kind))+'</span><span class="font-mono text-xs">'+(it.usd!=null?'$'+it.usd:'')+(it.neurons!=null?' · '+nf(it.neurons)+' n':'')+'</span></li>').join('')||'<li class="text-sm text-base-content/50">—</li>';
  const rows=[
    [T('detail.id'),'<span class="font-mono text-xs break-all">'+esc(m.id)+'</span> <button class="btn btn-xs btn-ghost gap-1" data-copy-id="'+esc(m.id)+'">'+icon('copy','h-3 w-3')+esc(T('common.copy'))+'</button>'],
    [T('detail.author'),esc(m.owned_by||m.author||'—')],
    [T('detail.task'),esc(taskLabel(m.task))],
    [T('detail.context'),m.context_window?nf(m.context_window)+' tok':'—'],
    [T('detail.maxOutput'),m.max_output_tokens?nf(m.max_output_tokens)+' tok':'—'],
    [T('detail.daily'),m.free_daily_output_tokens?nf(m.free_daily_output_tokens)+' tok/day':'—'],
    [T('detail.rank'),'#'+(t.rank||'—')+' · '+T('detail.score')+' '+(t.score??'—')+' ('+tierOf(m)+')'],
    [T('detail.released'),m.created?new Date(m.created*1000).toLocaleDateString(window.__LANG__==='zh'?'zh-CN':'en-US'):'—'],
    ['Neurons','<span class="font-mono text-xs">'+nf(m.pricing?.tokens?.input_neurons_per_million)+' in / '+nf(m.pricing?.tokens?.output_neurons_per_million)+' out per M</span>'],
  ];
  $('#dlg-head').innerHTML='<div class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">'+icon('cpu','h-5 w-5')+'</div><div class="min-w-0 flex-1"><h3 class="truncate text-lg font-bold tracking-tight">'+esc(m.name)+'</h3><div class="break-all font-mono text-[11px] text-base-content/50">'+esc(m.id)+'</div></div>'+(m.deprecated?'<span class="badge badge-warning badge-outline badge-sm">'+esc(T('common.deprecated'))+'</span>':'')+'<button class="btn btn-ghost btn-sm btn-square" data-close="1" aria-label="'+esc(T('common.close'))+'">'+icon('close','h-4 w-4')+'</button>';
  $('#dlg-body').innerHTML='<dl class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">'+rows.map(([k,v])=>'<div class="rounded-xl border border-base-300/70 bg-base-200/40 p-3"><dt class="text-[10px] font-semibold uppercase tracking-wider text-base-content/50">'+esc(k)+'</dt><dd class="mt-1 text-sm">'+v+'</dd></div>').join('')+'</dl>'+
    '<div class="mb-5"><h4 class="mb-2 text-[11px] font-bold uppercase tracking-widest text-base-content/50">'+esc(T('detail.caps'))+'</h4><div class="flex flex-wrap gap-1.5">'+(c.length?c.map(capBadge).join(''):'<span class="text-sm text-base-content/50">—</span>')+'</div></div>'+
    '<div class="mb-5"><h4 class="mb-2 text-[11px] font-bold uppercase tracking-widest text-base-content/50">'+esc(T('detail.price'))+'</h4><ul class="rounded-xl border border-base-300/70 bg-base-200/40 px-3">'+items+'</ul></div>'+
    '<div class="mb-5"><h4 class="mb-2 text-[11px] font-bold uppercase tracking-widest text-base-content/50">'+esc(T('detail.endpoints'))+'</h4><div class="flex flex-wrap gap-1.5">'+(m.endpoints||[]).map(x=>'<span class="badge badge-outline badge-sm font-mono">'+esc(x)+'</span>').join('')+'</div></div>'+
    '<div class="mb-5"><h4 class="mb-2 text-[11px] font-bold uppercase tracking-widest text-base-content/50">'+esc(T('detail.aliases'))+'</h4><div class="flex flex-wrap gap-1.5">'+(m.aliases||[]).map(x=>'<span class="badge badge-ghost badge-sm font-mono">'+esc(x)+'</span>').join('')+'</div></div>'+
    '<a class="btn btn-primary btn-sm gap-1.5" href="'+esc(m.docs_url||'https://developers.cloudflare.com/workers-ai/models/')+'" target="_blank" rel="noopener">'+icon('external','h-3.5 w-3.5')+esc(T('detail.docs'))+'</a>';
  const d=$('#model-dialog');
  if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
}
$('#task-filter').addEventListener('change',render);$('#sort').addEventListener('change',render);$('#search').addEventListener('input',render);
$('#cap-chips').addEventListener('click',(e)=>{const b=e.target.closest('[data-cap]');if(!b)return;const k=b.dataset.cap;if(state.caps.has(k))state.caps.delete(k);else state.caps.add(k);renderChips();render()});
$('#copy').addEventListener('click',async()=>{try{await copyText($('#endpoint').value||$('#endpoint').textContent);const b=$('#copy');b.innerHTML=icon('check','h-4 w-4')+'<span>'+esc(T('common.copied'))+'</span>';setTimeout(()=>{b.innerHTML=icon('copy','h-4 w-4')+'<span>'+esc(T('common.copy'))+'</span>'},1400);toast(T('common.copied'))}catch{}});
$('#model-rows').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(tr)openModel(tr.dataset.id)});
$('#model-rows').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const tr=e.target.closest('tr[data-id]');if(tr){e.preventDefault();openModel(tr.dataset.id)}}});
$('#model-dialog').addEventListener('click',async(e)=>{
  if(e.target===$('#model-dialog')){e.target.close();return}
  const close=e.target.closest('[data-close]');if(close){$('#model-dialog').close();return}
  const copy=e.target.closest('[data-copy-id]');if(copy){try{await copyText(copy.dataset.copyId);copy.innerHTML=icon('check','h-3 w-3')+esc(T('common.copied'));toast(T('common.copied'))}catch{}}
});
$('#endpoint').value=location.origin+'/v1';
load();
`;

export async function handleLandingPage(request) {
	const lang = resolveLang(request);
	const body = `${nav(lang, { status: true })}
<main>
<section class="relative overflow-hidden border-b border-base-300/60">
<div class="pointer-events-none absolute inset-0 -z-0">
<div class="orb orb-a -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 bg-primary/20"></div>
<div class="orb orb-b -bottom-48 right-[-12%] h-[420px] w-[520px] bg-secondary/25"></div>
<div class="orb orb-a bottom-[-160px] left-[-8%] h-[320px] w-[320px] bg-primary/15" style="animation-delay:-8s"></div>
<div class="hero-grid-bg absolute inset-0"></div>
</div>
<div class="wrap relative grid items-center gap-12 py-14 lg:grid-cols-[1.15fr_.85fr] lg:py-24">
<div class="fade-up">
<span class="badge badge-outline gap-2 border-primary/40 bg-primary/10 px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-primary">${icon('sparkles', 'h-3.5 w-3.5')} ${t(lang, 'landing.eyebrow')}</span>
<h1 class="text-gradient mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.3rem]">${t(lang, 'landing.h1')}</h1>
<p class="mt-5 max-w-xl text-base text-base-content/70 sm:text-lg">${t(lang, 'landing.lead')}</p>
<div class="join mt-7 w-full max-w-xl shadow-lg shadow-primary/10">
<input id="endpoint" readonly class="input input-bordered join-item w-full font-mono text-xs sm:text-sm" value="/v1" aria-label="Base URL"/>
<button id="copy" class="btn btn-primary join-item gap-2">${icon('copy', 'h-4 w-4')}<span>${t(lang, 'common.copy')}</span></button>
</div>
<div class="mt-4 flex flex-wrap gap-3">
<a class="btn btn-primary gap-2 shadow-md shadow-primary/20" href="/docs/api?lang=${lang}">${icon('book', 'h-4 w-4')} ${t(lang, 'landing.cta.docs')}</a>
<a class="btn btn-outline gap-2 border-base-300" href="/admin?lang=${lang}">${icon('sliders', 'h-4 w-4')} ${t(lang, 'landing.cta.admin')}</a>
</div>
<p class="mt-4 text-xs font-medium text-base-content/55" id="coverage">—</p>
<div id="error" class="alert alert-slot mt-4 text-sm"></div>
</div>
<aside class="card card-sheen fade-up border border-primary/20 bg-base-100/85 shadow-2xl shadow-primary/10 backdrop-blur-xl" style="animation-delay:120ms" aria-label="${t(lang, 'landing.ledger.title')}">
<div class="card-body gap-4 p-6 sm:p-7">
<div class="flex items-center justify-between">
<span class="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-base-content/55">${icon('wallet', 'h-4 w-4 text-primary')} ${t(lang, 'landing.ledger.title')}</span>
<span class="badge badge-primary badge-outline font-mono text-[10px] font-bold">${t(lang, 'landing.ledger.free')}</span>
</div>
<div>
<b id="stat-neurons" class="block text-5xl font-extrabold tracking-tight sm:text-6xl">10,000</b>
<span class="mt-1 block text-sm text-base-content/60">${t(lang, 'landing.stat.neurons')}</span>
</div>
<div>
<div class="mb-1.5 flex items-center justify-between text-xs text-base-content/60"><span>${t(lang, 'landing.ledger.usage')}</span><span id="stat-usage" class="font-mono font-semibold text-base-content">0%</span></div>
<progress id="usage-fill" class="progress progress-primary h-2.5 w-full" value="0" max="100"></progress>
<div class="mt-1.5 text-[11px] text-base-content/45">${t(lang, 'landing.ledger.caption')}</div>
</div>
<div class="grid grid-cols-2 gap-3">
<div class="rounded-xl border border-base-300/70 bg-base-200/50 p-3"><div class="text-[10px] font-semibold uppercase tracking-wider text-base-content/45">${t(lang, 'landing.stat.freeModels')}</div><div class="mt-1 font-mono text-lg font-bold" id="stat-models">—</div></div>
<div class="rounded-xl border border-base-300/70 bg-base-200/50 p-3"><div class="text-[10px] font-semibold uppercase tracking-wider text-base-content/45">${t(lang, 'landing.stat.accounts')}</div><div class="mt-1 font-mono text-lg font-bold" id="stat-accounts">—</div></div>
<div class="rounded-xl border border-base-300/70 bg-base-200/50 p-3"><div class="text-[10px] font-semibold uppercase tracking-wider text-base-content/45">${t(lang, 'landing.ledger.backend')}</div><div class="mt-1 truncate font-mono text-sm font-bold" id="stat-backend">—</div></div>
<div class="rounded-xl border border-base-300/70 bg-base-200/50 p-3"><div class="text-[10px] font-semibold uppercase tracking-wider text-base-content/45">${t(lang, 'landing.ledger.remaining')}</div><div class="mt-1 font-mono text-lg font-bold" id="stat-remaining">—</div></div>
</div>
<p class="text-[11px] leading-relaxed text-base-content/45">${t(lang, 'landing.ledger.note')}</p>
</div>
</aside>
</div>
</section>

<section class="wrap py-12 sm:py-14">
<div class="mb-6 max-w-2xl">
<h2 class="text-2xl font-bold tracking-tight sm:text-3xl">${t(lang, 'landing.features.title')}</h2>
<p class="mt-1.5 text-sm text-base-content/60">${t(lang, 'landing.features.sub')}</p>
</div>
<div class="grid gap-4 md:grid-cols-3">
<div class="card card-lift group border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-3 p-6">
<div class="flex items-center justify-between"><div class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 text-primary transition-transform duration-200 group-hover:scale-110">${icon('layers', 'h-5 w-5')}</div><span class="font-mono text-[10px] font-bold text-base-content/25">01</span></div>
<h3 class="text-base font-bold">${t(lang, 'landing.cards.vs.title')}</h3>
<p class="flex-1 text-sm leading-relaxed text-base-content/65">${t(lang, 'landing.cards.vs.body')}</p>
<a class="link link-primary mt-1 inline-flex items-center gap-1 text-sm font-semibold" href="/docs/workers-ai-vs-ai-gateway?lang=${lang}">${t(lang, 'landing.cards.vs.link')}</a>
</div></div>
<div class="card card-lift group border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-3 p-6">
<div class="flex items-center justify-between"><div class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 text-primary transition-transform duration-200 group-hover:scale-110">${icon('code', 'h-5 w-5')}</div><span class="font-mono text-[10px] font-bold text-base-content/25">02</span></div>
<h3 class="text-base font-bold">${t(lang, 'landing.cards.api.title')}</h3>
<p class="flex-1 text-sm leading-relaxed text-base-content/65">${t(lang, 'landing.cards.api.body')}</p>
<a class="link link-primary mt-1 inline-flex items-center gap-1 text-sm font-semibold" href="/docs/api?lang=${lang}">${t(lang, 'landing.cards.api.link')}</a>
</div></div>
<div class="card card-lift group border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-3 p-6">
<div class="flex items-center justify-between"><div class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-primary/15 to-secondary/15 text-primary transition-transform duration-200 group-hover:scale-110">${icon('shield', 'h-5 w-5')}</div><span class="font-mono text-[10px] font-bold text-base-content/25">03</span></div>
<h3 class="text-base font-bold">${t(lang, 'landing.cards.quota.title')}</h3>
<p class="flex-1 text-sm leading-relaxed text-base-content/65">${t(lang, 'landing.cards.quota.body')}</p>
<a class="link link-primary mt-1 inline-flex items-center gap-1 text-sm font-semibold" href="/docs/free-tier?lang=${lang}">${t(lang, 'landing.cards.quota.link')}</a>
</div></div>
</div>
</section>

<section class="wrap py-6 sm:py-10" id="models">
<div class="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
<div>
<h2 class="text-2xl font-bold tracking-tight sm:text-3xl">${t(lang, 'landing.catalog.title')}</h2>
<p id="model-count" class="mt-1 text-sm text-base-content/60">${t(lang, 'common.loading')}</p>
</div>
<div class="flex flex-wrap items-center gap-2">
<label class="input input-bordered input-sm flex w-full items-center gap-2 sm:w-56">${icon('search', 'h-4 w-4 opacity-50')}<input id="search" class="grow" placeholder="${t(lang, 'common.search')}" aria-label="${t(lang, 'common.search')}"/></label>
<select id="task-filter" class="select select-bordered select-sm w-auto" aria-label="${t(lang, 'landing.table.task')}"><option value="">${t(lang, 'common.allTasks')}</option></select>
<select id="sort" class="select select-bordered select-sm w-auto" aria-label="${t(lang, 'landing.table.tier')}">
<option value="performance">${t(lang, 'landing.sort.performance')}</option>
<option value="price">${t(lang, 'landing.sort.price')}</option>
<option value="context">${t(lang, 'landing.sort.context')}</option>
<option value="updated">${t(lang, 'landing.sort.updated')}</option>
<option value="name">${t(lang, 'landing.sort.name')}</option>
</select>
</div>
</div>
<div id="cap-chips" class="mb-4 flex flex-wrap gap-2"></div>
<div class="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 shadow-xl shadow-primary/5">
<div class="table-shell">
<table class="table table-sm">
<thead><tr class="border-base-300/70 bg-base-200/60 text-[11px] uppercase tracking-wider text-base-content/50">
<th class="w-12">#</th><th>${t(lang, 'landing.table.model')}</th><th>${t(lang, 'landing.table.task')}</th><th>${t(lang, 'landing.table.context')}</th><th>${t(lang, 'landing.table.caps')}</th><th>${t(lang, 'landing.table.price')}</th><th>${t(lang, 'landing.table.daily')}</th><th>${t(lang, 'landing.table.tier')}</th>
</tr></thead>
<tbody id="model-rows">
${Array.from({ length: 5 }).map(() => '<tr><td colspan="8" class="py-3"><div class="skeleton h-8 w-full"></div></td></tr>').join('')}
</tbody>
</table>
</div>
</div>
<p class="mt-3 text-xs leading-relaxed text-base-content/50">${t(lang, 'landing.footnote')}</p>
<p class="mt-1.5 text-xs leading-relaxed text-base-content/50">${t(lang, 'landing.paidNote')}</p>
</section>
</main>
<dialog id="model-dialog" class="modal modal-bottom sm:modal-middle">
<div class="modal-box pop-in max-w-2xl overflow-hidden border border-primary/20 bg-base-100 p-0">
<div id="dlg-head" class="flex items-start gap-3 border-b border-base-300/70 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5"></div>
<div id="dlg-body" class="max-h-[65vh] overflow-y-auto p-5"></div>
</div>
<form method="dialog" class="modal-backdrop"><button>close</button></form>
</dialog>
<footer class="mt-12 border-t border-base-300/70 bg-base-100/60">
<div class="wrap grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
<div class="lg:col-span-2">
<a class="flex items-center gap-2.5 text-[15px] font-bold tracking-tight" href="/?lang=${lang}"><span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/25">${icon('bolt', 'h-5 w-5')}</span>${t(lang, 'brand.name')}</a>
<p class="mt-3 max-w-sm text-sm leading-relaxed text-base-content/55">${t(lang, 'footer.tagline')}</p>
<span class="badge badge-outline badge-sm mt-4 border-primary/30 font-mono text-[10px] text-primary">MIT</span>
</div>
<div>
<h4 class="mb-3 text-[11px] font-bold uppercase tracking-widest text-base-content/40">${t(lang, 'footer.resources')}</h4>
<ul class="space-y-2 text-sm text-base-content/65">
<li><a class="link link-hover" href="/docs/api?lang=${lang}">${t(lang, 'docs.nav.api')}</a></li>
<li><a class="link link-hover" href="/docs/free-tier?lang=${lang}">${t(lang, 'docs.nav.freeTier')}</a></li>
<li><a class="link link-hover" href="/docs/workers-ai-vs-ai-gateway?lang=${lang}">${t(lang, 'docs.nav.vs')}</a></li>
</ul>
</div>
<div>
<h4 class="mb-3 text-[11px] font-bold uppercase tracking-widest text-base-content/40">${t(lang, 'footer.gateway')}</h4>
<ul class="space-y-2 text-sm text-base-content/65">
<li><a class="link link-hover" href="/admin?lang=${lang}">${t(lang, 'nav.admin')}</a></li>
<li><a class="link link-hover" href="/?lang=${lang}#models">${t(lang, 'landing.catalog.title')}</a></li>
</ul>
</div>
</div>
<div class="border-t border-base-300/60 py-5 text-center text-xs text-base-content/45"><div class="wrap">${t(lang, 'landing.footer')}</div></div>
</footer>`;
	return shell({
		title: t(lang, 'landing.title'),
		description: t(lang, 'landing.metaDesc'),
		body,
		script: LANDING_SCRIPT,
		lang,
	});
}

const ADMIN_LOGIN_SCRIPT = `
$('#login-form').addEventListener('submit',async(e)=>{e.preventDefault();const btn=e.target.querySelector('button[type=submit]');const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-sm"></span>'+esc(T('common.loading'));try{await api('/api/auth/login',{method:'POST',body:JSON.stringify({password:$('#password').value})});location.reload()}catch(err){const m=$('#login-msg');m.textContent=err.message;m.className='alert alert-error alert-slot show text-sm';btn.disabled=false;btn.innerHTML=old}});
`;

const ADMIN_SCRIPT = `
const state={overview:null,catalog:null,tab:'overview',loaded:{overview:false,models:false,accounts:false,keys:false,settings:false}};
async function boot(){
  if(!window.__AUTHENTICATED__)return;
  $('#logout').addEventListener('click',async()=>{await api('/api/auth/logout',{method:'POST'});location.reload()});
  bindOverview();bindModels();bindAccounts();bindKeys();bindSettings();
  const hash=(location.hash||'').replace('#','');
  if(['overview','models','accounts','keys','settings'].includes(hash))switchTab(hash);
  else switchTab('overview');
}
function switchTab(tab){
  state.tab=tab;
  $$('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  $$('.tab-panel').forEach(t=>t.classList.toggle('active',t.id==='tab-'+tab));
  try{history.replaceState(null,'','#'+tab)}catch(e){}
  if(tab==='overview')loadOverview();if(tab==='models')loadModels();if(tab==='accounts')loadAccounts();if(tab==='keys')loadKeys();if(tab==='settings')loadSettings();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)switchTab(b.dataset.tab)});
async function loadOverview(){
  if(state.loaded.overview)return;
  try{const d=await api('/api/admin/overview');state.overview=d;state.loaded.overview=true;renderOverview(d)}catch(e){if(/Unauthorized|401/.test(e.message))location.reload();else toast(e.message,false)}
}
function renderOverview(d){
  const u=d.usage;
  $('#kpi-used').textContent=nf(u.totalNeuronsToday);$('#kpi-limit').textContent=nf(u.totalLimit);$('#kpi-remaining').textContent=nf(u.remainingNeurons);$('#kpi-accounts').textContent=nf(u.totalAccounts);
  $('#usage-pct').textContent=(u.usagePercentage||0)+'%';$('#usage-bar').value=Math.min(100,u.usagePercentage||0);
  $('#usage-note').textContent=T('admin.quota.note',{used:nf(u.totalNeuronsToday),reserved:nf(u.reservedNeurons),cloud:nf(u.cloudNeuronsToday),backend:u.quotaBackend});
  $('#account-usage').innerHTML=(u.accounts||[]).map(a=>{const pct=a.limit?Math.min(100,Math.round(a.used/a.limit*100)):0;return '<li class="space-y-2 py-3"><div class="flex items-center justify-between gap-3 text-sm"><div class="min-w-0"><div class="truncate font-medium">'+esc(a.name)+'</div><div class="truncate font-mono text-[11px] text-base-content/45">'+esc(a.accountId)+'</div></div><div class="text-right font-mono text-xs"><span class="font-semibold">'+nf(a.used)+'</span> / '+nf(a.limit)+(a.error?' <span class="badge badge-error badge-outline badge-sm">error</span>':'')+'</div></div><progress class="progress progress-primary h-1.5 w-full" value="'+pct+'" max="100"></progress></li>'}).join('')||'<li class="py-6 text-center text-sm text-base-content/50">'+esc(T('admin.noAccounts'))+'</li>';
  $('#model-usage').innerHTML=(u.modelsToday||[]).slice(0,8).map(m=>'<li class="flex items-center justify-between gap-3 border-b border-base-300/60 py-2.5 text-sm last:border-0"><span class="truncate font-mono text-xs">'+esc(m.model)+'</span><span class="shrink-0 font-mono text-xs font-semibold">'+nf(m.neurons)+' n</span></li>').join('')||'<li class="py-6 text-center text-sm text-base-content/50">'+esc(T('admin.noUsage'))+'</li>';
  $('#env-info').innerHTML='<div class="flex items-center justify-between gap-3 py-2"><dt class="text-xs text-base-content/55">'+T('admin.env.version')+'</dt><dd class="font-mono text-xs font-semibold">'+esc(d.version)+'</dd></div><div class="flex items-center justify-between gap-3 py-2"><dt class="text-xs text-base-content/55">'+T('admin.env.kv')+'</dt><dd class="text-xs font-semibold '+(d.environment.kv?'text-success':'text-error')+'">'+(d.environment.kv?T('common.bound'):T('common.missing'))+'</dd></div><div class="flex items-center justify-between gap-3 py-2"><dt class="text-xs text-base-content/55">'+T('admin.env.quota')+'</dt><dd class="font-mono text-xs font-semibold">'+esc(d.environment.quota)+'</dd></div><div class="flex items-center justify-between gap-3 py-2"><dt class="text-xs text-base-content/55">'+T('admin.env.maxDaily')+'</dt><dd class="font-mono text-xs font-semibold">'+nf(d.environment.maxDailyNeurons)+'</dd></div><div class="flex items-center justify-between gap-3 py-2"><dt class="text-xs text-base-content/55">'+T('admin.env.adminPassword')+'</dt><dd class="text-xs font-semibold '+(d.environment.adminPassword?'text-success':'text-error')+'">'+(d.environment.adminPassword?T('common.set'):T('common.missing'))+'</dd></div>';
  const hist=u.history||[];
  const max=Math.max(1,...hist.map(h=>h.neurons||0));
  $('#history-bars').innerHTML=hist.length?hist.map(h=>{const pct=Math.max(4,Math.round((h.neurons||0)/max*100));return '<div class="flex flex-1 flex-col items-center gap-2" title="'+esc(h.date)+' · '+nf(h.neurons)+' n"><div class="flex h-24 w-full items-end justify-center"><div class="history-bar w-full max-w-9 rounded-t-lg bg-gradient-to-t from-primary/30 to-primary" style="height:'+pct+'%"></div></div><span class="font-mono text-[10px] text-base-content/45">'+esc(String(h.date||'').slice(5))+'</span></div>'}).join(''):'<div class="flex h-28 w-full items-center justify-center text-sm text-base-content/50">'+esc(T('admin.overview.historyEmpty'))+'</div>';
}
function bindOverview(){
  $('#refresh-usage').addEventListener('click',async(e)=>{const btn=e.currentTarget;const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('common.refreshing'));try{const d=await api('/api/admin/usage?force=1');toast(T('admin.quota.refreshed',{local:nf(d.totalNeuronsToday),cloud:nf(d.cloudNeuronsToday)}));state.loaded.overview=false;await loadOverview()}catch(err){toast(err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
}
async function loadModels(){
  try{const cat=await api('/api/admin/catalog');state.catalog=cat;state.loaded.models=true;
    $('#catalog-meta').textContent=T('admin.models.source',{source:cat.meta.source||'?',free:cat.meta.free_models||0,paid:cat.meta.paid_models||0,deprecated:cat.meta.deprecated_models||0,time:new Date(cat.meta.fetched_at).toLocaleString()});
    $('#catalog-coverage').textContent=T('admin.models.coverage',{partner:cat.meta.partner_models||0,authors:Object.keys(cat.meta.authors||{}).length,tasks:Object.keys(cat.meta.tasks||{}).length})+((cat.meta.hidden_low_performance||0)+(cat.meta.hidden_old||0)?' · '+T('landing.hidden',{low:cat.meta.hidden_low_performance||0,old:cat.meta.hidden_old||0}):'');
    const tasks=[...new Set(cat.data.map(m=>m.task))].sort();
    $('#model-task').innerHTML='<option value="">'+esc(T('common.allTasks'))+'</option>'+tasks.map(t=>'<option value="'+esc(t)+'">'+esc(taskLabel(t))+'</option>').join('');
    renderAdminModels();
  }catch(e){$('#catalog-meta').textContent=e.message}
}
function renderAdminModels(){
  const cat=state.catalog;if(!cat)return;const q=($('#model-search').value||'').toLowerCase();const task=$('#model-task').value;const paid=$('#model-paid').checked;
  let models=cat.data.filter(m=>(!task||m.task===task)&&(paid||m.free)&&(!q||(m.id+' '+m.name+' '+m.description).toLowerCase().includes(q)));
  models=models.map((m,i)=>({...m,performance:{...(m.performance||{}),rank:i+1}}));
  $('#admin-model-rows').innerHTML=models.map((m,i)=>{
    const t=m.performance||{};const tier=tierOf(m);
    return '<tr class="model-row fade-up" style="animation-delay:'+Math.min(i*14,220)+'ms"><td><span class="badge badge-ghost badge-sm font-mono">'+(t.rank||'—')+'</span></td><td><div class="font-semibold leading-tight">'+esc(m.name)+'</div><div class="font-mono text-[11px] text-base-content/50">'+esc(m.id)+'</div>'+(m.requires_paid?'<span class="badge badge-warning badge-outline badge-sm mt-1">'+esc(T('common.paidOnly'))+'</span>':'')+(m.deprecated?'<span class="badge badge-warning badge-outline badge-sm mt-1">'+esc(T('common.deprecated'))+'</span>':'')+'</td>'+
    '<td><span class="badge badge-outline badge-sm whitespace-nowrap border-base-300">'+esc(taskLabel(m.task))+'</span></td><td class="whitespace-nowrap font-mono text-xs">'+(m.context_window?nf(m.context_window):'—')+'</td><td><div class="flex max-w-xs flex-wrap gap-1">'+caps(m).map(capBadge).join('')+'</div></td>'+
    '<td class="font-mono text-xs">'+esc(priceOf(m))+'</td><td class="whitespace-nowrap font-mono text-xs">'+(m.pricing?.tokens?.output_neurons_per_million?nf(m.pricing.tokens.output_neurons_per_million)+' n/M':'—')+'</td><td class="whitespace-nowrap">'+tierBadge(tier)+' <span class="font-mono text-[11px] text-base-content/50">'+(t.score??'—')+'</span></td></tr>';
  }).join('')||'<tr><td colspan="8" class="py-10 text-center text-sm text-base-content/50">'+esc(T('admin.models.noMatch'))+'</td></tr>';
  $('#admin-model-count').textContent=T('admin.models.count',{n:models.length});
}
function bindModels(){
  ['#model-search','#model-task','#model-paid'].forEach(s=>$(s)?.addEventListener('input',renderAdminModels));
  $('#refresh-catalog').addEventListener('click',async(e)=>{const btn=e.currentTarget;const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('common.refreshing'));try{state.catalog=await api('/api/admin/catalog/refresh',{method:'POST'});renderAdminModels();$('#catalog-meta').textContent=T('admin.models.source',{source:state.catalog.meta.source,free:state.catalog.meta.free_models||0,paid:state.catalog.meta.paid_models||0,deprecated:state.catalog.meta.deprecated_models||0,time:new Date(state.catalog.meta.fetched_at).toLocaleString()});$('#catalog-coverage').textContent=T('admin.models.coverage',{partner:state.catalog.meta.partner_models||0,authors:Object.keys(state.catalog.meta.authors||{}).length,tasks:Object.keys(state.catalog.meta.tasks||{}).length});toast(T('common.refreshing'))}catch(err){toast(err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
}
async function loadAccounts(){
  try{const d=await api('/api/admin/accounts');state.loaded.accounts=true;
    $('#account-rows').innerHTML=d.accounts.map(a=>'<tr><td><div class="font-semibold">'+esc(a.name)+'</div><div class="font-mono text-[11px] text-base-content/50">'+esc(a.accountId)+'</div></td><td class="font-mono text-xs">'+esc(a.tokenPreview)+'</td><td><span class="badge badge-sm '+(a.status==='active'?'badge-success badge-outline':'badge-ghost')+'">'+esc(a.status==='active'?T('common.active'):T('common.disabled'))+'</span></td><td class="text-xs">'+new Date(a.createdAt).toLocaleDateString()+'</td><td><div class="flex gap-1.5"><button class="btn btn-xs btn-ghost gap-1" data-toggle-account="'+esc(a.id)+'" data-status="'+(a.status==='active'?'disabled':'active')+'">'+icon('power','h-3 w-3')+esc(a.status==='active'?T('common.disable'):T('common.enable'))+'</button><button class="btn btn-xs btn-ghost gap-1 text-error" data-del-account="'+esc(a.id)+'">'+icon('trash','h-3 w-3')+esc(T('common.delete'))+'</button></div></td></tr>').join('')||'<tr><td colspan="5" class="py-10 text-center text-sm text-base-content/50">'+esc(T('admin.accounts.noAccounts'))+'</td></tr>';
    $$('[data-del-account]').forEach(b=>b.onclick=async()=>{if(!confirm(T('admin.accounts.confirm')))return;try{await api('/api/admin/accounts/'+encodeURIComponent(b.dataset.delAccount),{method:'DELETE'});toast(T('common.delete'));loadAccounts();state.loaded.overview=false;loadOverview()}catch(err){toast(err.message,false)}});
    $$('[data-toggle-account]').forEach(b=>b.onclick=async()=>{try{await api('/api/admin/accounts/'+encodeURIComponent(b.dataset.toggleAccount),{method:'PATCH',body:JSON.stringify({status:b.dataset.status})});loadAccounts()}catch(err){toast(err.message,false)}});
  }catch(e){toast(e.message,false)}
}
function bindAccounts(){
  $('#account-form').addEventListener('submit',async(e)=>{e.preventDefault();const f=new FormData(e.target);const btn=e.target.querySelector('button[type=submit]');const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('admin.accounts.adding'));try{await api('/api/admin/accounts',{method:'POST',body:JSON.stringify({name:f.get('name'),accountId:f.get('accountId'),apiToken:f.get('apiToken')})});setMsg($('#account-msg'),T('admin.accounts.added'),true);e.target.reset();loadAccounts();state.loaded.overview=false;loadOverview()}catch(err){setMsg($('#account-msg'),err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
  $('#test-account').addEventListener('click',async(e)=>{const btn=e.currentTarget;const old=btn.innerHTML;const f=new FormData($('#account-form'));btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('admin.accounts.testing'));try{const d=await api('/api/admin/accounts/test',{method:'POST',body:JSON.stringify({accountId:f.get('accountId'),apiToken:f.get('apiToken')})});setMsg($('#account-msg'),d.ok?T('admin.accounts.tokenWorks',{n:d.models}):(d.error||'Token failed'),d.ok)}catch(err){setMsg($('#account-msg'),err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
}
async function loadKeys(){
  try{const d=await api('/api/admin/keys');state.loaded.keys=true;
    $('#key-rows').innerHTML=d.keys.map(k=>'<tr><td><div class="font-semibold">'+esc(k.name)+'</div><div class="font-mono text-[11px] text-base-content/50">'+esc(k.prefix)+'…'+esc(k.last4)+'</div></td><td><span class="badge badge-sm '+(k.enabled?'badge-success badge-outline':'badge-ghost')+'">'+(k.enabled?T('common.active'):T('common.disabled'))+'</span></td><td class="text-xs">'+(k.lastUsedAt?new Date(k.lastUsedAt).toLocaleString():T('common.never'))+'</td><td class="text-xs">'+new Date(k.createdAt).toLocaleDateString()+'</td><td><div class="flex gap-1.5"><button class="btn btn-xs btn-ghost gap-1" data-toggle-key="'+esc(k.id)+'" data-enabled="'+(!k.enabled)+'">'+icon('power','h-3 w-3')+esc(k.enabled?T('common.disable'):T('common.enable'))+'</button><button class="btn btn-xs btn-ghost gap-1 text-error" data-del-key="'+esc(k.id)+'">'+icon('trash','h-3 w-3')+esc(T('common.delete'))+'</button></div></td></tr>').join('')||'<tr><td colspan="5" class="py-10 text-center text-sm text-base-content/50">'+esc(T('admin.keys.noKeys'))+'</td></tr>';
    $$('[data-del-key]').forEach(b=>b.onclick=async()=>{if(!confirm(T('admin.keys.confirm')))return;try{await api('/api/admin/keys/'+encodeURIComponent(b.dataset.delKey),{method:'DELETE'});toast(T('common.delete'));loadKeys()}catch(err){toast(err.message,false)}});
    $$('[data-toggle-key]').forEach(b=>b.onclick=async()=>{try{await api('/api/admin/keys/'+encodeURIComponent(b.dataset.toggleKey),{method:'PATCH',body:JSON.stringify({enabled:b.dataset.enabled==='true'})});loadKeys()}catch(err){toast(err.message,false)}});
  }catch(e){toast(e.message,false)}
}
function bindKeys(){
  $('#key-form').addEventListener('submit',async(e)=>{e.preventDefault();const f=new FormData(e.target);const btn=e.target.querySelector('button[type=submit]');const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('admin.keys.creating'));try{const d=await api('/api/admin/keys',{method:'POST',body:JSON.stringify({name:f.get('name')})});e.target.reset();const box=$('#new-key');box.classList.remove('hidden');$('#new-key-value').textContent=d.plaintext;setMsg($('#key-msg'),T('admin.keys.created'),true);loadKeys()}catch(err){setMsg($('#key-msg'),err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
  $('#copy-key').addEventListener('click',async(e)=>{try{await copyText($('#new-key-value').textContent);e.currentTarget.textContent=T('common.copied');setTimeout(()=>{const b=$('#copy-key');if(b)b.textContent=T('common.copy')},1200);toast(T('common.copied'))}catch{}});
}
async function loadSettings(){
  try{const d=await api('/api/admin/settings');const s=d.settings;state.loaded.settings=true;
    $('#gateway-id').value=s.gatewayId||'';$('#gateway-skip-cache').checked=!!s.gatewaySkipCache;$('#allow-public').checked=!!s.allowPublic;$('#daily-neurons').value=s.dailyNeurons||10000;$('#quota-enforcement').value=s.quotaEnforcement||'advisory';$('#hide-low-performance').checked=!!s.hideLowPerformance;$('#hide-old-models').checked=!!s.hideOldModels;
    $('#aliases').value=JSON.stringify(s.aliases||{},null,2);$('#benchmarks').value=JSON.stringify(s.benchmarks||{},null,2);
  }catch(e){toast(e.message,false)}
}
function bindSettings(){
  $('#settings-form').addEventListener('submit',async(e)=>{e.preventDefault();
    let aliases,benchmarks;try{aliases=JSON.parse($('#aliases').value||'{}');benchmarks=JSON.parse($('#benchmarks').value||'{}')}catch(err){setMsg($('#settings-msg'),T('admin.settings.invalidJson',{error:err.message}),false);return}
    const btn=e.target.querySelector('button[type=submit]');const old=btn.innerHTML;btn.disabled=true;btn.innerHTML='<span class="loading loading-spinner loading-xs"></span>'+esc(T('admin.settings.saving'));
    try{await api('/api/admin/settings',{method:'PUT',body:JSON.stringify({gatewayId:$('#gateway-id').value,gatewaySkipCache:$('#gateway-skip-cache').checked,quotaEnforcement:$('#quota-enforcement').value,hideLowPerformance:$('#hide-low-performance').checked,hideOldModels:$('#hide-old-models').checked,allowPublic:$('#allow-public').checked,dailyNeurons:Number($('#daily-neurons').value),aliases,benchmarks})});setMsg($('#settings-msg'),T('admin.settings.saved'),true);toast(T('admin.settings.saved'));state.loaded.overview=false;loadOverview()}catch(err){setMsg($('#settings-msg'),err.message,false)}finally{btn.disabled=false;btn.innerHTML=old}});
}
boot();
`;

function loginBody(lang) {
	return `<div class="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
<div class="pointer-events-none absolute inset-0 -z-0">
<div class="orb orb-a -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 bg-primary/25"></div>
<div class="orb orb-b -bottom-48 left-[-10%] h-[420px] w-[520px] bg-secondary/20"></div>
<div class="hero-grid-bg absolute inset-0"></div>
</div>
<div class="card card-sheen fade-up relative w-full max-w-md border border-primary/20 bg-base-100/85 shadow-2xl shadow-primary/10 backdrop-blur-xl">
<div class="card-body gap-4 p-7">
<div class="flex items-center gap-2.5 font-bold tracking-tight"><span class="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-primary-content shadow-lg shadow-primary/25">${icon('bolt', 'h-5 w-5')}</span>${t(lang, 'brand.name')}</div>
<div class="mt-2 flex items-center gap-3">
<div class="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">${icon('lock', 'h-5 w-5')}</div>
<div><h1 class="text-gradient text-xl font-bold tracking-tight">${t(lang, 'admin.login.title')}</h1><p class="text-xs text-base-content/55">${t(lang, 'admin.login.sub')}</p></div>
</div>
<form id="login-form" class="mt-2 space-y-4">
<label class="form-control w-full"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.login.password')}</span></div>
<input type="password" id="password" autocomplete="current-password" required autofocus class="input input-bordered w-full" placeholder="••••••••"/></label>
<button class="btn btn-primary w-full gap-2 shadow-md shadow-primary/20" type="submit">${icon('lock', 'h-4 w-4')}${t(lang, 'admin.login.submit')}</button>
</form>
<div id="login-msg" class="alert alert-slot text-sm"></div>
<a class="link link-hover mt-1 text-center text-xs text-base-content/55" href="/?lang=${lang}">${t(lang, 'admin.login.back')}</a>
</div>
</div>
</div>`;
}

function tabHeader(lang, titleKey, subKey, extra = '') {
	return `<div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
<div><h1 class="text-2xl font-bold tracking-tight">${t(lang, titleKey)}</h1><p class="mt-1 text-sm text-base-content/60">${t(lang, subKey)}</p></div>
${extra}
</div>`;
}

function adminBody(lang) {
	const sidebarItems = [
		['overview', 'activity', 'admin.nav.overview'],
		['models', 'cpu', 'admin.nav.models'],
		['accounts', 'users', 'admin.nav.accounts'],
		['keys', 'key', 'admin.nav.keys'],
		['settings', 'settings', 'admin.nav.settings'],
	];
	return `${nav(lang)}
<div class="mx-auto flex w-full max-w-[1400px]">
<aside class="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col border-r border-base-300/70 bg-base-100/60 p-4 backdrop-blur lg:flex">
<div class="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-base-content/40">${t(lang, 'admin.title')}</div>
<nav class="flex flex-1 flex-col gap-1">
${sidebarItems.map(([tab, ic, key]) => `<button class="nav-item flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-base-content/65 transition-colors hover:bg-base-200 hover:text-base-content ${tab === 'overview' ? 'active' : ''}" data-tab="${tab}">${icon(ic, 'h-4 w-4')}<span>${t(lang, key)}</span></button>`).join('\n')}
</nav>
<div class="mb-2 space-y-1 border-t border-base-300/60 pt-3">
<a class="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content" href="/docs/api?lang=${lang}">${icon('book', 'h-4 w-4')}<span>${t(lang, 'nav.docs')}</span></a>
<a class="flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-base-content/55 transition-colors hover:bg-base-200 hover:text-base-content" href="/?lang=${lang}">${icon('globe', 'h-4 w-4')}<span>${t(lang, 'docs.nav.home')}</span></a>
</div>
<button id="logout" class="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-error transition-colors hover:bg-error/10">${icon('logout', 'h-4 w-4')}<span>${t(lang, 'admin.nav.logout')}</span></button>
</aside>
<div class="min-w-0 flex-1">
<div class="flex gap-1.5 overflow-x-auto border-b border-base-300/70 bg-base-100/60 p-2 lg:hidden">
${sidebarItems.map(([tab, ic, key]) => `<button class="nav-item flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs text-base-content/65 ${tab === 'overview' ? 'active' : ''}" data-tab="${tab}">${icon(ic, 'h-3.5 w-3.5')}<span>${t(lang, key)}</span></button>`).join('\n')}
<button id="logout-mobile" class="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs text-error" onclick="document.getElementById('logout').click()">${icon('logout', 'h-3.5 w-3.5')}<span>${t(lang, 'admin.nav.logout')}</span></button>
</div>
<main class="p-4 sm:p-6 lg:p-8">
<section id="tab-overview" class="tab-panel active">
${tabHeader(lang, 'admin.overview.title', 'admin.overview.sub')}
<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
<div class="card card-sheen card-lift border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-1 p-5"><div class="flex items-center justify-between"><span class="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">${t(lang, 'admin.kpi.used')}</span><span class="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">${icon('activity', 'h-4 w-4')}</span></div><b id="kpi-used" class="font-mono text-2xl font-extrabold tracking-tight">—</b></div></div>
<div class="card card-sheen card-lift border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-1 p-5"><div class="flex items-center justify-between"><span class="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">${t(lang, 'admin.kpi.limit')}</span><span class="grid h-8 w-8 place-items-center rounded-lg bg-secondary/15 text-secondary">${icon('gauge', 'h-4 w-4')}</span></div><b id="kpi-limit" class="font-mono text-2xl font-extrabold tracking-tight">—</b></div></div>
<div class="card card-sheen card-lift border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-1 p-5"><div class="flex items-center justify-between"><span class="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">${t(lang, 'admin.kpi.remaining')}</span><span class="grid h-8 w-8 place-items-center rounded-lg bg-success/15 text-success">${icon('wallet', 'h-4 w-4')}</span></div><b id="kpi-remaining" class="font-mono text-2xl font-extrabold tracking-tight">—</b></div></div>
<div class="card card-sheen card-lift border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-1 p-5"><div class="flex items-center justify-between"><span class="text-[11px] font-semibold uppercase tracking-wider text-base-content/50">${t(lang, 'admin.kpi.accounts')}</span><span class="grid h-8 w-8 place-items-center rounded-lg bg-accent/20 text-accent-content">${icon('users', 'h-4 w-4')}</span></div><b id="kpi-accounts" class="font-mono text-2xl font-extrabold tracking-tight">—</b></div></div>
</div>
<div class="mt-4 grid gap-4 lg:grid-cols-3">
<div class="card border border-base-300/70 bg-base-100 shadow-sm lg:col-span-2">
<div class="card-body gap-4 p-5">
<div class="flex items-start justify-between gap-3">
<div><h2 class="text-base font-bold">${t(lang, 'admin.quota.title')}</h2><div class="mt-1 text-xs text-base-content/55">${t(lang, 'admin.overview.quotaPct')}</div></div>
<span id="usage-pct" class="text-gradient font-mono text-4xl font-extrabold tracking-tight">—</span>
</div>
<progress id="usage-bar" class="progress progress-primary h-3 w-full" value="0" max="100"></progress>
<p id="usage-note" class="text-xs leading-relaxed text-base-content/55"></p>
<div><button id="refresh-usage" class="btn btn-outline btn-sm gap-2">${icon('refresh', 'h-3.5 w-3.5')}<span>${t(lang, 'admin.quota.refresh')}</span></button></div>
</div>
</div>
<div class="card border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-2 p-5">
<h2 class="mb-1 flex items-center gap-2 text-base font-bold">${icon('database', 'h-4 w-4 text-primary')} ${t(lang, 'admin.env.title')}</h2>
<dl id="env-info" class="divide-y divide-base-300/60"></dl>
</div>
</div>
</div>
<div class="mt-4 grid gap-4 lg:grid-cols-3">
<div class="card border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-2 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('users', 'h-4 w-4 text-primary')} ${t(lang, 'admin.perAccount.title')}</h2>
<ul id="account-usage" class="divide-y divide-base-300/60"><li class="py-6 text-center text-sm text-base-content/50">${t(lang, 'common.loading')}</li></ul>
</div>
</div>
<div class="card border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-2 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('layers', 'h-4 w-4 text-primary')} ${t(lang, 'admin.topModels.title')}</h2>
<ul id="model-usage" class="divide-y divide-base-300/60"><li class="py-6 text-center text-sm text-base-content/50">${t(lang, 'common.loading')}</li></ul>
</div>
</div>
<div class="card border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-3 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('activity', 'h-4 w-4 text-primary')} ${t(lang, 'admin.overview.history')}</h2>
<div id="history-bars" class="flex h-32 items-end gap-2"><div class="skeleton h-full w-full"></div></div>
</div>
</div>
</div>
</section>

<section id="tab-models" class="tab-panel">
${tabHeader(lang, 'admin.nav.models', 'admin.models.footnote')}
<div class="card mb-4 border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-4 p-5">
<div class="flex flex-wrap items-end justify-between gap-3">
<div><p id="catalog-meta" class="text-xs text-base-content/60">${t(lang, 'common.loading')}</p><p id="catalog-coverage" class="mt-1 text-xs text-base-content/50"></p></div>
<button class="btn btn-primary btn-sm gap-2" id="refresh-catalog">${icon('refresh', 'h-3.5 w-3.5')}<span>${t(lang, 'admin.models.refresh')}</span></button>
</div>
<div class="flex flex-wrap items-center gap-2">
<label class="input input-bordered input-sm flex w-full items-center gap-2 sm:w-60">${icon('search', 'h-4 w-4 opacity-50')}<input id="model-search" class="grow" placeholder="${t(lang, 'common.search')}"/></label>
<select id="model-task" class="select select-bordered select-sm w-auto"><option value="">${t(lang, 'common.allTasks')}</option></select>
<label class="label cursor-pointer gap-2 py-0"><input type="checkbox" id="model-paid" class="toggle toggle-primary toggle-sm"/> <span class="label-text text-xs">${t(lang, 'admin.models.includePaid')}</span></label>
<span class="ml-auto font-mono text-xs text-base-content/50" id="admin-model-count"></span>
</div>
</div>
</div>
<div class="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 shadow-sm">
<div class="table-shell">
<table class="table table-sm">
<thead><tr class="border-base-300/70 bg-base-200/60 text-[11px] uppercase tracking-wider text-base-content/50">
<th class="w-12">#</th><th>${t(lang, 'landing.table.model')}</th><th>${t(lang, 'landing.table.task')}</th><th>${t(lang, 'landing.table.context')}</th><th>${t(lang, 'landing.table.caps')}</th><th>${t(lang, 'landing.table.price')}</th><th>${t(lang, 'landing.table.neurons')}</th><th>${t(lang, 'landing.table.tier')}</th>
</tr></thead>
<tbody id="admin-model-rows"><tr><td colspan="8" class="py-3"><div class="skeleton h-8 w-full"></div></td></tr></tbody>
</table>
</div>
</div>
</section>

<section id="tab-accounts" class="tab-panel">
${tabHeader(lang, 'admin.nav.accounts', 'admin.accounts.sub')}
<div class="card mb-4 border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-4 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('plus', 'h-4 w-4 text-primary')} ${t(lang, 'admin.accounts.addTitle')}</h2>
<form class="grid gap-3 sm:grid-cols-2" id="account-form">
<label class="form-control"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.accounts.name')}</span></div><input name="name" class="input input-bordered input-sm" placeholder="Personal" required/></label>
<label class="form-control"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.accounts.accountId')}</span></div><input name="accountId" class="input input-bordered input-sm font-mono" placeholder="32 hex characters" required/></label>
<label class="form-control sm:col-span-2"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.accounts.token')}</span></div><input name="apiToken" type="password" autocomplete="off" class="input input-bordered input-sm font-mono" required/></label>
<div class="flex flex-wrap gap-2 sm:col-span-2"><button class="btn btn-primary btn-sm gap-2" type="submit">${icon('plus', 'h-4 w-4')}${t(lang, 'admin.accounts.add')}</button><button class="btn btn-outline btn-sm gap-2" type="button" id="test-account">${icon('shield', 'h-4 w-4')}${t(lang, 'admin.accounts.test')}</button></div>
</form>
<div id="account-msg" class="alert alert-slot text-sm"></div>
<p class="text-xs leading-relaxed text-base-content/50">${t(lang, 'admin.accounts.hint')}</p>
</div>
</div>
<div class="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 shadow-sm">
<div class="table-shell">
<table class="table table-sm"><thead><tr class="border-base-300/70 bg-base-200/60 text-[11px] uppercase tracking-wider text-base-content/50"><th>${t(lang, 'admin.accounts.table.account')}</th><th>${t(lang, 'admin.accounts.table.token')}</th><th>${t(lang, 'admin.accounts.table.status')}</th><th>${t(lang, 'admin.accounts.table.added')}</th><th>${t(lang, 'admin.accounts.table.actions')}</th></tr></thead><tbody id="account-rows"><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr></tbody></table>
</div>
</div>
</section>

<section id="tab-keys" class="tab-panel">
${tabHeader(lang, 'admin.nav.keys', 'admin.keys.sub')}
<div class="card mb-4 border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-4 p-5">
<form class="flex flex-col gap-3 sm:flex-row sm:items-end" id="key-form">
<label class="form-control flex-1"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.keys.name')}</span></div><input name="name" class="input input-bordered input-sm" placeholder="LobeChat" required/></label>
<button class="btn btn-primary btn-sm gap-2" type="submit">${icon('key', 'h-4 w-4')}${t(lang, 'admin.keys.create')}</button>
</form>
<div id="key-msg" class="alert alert-slot text-sm"></div>
<div id="new-key" class="hidden rounded-xl border border-primary/30 bg-primary/10 p-4">
<div class="mb-2 text-xs font-semibold text-primary">${t(lang, 'admin.keys.copyNow')}</div>
<div class="flex items-center gap-2"><code id="new-key-value" class="min-w-0 flex-1 break-all rounded-lg bg-base-100 px-3 py-2 font-mono text-xs"></code><button class="btn btn-primary btn-sm gap-1.5" id="copy-key">${icon('copy', 'h-3.5 w-3.5')}<span>${t(lang, 'common.copy')}</span></button></div>
</div>
</div>
</div>
<div class="overflow-hidden rounded-2xl border border-base-300/70 bg-base-100 shadow-sm">
<div class="table-shell">
<table class="table table-sm"><thead><tr class="border-base-300/70 bg-base-200/60 text-[11px] uppercase tracking-wider text-base-content/50"><th>${t(lang, 'admin.keys.table.key')}</th><th>${t(lang, 'admin.keys.table.status')}</th><th>${t(lang, 'admin.keys.table.lastUsed')}</th><th>${t(lang, 'admin.keys.table.created')}</th><th>${t(lang, 'admin.keys.table.actions')}</th></tr></thead><tbody id="key-rows"><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr><tr><td colspan="5" class="py-3"><div class="skeleton h-7 w-full"></div></td></tr></tbody></table>
</div>
</div>
</section>

<section id="tab-settings" class="tab-panel">
${tabHeader(lang, 'admin.nav.settings', 'admin.settings.sub')}
<form id="settings-form" class="space-y-4">
<div class="card card-sheen border border-base-300/70 bg-base-100 shadow-sm">
<div class="card-body gap-4 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('sliders', 'h-4 w-4 text-primary')} ${t(lang, 'admin.settings.runtime')}</h2>
<div class="grid gap-4 sm:grid-cols-2">
<label class="form-control"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.settings.gateway')}</span></div><input id="gateway-id" class="input input-bordered input-sm font-mono" placeholder="default"/></label>
<label class="form-control"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.settings.quotaMode')}</span></div><select id="quota-enforcement" class="select select-bordered select-sm"><option value="advisory">${t(lang, 'admin.settings.quotaMode.advisory')}</option><option value="strict">${t(lang, 'admin.settings.quotaMode.strict')}</option></select></label>
<label class="form-control"><div class="label pb-1.5"><span class="label-text text-xs font-semibold text-base-content/60">${t(lang, 'admin.settings.daily')}</span></div><input id="daily-neurons" type="number" min="1" max="10000" class="input input-bordered input-sm font-mono"/></label>
</div>
<div class="flex flex-col gap-3 rounded-xl border border-base-300/70 bg-base-200/40 p-4 sm:flex-row sm:items-center sm:justify-between">
<label class="flex cursor-pointer items-center gap-3"><input id="allow-public" type="checkbox" class="toggle toggle-primary toggle-sm"/><span class="text-sm">${t(lang, 'admin.settings.public')}</span></label>
<label class="flex cursor-pointer items-center gap-3"><input id="gateway-skip-cache" type="checkbox" class="toggle toggle-primary toggle-sm"/><span class="text-sm">${t(lang, 'admin.settings.gatewaySkipCache')}</span></label>
</div>
<p class="text-xs leading-relaxed text-base-content/50">${t(lang, 'admin.settings.quotaModeHint')} ${t(lang, 'admin.settings.quotaHint')}</p>
<div class="rounded-xl border border-base-300/70 bg-base-200/40 p-4">
<div class="text-[11px] font-semibold uppercase tracking-wider text-base-content/55">${t(lang, 'admin.settings.catalogFilters')}</div>
<div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
<label class="flex cursor-pointer items-center gap-3"><input id="hide-low-performance" type="checkbox" class="toggle toggle-primary toggle-sm"/><span class="text-sm">${t(lang, 'admin.settings.hideLowPerformance')}</span></label>
<label class="flex cursor-pointer items-center gap-3"><input id="hide-old-models" type="checkbox" class="toggle toggle-primary toggle-sm"/><span class="text-sm">${t(lang, 'admin.settings.hideOldModels')}</span></label>
</div>
<p class="mt-2 text-xs leading-relaxed text-base-content/50">${t(lang, 'admin.settings.catalogFiltersHint')}</p>
</div>
</div>
</div>
<div class="grid gap-4 lg:grid-cols-2">
<div class="card border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-3 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('layers', 'h-4 w-4 text-primary')} ${t(lang, 'admin.settings.aliases')}</h2><p class="text-xs text-base-content/50">${t(lang, 'admin.settings.aliasesHint')}</p>
<textarea id="aliases" rows="14" class="textarea textarea-bordered min-h-72 w-full font-mono text-xs leading-relaxed" spellcheck="false"></textarea>
</div></div>
<div class="card border border-base-300/70 bg-base-100 shadow-sm"><div class="card-body gap-3 p-5">
<h2 class="flex items-center gap-2 text-base font-bold">${icon('gauge', 'h-4 w-4 text-primary')} ${t(lang, 'admin.settings.benchmarks')}</h2><p class="text-xs text-base-content/50">${t(lang, 'admin.settings.benchmarksHint')}</p>
<textarea id="benchmarks" rows="14" class="textarea textarea-bordered min-h-72 w-full font-mono text-xs leading-relaxed" spellcheck="false"></textarea>
</div></div>
</div>
<div class="flex items-center gap-3"><button class="btn btn-primary gap-2 shadow-md shadow-primary/20" type="submit">${icon('check', 'h-4 w-4')}${t(lang, 'common.save')}</button></div>
<div id="settings-msg" class="alert alert-slot text-sm"></div>
</form>
</section>
</main>
</div>
</div>`;
}

export async function handleAdminPage(request, env) {
	const lang = resolveLang(request);
	const authenticated = await isAdmin(request, env);
	const setupWarning = hasAdminPassword(env)
		? ''
		: `<div class="mx-4 mt-4 lg:mx-8"><div role="alert" class="alert alert-warning text-sm">${icon('shield', 'h-4 w-4')}<span>${t(lang, 'admin.setupWarning')}</span></div></div>`;
	const body = authenticated
		? `${adminBody(lang)}${setupWarning}`
		: loginBody(lang);
	return shell({
		title: t(lang, authenticated ? 'admin.title' : 'admin.signinTitle'),
		body,
		script: authenticated ? ADMIN_SCRIPT : ADMIN_LOGIN_SCRIPT,
		authenticated,
		lang,
	});
}

export { shell, nav };
