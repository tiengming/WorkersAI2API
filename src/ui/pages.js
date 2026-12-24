import { hasAdminPassword, isAdmin } from '../auth.js';
import { clientDictionary, resolveLang, t } from './i18n.js';

const BASE_CSS = `
:root{color-scheme:light dark}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif}
.wrap{max-width:1200px;margin:0 auto;padding:0 24px}
.nav .wrap{display:flex;align-items:center;gap:14px;height:64px}
.spacer{flex:1}
.app{display:grid;grid-template-columns:216px 1fr;min-height:calc(100vh - 64px)}
.side{padding:22px 14px}
.main{padding:28px 30px 64px;min-width:0}
.tab{display:none}
.tab.active{display:block}
.hero-grid{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(330px,.78fr);gap:44px;align-items:center;padding:74px 0 60px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}
.split{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.form{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;align-items:end}
.form.inline{grid-template-columns:1fr auto}
.dlg-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:980px){.hero-grid{grid-template-columns:1fr}.cards{grid-template-columns:1fr}.app{grid-template-columns:1fr}.side{display:flex;gap:6px;overflow:auto}.main{padding:20px 18px}.split,.form,.kpis{grid-template-columns:1fr 1fr}}
@media(max-width:680px){.cards,.split,.form,.dlg-grid,.kpis{grid-template-columns:1fr}.wrap{padding:0 16px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
`;

const CLIENT_HELPERS = `
const $=(s,r=document)=>r.querySelector(s);const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=(v)=>String(v??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=window.__I18N__||{};
const T=(k,v={})=>String(I[k]??k).replace(/\\{(\\w+)\\}/g,(_,n)=>v[n]==null?'':String(v[n]));
async function api(path,opt={}){const r=await fetch(path,{...opt,headers:{'Content-Type':'application/json',...(opt.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||d.error||('HTTP '+r.status));return d}
function nf(n){return Number(n||0).toLocaleString(window.__LANG__==='zh'?'zh-CN':'en-US')}
function money(v){return Number(v)<0.01?'$'+Number(v).toFixed(4):'$'+Number(v).toFixed(3)}
function setMsg(el,text,ok=true){el.textContent=text;el.className='msg show '+(ok?'ok':'err')}
function copyText(text){return navigator.clipboard.writeText(text)}
function taskLabel(t){return T('task.'+t)}
function caps(m){const c=m.capabilities||{};return [c.reasoning&&T('cap.reasoning'),c.function_calling&&T('cap.tools'),c.vision&&T('cap.vision'),c.audio_input&&T('cap.audio_in'),c.audio_output&&T('cap.audio_out'),c.structured_output&&T('cap.json'),c.streaming&&T('cap.streaming')].filter(Boolean)}
function tier(m){return m.performance?.tier||'C'}
function priceKind(k){const key='price.'+k;return I[key]?T(key):k}
function priceOf(m){const t=m.pricing?.tokens||{};if(t.input_usd_per_million!=null||t.output_usd_per_million!=null){const i=t.input_usd_per_million!=null?money(t.input_usd_per_million):'—';const o=t.output_usd_per_million!=null?money(t.output_usd_per_million):'—';return i+' / '+o+' /M'}return m.pricing?.display||'—'}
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
	return `<!doctype html><html lang="${lang === 'zh' ? 'zh-CN' : 'en'}" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeAttr(title)}</title><meta name="description" content="${escapeAttr(description)}">
<script src="https://cdn.tailwindcss.com?plugins=daisyui"></script>
<script>
window.tailwind = {
  config: {
    darkMode: ['class','[data-theme="dark"]'],
    theme: {
      extend: {
        colors: {
          violet: {
            50:'#f5f3ff',100:'#ede9fe',200:'#ddd6fe',300:'#c4b5fd',400:'#a78bfa',
            500:'#8b5cf6',600:'#7c3aed',700:'#6d28d9',800:'#5b21b6',900:'#4c1d95'
          }
        },
        fontFamily: { sans: ['Inter','ui-sans-serif','system-ui','sans-serif'] }
      }
    },
    daisyui: {
      themes: [
        {
          light: {
            primary:'#7c3aed', 'primary-content':'#ffffff',
            secondary:'#a78bfa', 'secondary-content':'#1f1235',
            accent:'#c4b5fd', 'accent-content':'#1f1235',
            neutral:'#1f2937', 'neutral-content':'#f9fafb',
            'base-100':'#ffffff', 'base-200':'#f5f3ff', 'base-300':'#ede9fe',
            'base-content':'#1f2937',
            info:'#3b82f6', success:'#10b981', warning:'#f59e0b', error:'#ef4444'
          },
          dark: {
            primary:'#8b5cf6', 'primary-content':'#ffffff',
            secondary:'#a78bfa', 'secondary-content':'#f5f3ff',
            accent:'#c4b5fd', 'accent-content':'#1f1235',
            neutral:'#374151', 'neutral-content':'#f9fafb',
            'base-100':'#0f0a1f', 'base-200':'#1a1033', 'base-300':'#2a1f4a',
            'base-content':'#e9e4ff',
            info:'#60a5fa', success:'#34d399', warning:'#fbbf24', error:'#f87171'
          }
        }
      ]
    }
  }
};
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap">
<style>${BASE_CSS}</style></head><body>${body}
<script>window.__LANG__=${JSON.stringify(lang)};window.__I18N__=${dictionary};${authScript}
(function(){const t=localStorage.getItem('theme')||'light';document.documentElement.setAttribute('data-theme',t);document.documentElement.classList.toggle('dark',t==='dark');})();</script>
<script>${CLIENT_HELPERS}${script}</script></body></html>`;
}

function nav(lang, { status = false } = {}) {
	return `<header class="nav"><div class="wrap">
