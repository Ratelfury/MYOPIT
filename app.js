'use strict';
/* Ordres permanents PIT – appli hors ligne. Contenu : content.js (généré depuis le manuel Word). */
const M = window.MANUEL;
const PAGES = M.pages;
const BY_ID = Object.fromEntries(PAGES.map(p => [p.id, p]));
const OPS = PAGES.filter(p => p.kind === 'op');
const FTS = PAGES.filter(p => p.kind === 'ft');
const DOCS = PAGES.filter(p => p.kind === 'doc');
const $ = s => document.querySelector(s);
const main = $('#main'), topEl = $('#top'), side = $('#side');

/* ---------- réglages (mémorisés sur l'appareil) ---------- */
const KEY = 'myopit-v1';
let S = {theme: 'dark', fs: 17, fav: [], opView: 'num'};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function applyTheme() {
  const dark = S.theme === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : S.theme !== 'light';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#272138' : '#ECE8F0';
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  reglerOutils();
}

/* ---------- outils ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/’/g, "'");
const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  star: f => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>`,
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  op: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M12 8.5v6M9 11.5h6" stroke-linecap="round"/></svg>',
  ft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5l3 3M6 18l2.5-.5 9-9-2-2-9 9z"/><path d="M4 21h16"/></svg>',
  calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7M8.5 12h.1M12 12h.1M15.5 12h.1M8.5 16.5h.1M12 16.5h.1M15.5 16.5h.1"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/></svg>',
};
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3500); }

function item(p, cur) {
  const fav = S.fav.includes(p.id);
  return `<a class="item${cur === p.id ? ' cur' : ''}" href="#/${p.id}">${p.code ? `<span class="code">${esc(p.code)}</span>` : ''}<span class="t">${esc(p.title)}</span>${fav ? `<span class="star" aria-label="favori">★</span>` : ''}</a>`;
}

/* ---------- barre du haut ---------- */
function setTop({title, back, page, retour}) {
  let html = '<div class="topin">';
  if (back) html += `<button class="icon" id="back" aria-label="Retour">${ICON.back}</button>`;
  html += `<h1>${esc(title)}</h1>`;
  if (page) {
    const fav = S.fav.includes(page.id);
    html += `<button class="icon${fav ? ' on' : ''}" id="favbtn" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${ICON.star(fav)}</button>`;
  } else {
    html += `<a class="icon" href="#/recherche" aria-label="Rechercher">${ICON.search}</a>`;
  }
  html += '</div>';
  const heads = page ? page.sections.filter(s => s.h) : [];
  if (heads.length > 1) html += '<div class="chips" id="chips">' + heads.map(s => `<button data-sec="${s.id}">${esc(chipLabel(s.h))}</button>`).join('') + '</div>';
  topEl.innerHTML = html;
  const b = $('#back');
  if (b) b.onclick = () => (history.length > 1 && lastListRoute) ? history.back() : go(retour ? retour : page && page.kind === 'ft' ? '#/fiches' : page && page.kind === 'doc' ? '#/infos' : '#/');
  const f = $('#favbtn');
  if (f) f.onclick = () => {
    S.fav = S.fav.includes(page.id) ? S.fav.filter(x => x !== page.id) : [...S.fav, page.id];
    save(); setTop({title, back, page}); bindChips(); renderSide(page.id);
    toast(S.fav.includes(page.id) ? 'Ajouté aux favoris' : 'Retiré des favoris');
  };
}
function chipLabel(h) {
  const short = {'Objectif(s)': 'Objectifs', 'Champ d’application, définitions': 'Champ d’application'};
  if (short[h]) return short[h];
  return h.length > 42 ? h.slice(0, 40).trim() + '…' : h;
}
function bindChips() {
  const c = $('#chips'); if (!c) return;
  c.onclick = e => {
    const b = e.target.closest('button[data-sec]'); if (!b) return;
    const el = document.getElementById('s-' + b.dataset.sec);
    if (el) el.scrollIntoView({behavior: 'smooth', block: 'start'});
  };
}
function trackChips() {
  const c = $('#chips'); if (!c) return;
  const secs = [...main.querySelectorAll('.sec[id]')];
  const off = topEl.getBoundingClientRect().bottom + 8;
  let cur = secs[0];
  for (const s of secs) if (s.getBoundingClientRect().top <= off) cur = s;
  const id = cur && cur.id.slice(2);
  c.querySelectorAll('button').forEach(b => {
    const on = b.dataset.sec === id;
    if (on && !b.classList.contains('cur')) b.scrollIntoView({block: 'nearest', inline: 'center'});
    b.classList.toggle('cur', on);
  });
}