<a class="brand" href="/?lang=${lang}"><span class="mark">W</span> ${t(lang, 'brand.name')}</a>
${status ? `<span class="pill"><span class="dot" id="health-dot"></span><span id="health-text">${t(lang, 'nav.status.checking')}</span></span>` : ''}
<span class="spacer"></span>
<button class="btn btn-sm btn-ghost" onclick="(function(){const d=document.documentElement;const t=d.getAttribute('data-theme')==='dark'?'light':'dark';d.setAttribute('data-theme',t);d.classList.toggle('dark',t==='dark');localStorage.setItem('theme',t);})()">Theme</button>
<div class="lang-switch" role="group" aria-label="Language">
<a href="?lang=zh" hreflang="zh" class="${lang === 'zh' ? 'active' : ''}">${t(lang, 'nav.lang.zh')}</a>
<a href="?lang=en" hreflang="en" class="${lang === 'en' ? 'active' : ''}">${t(lang, 'nav.lang.en')}</a>
</div>
<a class="btn sm" href="/admin?lang=${lang}">${t(lang, 'nav.admin')}</a>
</div></header>`;
}

const LANDING_SCRIPT = `
const state={models:[],meta:{}};
async function load(){
  try{
    const [cat,stats]=await Promise.all([api('/api/catalog?include_paid=0'),api('/api/stats').catch(()=>({}))]);
    state.models=cat.data||[];state.meta=cat.meta||{};
    $('#health-text').textContent=state.meta.stale?T('nav.status.cached'):T('nav.status.live');
    $('#health-dot').className='dot'+(state.meta.stale?' warn':'');
    $('#stat-models').textContent=nf(state.meta.free_models??state.models.length);
    $('#stat-neurons').textContent=nf(state.meta.free_daily_neurons||10000);
    $('#stat-accounts').textContent=nf(stats.total_accounts||0);
    const pct=Number(stats.usage_percentage)||0;
    $('#stat-usage').textContent=pct.toFixed(pct>=10?0:1)+'%';
    $('#usage-fill').style.width=Math.min(100,pct)+'%';
    const daily=Number(stats.free_daily_neurons)||10000;
    const total=daily*(Number(stats.total_accounts)||0);
    $('#stat-remaining').textContent=total?nf(Math.max(0,Math.round(total*(1-pct/100)))):'—';
    $('#stat-backend').textContent=stats.quota_backend||'—';
    const authors=Object.keys(state.meta.authors||{}).length;
    $('#coverage').textContent=T('landing.coverage',{free:state.meta.free_models??state.models.length,partners:state.meta.partner_models??0,authors});
    const tasks=[...new Set(state.models.map(m=>m.task))].sort();
    $('#task-filter').innerHTML='<option value="">'+esc(T('common.allTasks'))+'</option>'+tasks.map(t=>'<option value="'+esc(t)+'">'+esc(taskLabel(t))+'</option>').join('');
    render();
  }catch(e){
    $('#health-text').textContent=T('nav.status.offline');
    $('#health-dot').className='dot off';
    const el=$('#error');el.textContent=e.message;el.className='msg show err';
  }
}
function render(){
  const q=($('#search').value||'').toLowerCase();const task=$('#task-filter').value;
  let rows=state.models.filter(m=>(!task||m.task===task)&&(!q||(m.id+' '+m.name+' '+m.description).toLowerCase().includes(q)));
  const sort=$('#sort').value;
  const cmp={performance:(a,b)=>(b.performance?.score||0)-(a.performance?.score||0),price:(a,b)=>{const av=a.pricing?.tokens?.output_usd_per_million??a.pricing?.items?.[0]?.usd??Infinity;const bv=b.pricing?.tokens?.output_usd_per_million??b.pricing?.items?.[0]?.usd??Infinity;return av-bv},context:(a,b)=>(b.context_window||0)-(a.context_window||0),name:(a,b)=>a.name.localeCompare(b.name),updated:(a,b)=>(Date.parse(b.created_at||0)||0)-(Date.parse(a.created_at||0)||0)};
  rows=[...rows].sort(cmp[sort]||cmp.performance);
  $('#model-rows').innerHTML=rows.map((m,i)=>{
    const t=m.performance||{};const c=caps(m);
    return '<tr class="model-row" data-id="'+esc(m.id)+'" tabindex="0">'+
      '<td><span class="rank">'+(t.rank||i+1)+'</span></td>'+
      '<td><div class="model-name">'+esc(m.name)+'</div><div class="model-id">'+esc(m.id)+'</div>'+(m.deprecated?'<span class="badge paid">'+esc(T('common.deprecated'))+'</span>':'')+'</td>'+
      '<td data-label="'+esc(T('landing.table.task'))+'"><span class="badge">'+esc(taskLabel(m.task))+'</span></td>'+
      '<td data-label="'+esc(T('landing.table.context'))+'" class="nowrap">'+(m.context_window?nf(m.context_window)+' tok':'—')+'</td>'+
      '<td data-label="'+esc(T('landing.table.caps'))+'">'+(c.length?c.map(x=>'<span class="badge">'+esc(x)+'</span>').join(''):'<span class="muted">—</span>')+'</td>'+
      '<td data-label="'+esc(T('landing.table.price'))+'" class="price">'+esc(priceOf(m))+'</td>'+
      '<td data-label="'+esc(T('landing.table.daily'))+'" class="nowrap">'+(m.free_daily_output_tokens?nf(m.free_daily_output_tokens)+' tok/day':'—')+'</td>'+
      '<td data-label="'+esc(T('landing.table.tier'))+'"><span class="tier '+tier(m)+'">'+tier(m)+'</span> <span class="tiny">'+(t.score??'—')+'</span></td></tr>';
  }).join('')||'<tr><td colspan="8" class="muted" style="padding:24px">'+esc(T('landing.noMatch'))+'</td></tr>';
  $('#model-count').textContent=T('landing.count',{shown:rows.length,total:state.models.length});
}
function openModel(id){
  const m=state.models.find(x=>x.id===id);if(!m)return;
  const t=m.performance||{};const c=caps(m);
  const items=(m.pricing?.items||[]).map(it=>'<li><span class="mono small">'+esc(priceKind(it.kind))+'</span><span class="price">'+(it.usd!=null?'$'+it.usd:'')+(it.neurons!=null?' · '+nf(it.neurons)+' n':'')+'</span></li>').join('')||'<li class="muted">—</li>';
  const rows=[
    [T('detail.id'),'<span class="mono">'+esc(m.id)+'</span> <button class="btn sm" data-copy-id="'+esc(m.id)+'">'+esc(T('common.copy'))+'</button>'],
    [T('detail.author'),esc(m.owned_by||m.author||'—')],
    [T('detail.task'),esc(taskLabel(m.task))],
    [T('detail.context'),m.context_window?nf(m.context_window)+' tok':'—'],
    [T('detail.maxOutput'),m.max_output_tokens?nf(m.max_output_tokens)+' tok':'—'],
    [T('detail.daily'),m.free_daily_output_tokens?nf(m.free_daily_output_tokens)+' tok/day':'—'],
    [T('detail.rank'),'#'+(t.rank||'—')+' · '+T('detail.score')+' '+(t.score??'—')+' ('+tier(m)+')'],
    [T('detail.released'),m.created?new Date(m.created*1000).toLocaleDateString(window.__LANG__==='zh'?'zh-CN':'en-US'):'—'],
  ];
  $('#dlg-head').innerHTML='<div><h3>'+esc(m.name)+'</h3><div class="model-id">'+esc(m.id)+'</div></div>'+(m.deprecated?'<span class="badge paid">'+esc(T('common.deprecated'))+'</span>':'')+'<button class="btn sm" data-close="1">'+esc(T('common.close'))+'</button>';
  $('#dlg-body').innerHTML='<dl class="dlg-grid">'+rows.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
    '<div class="dlg-section"><h4>'+esc(T('detail.caps'))+'</h4>'+(c.length?c.map(x=>'<span class="badge">'+esc(x)+'</span>').join(''):'<span class="muted">—</span>')+'</div>'+
    '<div class="dlg-section"><h4>'+esc(T('detail.price'))+'</h4><ul class="list">'+items+'</ul></div>'+
    '<div class="dlg-section"><h4>'+esc(T('detail.endpoints'))+'</h4>'+(m.endpoints||[]).map(x=>'<span class="badge">'+esc(x)+'</span>').join('')+'</div>'+
    '<div class="dlg-section"><h4>'+esc(T('detail.aliases'))+'</h4>'+(m.aliases||[]).map(x=>'<span class="badge">'+esc(x)+'</span>').join('')+'</div>'+
    '<div class="dlg-section"><a class="btn sm" href="'+esc(m.docs_url||'https://developers.cloudflare.com/workers-ai/models/')+'" target="_blank" rel="noopener">'+esc(T('detail.docs'))+'</a></div>';
  const d=$('#model-dialog');
  if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
}
$('#task-filter').addEventListener('change',render);$('#sort').addEventListener('change',render);$('#search').addEventListener('input',render);
$('#copy').addEventListener('click',async()=>{try{await copyText($('#endpoint').textContent.trim());$('#copy').textContent=T('common.copied');setTimeout(()=>$('#copy').textContent=T('common.copy'),1400)}catch{}});
$('#model-rows').addEventListener('click',e=>{const tr=e.target.closest('tr[data-id]');if(tr)openModel(tr.dataset.id)});
$('#model-rows').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const tr=e.target.closest('tr[data-id]');if(tr){e.preventDefault();openModel(tr.dataset.id)}}});
$('#model-dialog').addEventListener('click',async(e)=>{
  if(e.target===$('#model-dialog')){e.target.close();return}
  const close=e.target.closest('[data-close]');if(close){$('#model-dialog').close();return}
  const copy=e.target.closest('[data-copy-id]');if(copy){try{await copyText(copy.dataset.copyId);copy.textContent=T('common.copied')}catch{}}
});
$('#endpoint').textContent=location.origin+'/v1';
load();
`;

export async function handleLandingPage(request) {
	const lang = resolveLang(request);
	const body = `${nav(lang, { status: true })}