/* ---------- vues ---------- */
function viewOps() {
  setTop({title: 'Ordres permanents'});
  let h = `<div class="seg" role="group" aria-label="Classement"><button data-v="num" aria-pressed="${S.opView === 'num'}">Par numéro</button><button data-v="sys" aria-pressed="${S.opView === 'sys'}">Par système</button></div>`;
  const favs = S.fav.map(id => BY_ID[id]).filter(Boolean);
  if (favs.length) h += `<div class="grouph">Favoris</div><div class="list">${favs.map(p => item(p)).join('')}</div>`;
  if (S.opView === 'sys') {
    for (const [name, nums] of M.systems) h += `<div class="grouph">${esc(name)}</div><div class="list">${nums.map(n => item(BY_ID['op-' + n])).join('')}</div>`;
  } else {
    h += `<div class="grouph">Tous les OP</div><div class="list">${OPS.map(p => item(p)).join('')}</div>`;
  }
  main.innerHTML = h;
  main.querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.opView = b.dataset.v; save(); viewOps(); };
}
function viewFts() {
  setTop({title: 'Fiches techniques'});
  let h = '';
  for (const [letter, name] of M.ftGroups) {
    const list = FTS.filter(p => p.code[0] === letter);
    if (list.length) h += `<div class="grouph">${letter} · ${esc(name)}</div><div class="list">${list.map(p => item(p)).join('')}</div>`;
  }
  main.innerHTML = h;
}
function viewInfos() {
  setTop({title: 'Infos et réglages'});
  const ch = (on, label, attrs) => `<button class="choice" aria-pressed="${on}" ${attrs}>${label}</button>`;
  main.innerHTML = `
    <div class="grouph">Documents du manuel</div><div class="list">${DOCS.map(p => item(p)).join('')}</div>
    <div class="grouph">Affichage</div>
    <div class="group"><h2>Thème</h2><div class="choices">${[['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Auto']].map(([k, l]) => ch(S.theme === k, l, `data-theme-set="${k}"`)).join('')}</div></div>
    <div class="group"><h2>Taille du texte</h2><div class="choices">${[[15, 'Petit'], [17, 'Normal'], [19, 'Grand'], [21, 'Très grand']].map(([k, l]) => ch(S.fs === k, l, `data-fs="${k}"`)).join('')}</div></div>
    <div class="grouph">Version</div>
    <p class="small">${esc(M.meta.source)} · ${esc(M.meta.cluster)}<br>OP : version ${esc(M.meta.opVersion)} · Fiches techniques : version ${esc(M.meta.ftVersion)}<br>Application : ${esc(window.APP_VERSION || '')}</p>
    <p class="small muted">Consultation hors ligne : après la première ouverture, tout le manuel reste disponible sans réseau. Les mises à jour se téléchargent automatiquement dès que l’appareil est connecté.</p>`;
  main.onclick = e => {
    const t = e.target.closest('[data-theme-set]'), f = e.target.closest('[data-fs]');
    if (t) { S.theme = t.dataset.themeSet; save(); applyTheme(); viewInfos(); }
    if (f) { S.fs = +f.dataset.fs; save(); applyTheme(); viewInfos(); }
  };
}