<main>
<section class="hero"><div class="wrap hero-grid">
<div class="hero-copy">
<p class="eyebrow">${t(lang, 'landing.eyebrow')}</p>
<h1>${t(lang, 'landing.h1')}</h1>
<p class="lead">${t(lang, 'landing.lead')}</p>
<div class="endpoint"><code id="endpoint">/v1</code><button id="copy">${t(lang, 'common.copy')}</button></div>
<p class="hero-meta" id="coverage">—</p>
<div id="error" class="msg err"></div>
</div>
<aside class="ledger" aria-label="${t(lang, 'landing.ledger.title')}">
<div class="ledger-head"><span>${t(lang, 'landing.ledger.title')}</span><span class="stamp">FREE</span></div>
<div class="ledger-big"><b id="stat-neurons">10,000</b><span>${t(lang, 'landing.stat.neurons')}</span></div>
<div class="meter" role="img" aria-label="${t(lang, 'landing.stat.usage')}"><i id="usage-fill"></i></div>
<div class="meter-labels"><span id="stat-usage">0%</span><span>${t(lang, 'landing.ledger.caption')}</span></div>
<dl class="ledger-grid">
<div><dt>${t(lang, 'landing.stat.freeModels')}</dt><dd id="stat-models">—</dd></div>
<div><dt>${t(lang, 'landing.stat.accounts')}</dt><dd id="stat-accounts">—</dd></div>
<div><dt>${t(lang, 'landing.ledger.backend')}</dt><dd id="stat-backend">—</dd></div>
<div><dt>${t(lang, 'landing.ledger.remaining')}</dt><dd id="stat-remaining">—</dd></div>
</dl>
<p class="tiny">${t(lang, 'landing.ledger.note')}</p>
</aside>
</div></section>