let searchQ = '';
function viewSearch(q) {
  if (q != null) searchQ = q;
  setTop({title: 'Rechercher'});
  main.innerHTML = `<div class="searchbox"><input id="q" type="search" placeholder="Mot-clé, médicament, OP 5, A1…" autocomplete="off" enterkeyhint="search" value="${esc(searchQ)}"></div><div id="results"></div>`;
  const inp = $('#q');
  const run = () => { searchQ = inp.value; history.replaceState(null, '', '#/recherche' + (searchQ ? '?q=' + encodeURIComponent(searchQ) : '')); renderResults(); };
  inp.oninput = run;
  renderResults();
  if (!searchQ) setTimeout(() => inp.focus(), 50);
}
function terms(q) { return norm(q).split(/[\s,;]+/).filter(t => t.length > 0); }
function renderResults() {
  const box = $('#results'); const ts = terms(searchQ);
  if (!ts.length) { box.innerHTML = '<p class="empty">Tapez un mot (ex. « adrénaline », « Glasgow », « OP 19 », « intra-osseuse »). Les accents ne sont pas nécessaires.</p>'; return; }
  const out = [];
  const qn = norm(searchQ).trim();
  for (const p of PAGES) {
    const titleHit = ts.every(t => p.nt.includes(t));
    let best = 0;
    for (const s of p.sections) {
      const all = p.nt + ' ' + s.n;
      if (!ts.every(t => all.includes(t))) continue;
      let score = 1 + ts.reduce((a, t) => a + (s.n.split(t).length - 1), 0) * .1;
      if (titleHit) score += 50;
      if (norm(s.h).includes(qn)) score += 8;
      if (s.n.includes(qn)) score += 4;
      out.push({p, s, score});
      best++;
    }
    if (titleHit && !best) out.push({p, s: null, score: 60});
  }
  out.sort((a, b) => b.score - a.score);
  const calcs = chercherOutils(ts);
  if (!out.length && !calcs) { box.innerHTML = '<p class="empty">Aucun résultat.</p>'; return; }
  const shown = out.slice(0, 60);
  box.innerHTML = calcs + (!out.length ? '' : `<p class="small muted">${out.length} résultat${out.length > 1 ? 's' : ''}${out.length > 60 ? ' (60 premiers affichés)' : ''}</p>`) + shown.map(({p, s}) =>
    `<a class="res" href="#/${p.id}${s ? '/' + s.id : ''}?q=${encodeURIComponent(searchQ)}"><b class="c">${esc(p.code || 'Doc')}</b> ${hl(p.title, ts)}${s && s.h ? `<span class="h">${hl(s.h, ts)}</span>` : ''}${s ? `<span class="s">${snippet(s.text, ts)}</span>` : ''}</a>`).join('');
}
function hl(text, ts) {
  // surligne les termes dans un texte brut (insensible aux accents)
  const n = norm(text); const marks = new Array(text.length).fill(false);
  for (const t of ts) { let i = n.indexOf(t); while (i >= 0) { for (let k = i; k < i + t.length; k++) marks[k] = true; i = n.indexOf(t, i + t.length); } }
  let out = '', on = false;
  for (let i = 0; i < text.length; i++) {
    if (marks[i] !== on) { out += marks[i] ? '<mark>' : '</mark>'; on = marks[i]; }
    out += esc(text[i]);
  }
  return out + (on ? '</mark>' : '');
}
function snippet(text, ts) {
  const n = norm(text); let i = -1;
  for (const t of ts) { const j = n.indexOf(t); if (j >= 0 && (i < 0 || j < i)) i = j; }
  if (i < 0) i = 0;
  const a = Math.max(0, i - 60), b = Math.min(text.length, i + 140);
  return (a ? '…' : '') + hl(text.slice(a, b), ts) + (b < text.length ? '…' : '');
}

function viewPage(p, secId, q) {
  setTop({title: (p.code ? p.code + ' · ' : '') + p.title, back: true, page: p});
  const list = p.kind === 'op' ? OPS : p.kind === 'ft' ? FTS : DOCS;
  const i = list.indexOf(p), prev = list[i - 1], next = list[i + 1];
  let h = `<div class="phead">${p.code ? `<span class="code">${esc(p.code)}</span>` : ''}<h2>${esc(p.title)}</h2>${p.version ? `<div class="small muted">Version ${esc(p.version)}</div>` : ''}</div>`;
  for (const s of p.sections) h += `<section class="sec" id="s-${s.id}">${s.h ? `<h3>${esc(s.h)}</h3>` : ''}<div class="content">${s.html}</div>${liensOutils(p.id, s.id)}</section>`;
  h += '<nav class="pager">' + (prev ? `<a href="#/${prev.id}"><small>← Précédent</small>${esc((prev.code ? prev.code + ' · ' : '') + prev.title)}</a>` : '') +
       (next ? `<a class="next" href="#/${next.id}"><small>Suivant →</small>${esc((next.code ? next.code + ' · ' : '') + next.title)}</a>` : '') + '</nav>';
  h += `<p class="foot">${esc(M.meta.cluster)} · Rédaction : GT PIT cluster Liège</p>`;
  main.innerHTML = h;
  bindChips();
  if (q) markTerms(main, terms(q));
  requestAnimationFrame(() => {
    const target = (secId && document.getElementById('s-' + secId)) || (q && main.querySelector('mark'));
    if (target) {
      const m = q && (document.getElementById('s-' + secId) || main).querySelector('mark');
      (m || target).scrollIntoView({block: m ? 'center' : 'start'});
    } else window.scrollTo(0, 0);
    trackChips();
  });
}
function markTerms(root, ts) {
  if (!ts.length) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = []; let nd;
  while ((nd = walker.nextNode())) if (nd.nodeValue.trim() && !nd.parentElement.closest('h2,.phead,.pager')) nodes.push(nd);
  for (const node of nodes) {
    const html = hl(node.nodeValue, ts);
    if (!html.includes('<mark>')) continue;
    const span = document.createElement('span'); span.innerHTML = html;
    node.replaceWith(...span.childNodes);
  }
}

/* ---------- menu latéral (tablette) ---------- */
function renderSide(cur) {
  if (!document.body.classList.contains('wide')) return;
  const favs = S.fav.map(id => BY_ID[id]).filter(Boolean);
  let h = `<a class="item" href="#/recherche"><span class="code">${ICON.search.replace('<svg', '<svg width="18" height="18"')}</span><span class="t">Rechercher</span></a>`;
  if (favs.length) h += `<div class="grouph">Favoris</div><div class="list">${favs.map(p => item(p, cur)).join('')}</div>`;
  h += `<div class="grouph">Calculs</div><div class="list">${OUTILS.map(o => ligneOutil(o, cur)).join('')}</div>`;
  h += `<div class="grouph">Ordres permanents</div><div class="list">${OPS.map(p => item(p, cur)).join('')}</div>`;
  h += `<div class="grouph">Fiches techniques</div><div class="list">${FTS.map(p => item(p, cur)).join('')}</div>`;
  h += `<div class="grouph">Documents</div><div class="list">${DOCS.map(p => item(p, cur)).join('')}</div>`;
  const y = side.scrollTop; side.innerHTML = h; side.scrollTop = y;
  const c = side.querySelector('.item.cur');
  if (c) { const r = c.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) c.scrollIntoView({block: 'center'}); }
}

/* ---------- navigation ---------- */
const TABS = [['#/', 'OP', ICON.op], ['#/fiches', 'Fiches', ICON.ft], ['#/calc', 'Calculs', ICON.calc], ['#/recherche', 'Recherche', ICON.search], ['#/infos', 'Infos', ICON.info]];
function renderTabs(active) {
  $('#tabs').innerHTML = TABS.map(([h, l, ic]) => `<a href="${h}"${h === active ? ' aria-current="page"' : ''}>${ic}<span>${l}</span></a>`).join('');
  afficherChrono();
}
const scrollMem = {};
let lastListRoute = null, curRoute = null;
function go(h) { location.hash = h; }
function route() {
  if (curRoute) scrollMem[curRoute] = scrollY;
  const raw = location.hash || '#/';
  const [path, qs] = raw.slice(1).split('?');
  const q = new URLSearchParams(qs || '').get('q');
  const parts = path.split('/').filter(Boolean);
  main.onclick = null;
  cacherOutils();
  let tab = '#/', cur = null, isList = true;
  if (!parts.length) viewOps();
  else if (parts[0] === 'fiches') { tab = '#/fiches'; viewFts(); }
  else if (parts[0] === 'infos') { tab = '#/infos'; viewInfos(); }
  else if (parts[0] === 'calc') {
    tab = '#/calc';
    if (outilParId(parts[1])) { cur = 'calc-' + parts[1]; isList = false; viewOutil(parts[1], raw === curRoute ? null : parts[2]); }
    else viewCalc();
  }
  else if (parts[0] === 'recherche') { tab = '#/recherche'; viewSearch(q); }
  else if (BY_ID[parts[0]]) {
    const p = BY_ID[parts[0]]; cur = p.id; isList = false;
    tab = p.kind === 'ft' ? '#/fiches' : p.kind === 'doc' ? '#/infos' : '#/';
    viewPage(p, parts[1], q);
  } else { viewOps(); }
  renderTabs(tab);
  renderSide(cur);
  curRoute = raw;
  if (isList) { lastListRoute = raw; requestAnimationFrame(() => window.scrollTo(0, scrollMem[raw] || 0)); }
}
addEventListener('hashchange', route);
addEventListener('scroll', () => { if (!curRoute || !BY_ID[(curRoute.slice(2).split(/[/?]/)[0])]) return; trackChips(); }, {passive: true});

/* ---------- visionneuse d'images ---------- */
const viewer = $('#viewer');
document.addEventListener('click', e => {
  const a = e.target.closest('a.zoom'); if (!a) return;
  e.preventDefault();
  viewer.querySelector('img').src = a.getAttribute('href');
  viewer.classList.remove('big'); viewer.classList.add('on'); viewer.scrollTo(0, 0);
  history.pushState({viewer: 1}, '');
});
viewer.querySelector('img').onclick = () => viewer.classList.toggle('big');
viewer.querySelector('.close').onclick = () => history.back();
addEventListener('popstate', () => { if (viewer.classList.contains('on')) viewer.classList.remove('on'); });

/* ---------- mise en page tablette ---------- */
const wideMQ = matchMedia('(min-width: 900px)');
function applyWide() { document.body.classList.toggle('wide', wideMQ.matches); route(); }
wideMQ.addEventListener('change', applyWide);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.theme === 'auto') applyTheme(); });

applyTheme();
document.body.classList.toggle('wide', wideMQ.matches);
route();

/* ---------- hors ligne ---------- */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast('Nouvelle version du manuel installée : fermez puis rouvrez l’application.'); });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