<section class="block" id="models"><div class="wrap">
<div class="block-head"><div><h2>${t(lang, 'landing.catalog.title')}</h2><p id="model-count">${t(lang, 'common.loading')}</p></div>
<div class="toolbar">
<input id="search" aria-label="${t(lang, 'common.search')}" placeholder="${t(lang, 'common.search')}" style="width:210px">
<select id="task-filter" aria-label="${t(lang, 'landing.table.task')}"><option value="">${t(lang, 'common.allTasks')}</option></select>
<select id="sort" aria-label="${t(lang, 'landing.table.tier')}"><option value="performance">${t(lang, 'landing.sort.performance')}</option><option value="price">${t(lang, 'landing.sort.price')}</option><option value="context">${t(lang, 'landing.sort.context')}</option><option value="updated">${t(lang, 'landing.sort.updated')}</option><option value="name">${t(lang, 'landing.sort.name')}</option></select>
</div></div>
<div class="table-wrap models-table"><table><thead><tr><th>#</th><th>${t(lang, 'landing.table.model')}</th><th>${t(lang, 'landing.table.task')}</th><th>${t(lang, 'landing.table.context')}</th><th>${t(lang, 'landing.table.caps')}</th><th>${t(lang, 'landing.table.price')}</th><th>${t(lang, 'landing.table.daily')}</th><th>${t(lang, 'landing.table.tier')}</th></tr></thead><tbody id="model-rows"><tr><td colspan="8" style="padding:24px" class="muted">${t(lang, 'common.loading')}</td></tr></tbody></table></div>
<p class="tiny" style="margin-top:10px">${t(lang, 'landing.footnote')}</p>
<p class="tiny">${t(lang, 'landing.paidNote')}</p>
</div></section>

<section class="block"><div class="wrap"><div class="cards">
<div class="card"><h3>${t(lang, 'landing.cards.vs.title')}</h3><p>${t(lang, 'landing.cards.vs.body')}</p><a href="/docs/workers-ai-vs-ai-gateway?lang=${lang}">${t(lang, 'landing.cards.vs.link')}</a></div>
<div class="card"><h3>${t(lang, 'landing.cards.api.title')}</h3><p>${t(lang, 'landing.cards.api.body')}</p><a href="/docs/api?lang=${lang}">${t(lang, 'landing.cards.api.link')}</a></div>
<div class="card"><h3>${t(lang, 'landing.cards.quota.title')}</h3><p>${t(lang, 'landing.cards.quota.body')}</p><a href="/docs/free-tier?lang=${lang}">${t(lang, 'landing.cards.quota.link')}</a></div>
</div></div></section>
</main>
<dialog id="model-dialog"><div class="dlg-head" id="dlg-head"></div><div class="dlg-body" id="dlg-body"></div></dialog>
<footer><div class="wrap">${t(lang, 'landing.footer')}</div></footer>`;
	return shell({
		title: t(lang, 'landing.title'),
		description: t(lang, 'landing.metaDesc'),
		body,
		script: LANDING_SCRIPT,
		lang,
	});
}

const ADMIN_LOGIN_SCRIPT = `
$('#login-form').addEventListener('submit',async(e)=>{e.preventDefault();try{await api('/api/auth/login',{method:'POST',body:JSON.stringify({password:$('#password').value})});location.reload()}catch(err){const m=$('#login-msg');m.textContent=err.message;m.className='msg show err'}});
`;

const ADMIN_SCRIPT = `
const state={overview:null,catalog:null,tab:'overview'};
async function boot(){
  if(!window.__AUTHENTICATED__)return;
  $('#logout').addEventListener('click',async()=>{await api('/api/auth/logout',{method:'POST'});location.reload()});
  $$('.side button[data-tab]').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
  bindOverview();bindModels();bindAccounts();bindKeys();bindSettings();
  await Promise.all([loadOverview(),loadModels()]);
}
function switchTab(tab){state.tab=tab;$$('.side button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$$('.tab').forEach(t=>t.classList.toggle('active',t.id==='tab-'+tab));if(tab==='usage')loadOverview();if(tab==='models')loadModels();if(tab==='accounts')loadAccounts();if(tab==='keys')loadKeys();if(tab==='settings')loadSettings()}
async function loadOverview(){
  try{const d=await api('/api/admin/overview');state.overview=d;const u=d.usage;
    $('#kpi-used').textContent=nf(u.totalNeuronsToday);$('#kpi-limit').textContent=nf(u.totalLimit);$('#kpi-remaining').textContent=nf(u.remainingNeurons);$('#kpi-accounts').textContent=nf(u.totalAccounts);
    $('#usage-pct').textContent=(u.usagePercentage||0)+'%';$('#usage-bar').style.width=Math.min(100,u.usagePercentage||0)+'%';
    $('#usage-note').textContent=T('admin.quota.note',{used:nf(u.totalNeuronsToday),reserved:nf(u.reservedNeurons),cloud:nf(u.cloudNeuronsToday),backend:u.quotaBackend});
    $('#account-usage').innerHTML=(u.accounts||[]).map(a=>'<li><span>'+esc(a.name)+'<br><span class="tiny mono">'+esc(a.accountId)+'</span></span><span class="price">'+nf(a.used)+' / '+nf(a.limit)+(a.error?' <span class="badge paid">error</span>':'')+'</span></li>').join('')||'<li class="muted">'+esc(T('admin.noAccounts'))+'</li>';
    $('#model-usage').innerHTML=(u.modelsToday||[]).slice(0,8).map(m=>'<li><span class="mono small">'+esc(m.model)+'</span><span class="price">'+nf(m.neurons)+' n</span></li>').join('')||'<li class="muted">'+esc(T('admin.noUsage'))+'</li>';
    $('#env-info').innerHTML='<dt>'+T('admin.env.version')+'</dt><dd>'+esc(d.version)+'</dd><dt>'+T('admin.env.kv')+'</dt><dd>'+(d.environment.kv?T('common.bound'):T('common.missing'))+'</dd><dt>'+T('admin.env.quota')+'</dt><dd>'+esc(d.environment.quota)+'</dd><dt>'+T('admin.env.maxDaily')+'</dt><dd>'+nf(d.environment.maxDailyNeurons)+'</dd><dt>'+T('admin.env.adminPassword')+'</dt><dd>'+(d.environment.adminPassword?T('common.set'):T('common.missing'))+'</dd>';
  }catch(e){location.reload()}
}
function bindOverview(){$('#refresh-usage').addEventListener('click',async(e)=>{const btn=e.target;btn.disabled=true;btn.textContent=T('common.refreshing');try{const d=await api('/api/admin/usage?force=1');$('#usage-note').textContent=T('admin.quota.refreshed',{local:nf(d.totalNeuronsToday),cloud:nf(d.cloudNeuronsToday)});await loadOverview()}catch(err){alert(err.message)}finally{btn.disabled=false;btn.textContent=T('admin.quota.refresh')}})}
async function loadModels(){
  try{const cat=await api('/api/admin/catalog');state.catalog=cat;
    $('#catalog-meta').textContent=T('admin.models.source',{source:cat.meta.source||'?',free:cat.meta.free_models||0,paid:cat.meta.paid_models||0,deprecated:cat.meta.deprecated_models||0,time:new Date(cat.meta.fetched_at).toLocaleString()});
    $('#catalog-coverage').textContent=T('admin.models.coverage',{partner:cat.meta.partner_models||0,authors:Object.keys(cat.meta.authors||{}).length,tasks:Object.keys(cat.meta.tasks||{}).length});
    const tasks=[...new Set(cat.data.map(m=>m.task))].sort();
    $('#model-task').innerHTML='<option value="">'+esc(T('common.allTasks'))+'</option>'+tasks.map(t=>'<option value="'+esc(t)+'">'+esc(taskLabel(t))+'</option>').join('');
    renderAdminModels();
  }catch(e){$('#catalog-meta').textContent=e.message}
}
function renderAdminModels(){
  const cat=state.catalog;if(!cat)return;const q=($('#model-search').value||'').toLowerCase();const task=$('#model-task').value;const paid=$('#model-paid').checked;
  let models=cat.data.filter(m=>(!task||m.task===task)&&(paid||m.free)&&(!q||(m.id+' '+m.name+' '+m.description).toLowerCase().includes(q)));
  models=models.map((m,i)=>({...m,performance:{...(m.performance||{}),rank:i+1}}));
  $('#admin-model-rows').innerHTML=models.map(m=>{
    const t=m.performance||{};
    return '<tr><td><span class="rank">'+(t.rank||'—')+'</span></td><td><div class="model-name">'+esc(m.name)+'</div><div class="model-id">'+esc(m.id)+'</div>'+(m.requires_paid?'<span class="badge paid">'+esc(T('common.paidOnly'))+'</span>':'')+(m.deprecated?'<span class="badge paid">'+esc(T('common.deprecated'))+'</span>':'')+'</td>'+
    '<td data-label="'+esc(T('landing.table.task'))+'"><span class="badge">'+esc(taskLabel(m.task))+'</span></td><td data-label="'+esc(T('landing.table.context'))+'" class="nowrap">'+(m.context_window?nf(m.context_window):'—')+'</td><td data-label="'+esc(T('landing.table.caps'))+'">'+caps(m).map(x=>'<span class="badge">'+esc(x)+'</span>').join('')+'</td>'+
    '<td data-label="'+esc(T('landing.table.price'))+'" class="price">'+esc(priceOf(m))+'</td><td data-label="'+esc(T('landing.table.neurons'))+'" class="nowrap">'+nf(m.pricing?.tokens?.output_neurons_per_million)+' n/M</td><td data-label="'+esc(T('landing.table.tier'))+'"><span class="tier '+tier(m)+'">'+tier(m)+'</span> '+(t.score??'—')+'</td></tr>';
  }).join('')||'<tr><td colspan="8" class="muted" style="padding:20px">'+esc(T('admin.models.noMatch'))+'</td></tr>';
  $('#admin-model-count').textContent=T('admin.models.count',{n:models.length});
}
function bindModels(){
  ['#model-search','#model-task','#model-paid'].forEach(s=>$(s)?.addEventListener('input',renderAdminModels));
  $('#refresh-catalog').addEventListener('click',async(e)=>{const btn=e.target;btn.disabled=true;btn.textContent=T('common.refreshing');try{state.catalog=await api('/api/admin/catalog/refresh',{method:'POST'});renderAdminModels();$('#catalog-meta').textContent=T('admin.models.source',{source:state.catalog.meta.source,free:state.catalog.meta.free_models||0,paid:state.catalog.meta.paid_models||0,deprecated:state.catalog.meta.deprecated_models||0,time:new Date(state.catalog.meta.fetched_at).toLocaleString()});$('#catalog-coverage').textContent=T('admin.models.coverage',{partner:state.catalog.meta.partner_models||0,authors:Object.keys(state.catalog.meta.authors||{}).length,tasks:Object.keys(state.catalog.meta.tasks||{}).length})}catch(err){alert(err.message)}finally{btn.disabled=false;btn.textContent=T('admin.models.refresh')}});
}
async function loadAccounts(){
  try{const d=await api('/api/admin/accounts');$('#account-rows').innerHTML=d.accounts.map(a=>'<tr><td><div class="model-name">'+esc(a.name)+'</div><div class="model-id">'+esc(a.accountId)+'</div></td><td class="mono tiny">'+esc(a.tokenPreview)+'</td><td><span class="badge '+(a.status==='active'?'':'paid')+'">'+esc(a.status==='active'?T('common.active'):T('common.disabled'))+'</span></td><td>'+new Date(a.createdAt).toLocaleDateString()+'</td><td class="row-actions"><button class="btn sm" data-toggle-account="'+esc(a.id)+'" data-status="'+(a.status==='active'?'disabled':'active')+'">'+(a.status==='active'?T('common.disable'):T('common.enable'))+'</button><button class="btn sm danger" data-del-account="'+esc(a.id)+'">'+T('common.delete')+'</button></td></tr>').join('')||'<tr><td colspan="5" class="muted" style="padding:20px">'+esc(T('admin.accounts.noAccounts'))+'</td></tr>';
    $$('[data-del-account]').forEach(b=>b.onclick=async()=>{if(!confirm(T('admin.accounts.confirm')))return;await api('/api/admin/accounts/'+encodeURIComponent(b.dataset.delAccount),{method:'DELETE'});loadAccounts();loadOverview()});
    $$('[data-toggle-account]').forEach(b=>b.onclick=async()=>{await api('/api/admin/accounts/'+encodeURIComponent(b.dataset.toggleAccount),{method:'PATCH',body:JSON.stringify({status:b.dataset.status})});loadAccounts()});
  }catch(e){alert(e.message)}
}
function bindAccounts(){
  $('#account-form').addEventListener('submit',async(e)=>{e.preventDefault();const f=new FormData(e.target);try{await api('/api/admin/accounts',{method:'POST',body:JSON.stringify({name:f.get('name'),accountId:f.get('accountId'),apiToken:f.get('apiToken')})});setMsg($('#account-msg'),T('admin.accounts.added'),true);e.target.reset();loadAccounts();loadOverview()}catch(err){setMsg($('#account-msg'),err.message,false)}});
  $('#test-account').addEventListener('click',async()=>{const f=new FormData($('#account-form'));try{const d=await api('/api/admin/accounts/test',{method:'POST',body:JSON.stringify({accountId:f.get('accountId'),apiToken:f.get('apiToken')})});setMsg($('#account-msg'),d.ok?T('admin.accounts.tokenWorks',{n:d.models}):(d.error||'Token failed'),d.ok)}catch(err){setMsg($('#account-msg'),err.message,false)}});
}
async function loadKeys(){
  try{const d=await api('/api/admin/keys');$('#key-rows').innerHTML=d.keys.map(k=>'<tr><td><div class="model-name">'+esc(k.name)+'</div><div class="model-id">'+esc(k.prefix)+'…'+esc(k.last4)+'</div></td><td><span class="badge '+(k.enabled?'':'paid')+'">'+(k.enabled?T('common.active'):T('common.disabled'))+'</span></td><td class="tiny">'+(k.lastUsedAt?new Date(k.lastUsedAt).toLocaleString():T('common.never'))+'</td><td>'+new Date(k.createdAt).toLocaleDateString()+'</td><td class="row-actions"><button class="btn sm" data-toggle-key="'+esc(k.id)+'" data-enabled="'+(!k.enabled)+'">'+(k.enabled?T('common.disable'):T('common.enable'))+'</button><button class="btn sm danger" data-del-key="'+esc(k.id)+'">'+T('common.delete')+'</button></td></tr>').join('')||'<tr><td colspan="5" class="muted" style="padding:20px">'+esc(T('admin.keys.noKeys'))+'</td></tr>';
    $$('[data-del-key]').forEach(b=>b.onclick=async()=>{if(!confirm(T('admin.keys.confirm')))return;await api('/api/admin/keys/'+encodeURIComponent(b.dataset.delKey),{method:'DELETE'});loadKeys()});
    $$('[data-toggle-key]').forEach(b=>b.onclick=async()=>{await api('/api/admin/keys/'+encodeURIComponent(b.dataset.toggleKey),{method:'PATCH',body:JSON.stringify({enabled:b.dataset.enabled==='true'})});loadKeys()});
  }catch(e){alert(e.message)}
}
function bindKeys(){
  $('#key-form').addEventListener('submit',async(e)=>{e.preventDefault();const f=new FormData(e.target);try{const d=await api('/api/admin/keys',{method:'POST',body:JSON.stringify({name:f.get('name')})});e.target.reset();$('#new-key').style.display='block';$('#new-key-value').textContent=d.plaintext;setMsg($('#key-msg'),T('admin.keys.created'),true);loadKeys()}catch(err){setMsg($('#key-msg'),err.message,false)}});
  $('#copy-key').addEventListener('click',async()=>{await copyText($('#new-key-value').textContent);$('#copy-key').textContent=T('common.copied');setTimeout(()=>$('#copy-key').textContent=T('common.copy'),1200)});
}
async function loadSettings(){
  try{const d=await api('/api/admin/settings');const s=d.settings;
    $('#gateway-id').value=s.gatewayId||'';$('#allow-public').checked=!!s.allowPublic;$('#daily-neurons').value=s.dailyNeurons||10000;$('#default-max').value=s.defaultMaxOutputTokens||1024;
    $('#aliases').value=JSON.stringify(s.aliases||{},null,2);$('#benchmarks').value=JSON.stringify(s.benchmarks||{},null,2);
  }catch(e){alert(e.message)}
}
function bindSettings(){
  $('#settings-form').addEventListener('submit',async(e)=>{e.preventDefault();
    let aliases,benchmarks;try{aliases=JSON.parse($('#aliases').value||'{}');benchmarks=JSON.parse($('#benchmarks').value||'{}')}catch(err){setMsg($('#settings-msg'),T('admin.settings.invalidJson',{error:err.message}),false);return}
    try{await api('/api/admin/settings',{method:'PUT',body:JSON.stringify({gatewayId:$('#gateway-id').value,allowPublic:$('#allow-public').checked,dailyNeurons:Number($('#daily-neurons').value),defaultMaxOutputTokens:Number($('#default-max').value),aliases,benchmarks})});setMsg($('#settings-msg'),T('admin.settings.saved'),true);loadOverview()}catch(err){setMsg($('#settings-msg'),err.message,false)}});
}
boot();
`;

function loginBody(lang) {
	return `<div class="login"><div class="card">
<div class="brand" style="margin-bottom:18px"><span class="mark">W</span> ${t(lang, 'brand.name')}</div>
<h2 style="font-size:22px;letter-spacing:-.03em;margin:0 0 4px">${t(lang, 'admin.login.title')}</h2>
<p class="sub" style="margin:0 0 18px">${t(lang, 'admin.login.sub')}</p>
<form id="login-form"><label class="field"><span>${t(lang, 'admin.login.password')}</span><input type="password" id="password" autocomplete="current-password" required autofocus></label>
<button class="btn primary" style="width:100%" type="submit">${t(lang, 'admin.login.submit')}</button></form>
<div id="login-msg" class="msg"></div>
<p class="tiny" style="margin-top:16px"><a href="/?lang=${lang}">${t(lang, 'admin.login.back')}</a></p>
</div></div>`;
}

function adminBody(lang) {
	return `${nav(lang)}
<div class="app">
<aside class="side">
<button data-tab="overview" class="active">${t(lang, 'admin.nav.overview')}</button>
<button data-tab="models">${t(lang, 'admin.nav.models')}</button>
<button data-tab="accounts">${t(lang, 'admin.nav.accounts')}</button>
<button data-tab="keys">${t(lang, 'admin.nav.keys')}</button>
<button data-tab="settings">${t(lang, 'admin.nav.settings')}</button>
<button id="logout" style="margin-top:14px;color:var(--bad)">${t(lang, 'admin.nav.logout')}</button>
</aside>
<main class="main">
<section id="tab-overview" class="tab active">
<h2>${t(lang, 'admin.overview.title')}</h2><p class="sub">${t(lang, 'admin.overview.sub')}</p>
<div class="kpis"><div class="kpi"><b id="kpi-used">—</b><span>${t(lang, 'admin.kpi.used')}</span></div><div class="kpi"><b id="kpi-limit">—</b><span>${t(lang, 'admin.kpi.limit')}</span></div><div class="kpi"><b id="kpi-remaining">—</b><span>${t(lang, 'admin.kpi.remaining')}</span></div><div class="kpi"><b id="kpi-accounts">—</b><span>${t(lang, 'admin.kpi.accounts')}</span></div></div>
<div class="split">
<div class="card"><h3>${t(lang, 'admin.quota.title')} <span id="usage-pct" class="muted"></span></h3><div class="usage-bar"><i id="usage-bar"></i></div><p class="tiny" id="usage-note" style="margin-top:10px"></p><button class="btn sm" id="refresh-usage" style="margin-top:10px">${t(lang, 'admin.quota.refresh')}</button></div>
<div class="card"><h3>${t(lang, 'admin.env.title')}</h3><dl class="kv" id="env-info"></dl></div>
</div>
<div class="split" style="margin-top:16px">
<div class="card"><h3>${t(lang, 'admin.perAccount.title')}</h3><ul class="list" id="account-usage"><li class="muted">${t(lang, 'common.loading')}</li></ul></div>
<div class="card"><h3>${t(lang, 'admin.topModels.title')}</h3><ul class="list" id="model-usage"><li class="muted">${t(lang, 'common.loading')}</li></ul></div>
</div>
</section>

<section id="tab-models" class="tab">
<h2>${t(lang, 'admin.nav.models')}</h2><p class="sub" id="catalog-meta">${t(lang, 'common.loading')}</p>
<div class="toolbar"><input id="model-search" placeholder="${t(lang, 'common.search')}" style="width:220px"><select id="model-task"><option value="">${t(lang, 'common.allTasks')}</option></select><label class="pill"><input type="checkbox" id="model-paid" style="width:auto;margin-right:4px"> ${t(lang, 'admin.models.includePaid')}</label><button class="btn sm" id="refresh-catalog">${t(lang, 'admin.models.refresh')}</button><span class="tiny" id="admin-model-count"></span></div>
<p class="tiny" id="catalog-coverage" style="margin:10px 0 0"></p>
<div class="table-wrap models-table" style="margin-top:12px"><table><thead><tr><th>#</th><th>${t(lang, 'landing.table.model')}</th><th>${t(lang, 'landing.table.task')}</th><th>${t(lang, 'landing.table.context')}</th><th>${t(lang, 'landing.table.caps')}</th><th>${t(lang, 'landing.table.price')}</th><th>${t(lang, 'landing.table.neurons')}</th><th>${t(lang, 'landing.table.tier')}</th></tr></thead><tbody id="admin-model-rows"></tbody></table></div>
<p class="tiny" style="margin-top:10px">${t(lang, 'admin.models.footnote')}</p>
</section>

<section id="tab-accounts" class="tab">
<h2>${t(lang, 'admin.nav.accounts')}</h2><p class="sub">${t(lang, 'admin.accounts.sub')}</p>
<div class="card" style="margin-bottom:16px"><h3>${t(lang, 'admin.accounts.addTitle')}</h3>
<form class="form" id="account-form">
<label class="field"><span>${t(lang, 'admin.accounts.name')}</span><input name="name" placeholder="Personal" required></label>
<label class="field"><span>${t(lang, 'admin.accounts.accountId')}</span><input name="accountId" placeholder="32 hex characters" required></label>
<label class="field wide"><span>${t(lang, 'admin.accounts.token')}</span><input name="apiToken" type="password" autocomplete="off" required></label>
<div class="row-actions wide"><button class="btn primary" type="submit">${t(lang, 'admin.accounts.add')}</button><button class="btn" type="button" id="test-account">${t(lang, 'admin.accounts.test')}</button></div>
</form><div id="account-msg" class="msg"></div>
<p class="tiny">${t(lang, 'admin.accounts.hint')}</p></div>
<div class="table-wrap"><table><thead><tr><th>${t(lang, 'admin.accounts.table.account')}</th><th>${t(lang, 'admin.accounts.table.token')}</th><th>${t(lang, 'admin.accounts.table.status')}</th><th>${t(lang, 'admin.accounts.table.added')}</th><th>${t(lang, 'admin.accounts.table.actions')}</th></tr></thead><tbody id="account-rows"></tbody></table></div>
</section>

<section id="tab-keys" class="tab">
<h2>${t(lang, 'admin.nav.keys')}</h2><p class="sub">${t(lang, 'admin.keys.sub')}</p>
<div class="card" style="margin-bottom:16px"><form class="form inline" id="key-form"><label class="field"><span>${t(lang, 'admin.keys.name')}</span><input name="name" placeholder="LobeChat" required></label><button class="btn primary" type="submit">${t(lang, 'admin.keys.create')}</button></form><div id="key-msg" class="msg"></div>
<div id="new-key" style="display:none;margin-top:8px"><div class="note"><div class="tiny" style="margin-bottom:6px">${t(lang, 'admin.keys.copyNow')}</div><div style="display:flex;gap:8px;align-items:center"><code id="new-key-value" style="word-break:break-all;flex:1"></code><button class="btn sm" id="copy-key">${t(lang, 'common.copy')}</button></div></div></div></div>
<div class="table-wrap"><table><thead><tr><th>${t(lang, 'admin.keys.table.key')}</th><th>${t(lang, 'admin.keys.table.status')}</th><th>${t(lang, 'admin.keys.table.lastUsed')}</th><th>${t(lang, 'admin.keys.table.created')}</th><th>${t(lang, 'admin.keys.table.actions')}</th></tr></thead><tbody id="key-rows"></tbody></table></div>
</section>

<section id="tab-settings" class="tab">
<h2>${t(lang, 'admin.nav.settings')}</h2><p class="sub">${t(lang, 'admin.settings.sub')}</p>
<form id="settings-form">
<div class="card" style="margin-bottom:16px"><h3>${t(lang, 'admin.settings.runtime')}</h3><div class="form">
<label class="field"><span>${t(lang, 'admin.settings.gateway')}</span><input id="gateway-id" placeholder="default"></label>
<label class="field"><span>${t(lang, 'admin.settings.daily')}</span><input id="daily-neurons" type="number" min="1" max="10000"></label>
<label class="field"><span>${t(lang, 'admin.settings.defaultMax')}</span><input id="default-max" type="number" min="1" max="131072"></label>
<label class="field"><span>${t(lang, 'admin.settings.public')}</span><input id="allow-public" type="checkbox" style="width:auto"></label>
</div><p class="tiny">${t(lang, 'admin.settings.quotaHint')}</p></div>
<div class="card" style="margin-bottom:16px"><h3>${t(lang, 'admin.settings.aliases')}</h3><p class="tiny">${t(lang, 'admin.settings.aliasesHint')}</p><textarea id="aliases"></textarea></div>
<div class="card" style="margin-bottom:16px"><h3>${t(lang, 'admin.settings.benchmarks')}</h3><p class="tiny">${t(lang, 'admin.settings.benchmarksHint')}</p><textarea id="benchmarks"></textarea></div>
<div class="row-actions"><button class="btn primary" type="submit">${t(lang, 'common.save')}</button></div><div id="settings-msg" class="msg"></div>
</form>
</section>
</main></div>`;
}

export async function handleAdminPage(request, env) {
	const lang = resolveLang(request);
	const authenticated = await isAdmin(request, env);
	const setupWarning = hasAdminPassword(env)
		? ''
		: `<div class="note" style="margin:16px 24px">${t(lang, 'admin.setupWarning')}</div>`;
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
