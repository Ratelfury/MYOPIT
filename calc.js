'use strict';
/* Outils de calcul. Chargé avant app.js, dont il utilise les fonctions (esc, norm, setTop, ICON, S…).
   Chaque outil est un fichier autonome outil-<id>.html, affiché dans un cadre isolé.
   Un cadre reste en mémoire tant que l'appli est ouverte : la saisie et le chrono survivent à la navigation. */
const OUTILS = [
  {id: 'doses', titre: 'Doses enfant', sous: 'Doses selon le poids. Version non validée.', groupe: 'Enfant', mots: 'dose dosage medicament enfant pediatrique poids kg'},
  {id: 'abaque', titre: 'Abaque pédiatrique', sous: 'FC, PA, FR, taille et poids selon l’âge', groupe: 'Enfant', mots: 'constantes normes enfant pediatrique frequence cardiaque respiratoire tension poids taille age'},
  {id: 'malinas', titre: 'Score de Malinas', sous: 'Imminence d’un accouchement', groupe: 'Accouchement et nouveau-né', mots: 'accouchement imminent parturiente grossesse contractions parite eaux'},
  {id: 'apgar', titre: 'Score d’Apgar', sous: 'Cotation, chrono et évolution', groupe: 'Accouchement et nouveau-né', mots: 'nouveau-ne naissance accouchement chrono'},
  {id: 'brulures', titre: 'Brûlures', sous: 'Surface brûlée et remplissage', groupe: 'Brûlures', mots: 'brule scb surface wallace lund browder parkland remplissage'},
];
/* Liens affichés dans les OP : [page, partie, outil, situation, libellé] */
const LIENS_OP = [
  ['op-1', 'evaluation-de-l-imminence-d-un-accouchem', 'malinas', '', 'Calculer le score de Malinas'],
  ['op-1', 'prise-en-charge-du-nouveau-ne', 'apgar', '', 'Calculer le score d’Apgar'],
  ['op-1', 'prise-en-charge-du-nouveau-ne', 'doses', 'nn', 'Doses nouveau-né'],
  ['op-2', 'prise-en-charge-d-une-douleur-d-origine--2', 'doses', 'dou', 'Doses enfant : douleur'],
  ['op-3', 'prise-en-charge-d-une-douleur-d-origine--2', 'doses', 'dou', 'Doses enfant : douleur'],
  ['op-4', 'estimation-de-la-surface-corporelle-atte', 'brulures', '', 'Estimer la surface brûlée'],
  ['op-4', 'mesures-specifiques', 'doses', 'trau', 'Doses enfant : trauma et brûlure'],
  ['op-7', 'mesures-specifiques', 'doses', 'conv', 'Doses enfant : convulsions'],
  ['op-11', 'mesures-specifiques-chez-l-enfant', 'doses', 'hypo', 'Doses enfant : hypoglycémie'],
  ['op-15', 'mesures-generales', 'abaque', '', 'Constantes normales selon l’âge'],
  ['op-15', 'mesures-specifiques', 'doses', 'resp', 'Doses enfant : respiratoire'],
  ['op-19', 'prise-en-charge-d-un-etat-de-choc-anaphy', 'doses', 'all', 'Doses enfant : allergie'],
  ['op-19', 'prise-en-charge-d-un-oedeme-de-quincke', 'doses', 'all', 'Doses enfant : allergie'],
  ['op-21', 'algorithme-de-prise-en-charge-d-un-arca-', 'doses', 'acr', 'Doses enfant : arrêt cardiaque'],
  ['op-23', 'algorithme-de-prise-en-charge-d-un-arca-', 'doses', 'acr', 'Doses enfant : arrêt cardiaque'],
  ['op-25', 'regles-de-remplissage-pour-un-patient-tr', 'doses', 'trau', 'Doses enfant : trauma'],
  ['op-30', 'traitement-des-nausees-et-ou-des-vomisse-2', 'doses', 'vom', 'Doses enfant : vomissements'],
];
const cadres = {};
let naissance = null;
/* Poids et âge communs à Doses enfant et à l'abaque : {kg, m (âge en mois), u ('M' ou 'A')}. En mémoire seulement. */
const PARTAGE = ['doses', 'abaque'];
let patient = {};
const outilParId = id => OUTILS.find(o => o.id === id);

function ligneOutil(o, cur, titre, sit) {
  return `<a class="item${cur === 'calc-' + o.id ? ' cur' : ''}" href="#/calc/${o.id}${sit ? '/' + sit : ''}"><span class="code">${ICON.calc}</span><span class="t">${esc(titre || o.titre)}${titre || cur !== undefined ? '' : `<span class="sub">${esc(o.sous)}${cadres[o.id] ? ' · Saisie en mémoire' : ''}</span>`}</span></a>`;
}
function liensOutils(page, partie) {
  const l = LIENS_OP.filter(x => x[0] === page && x[1] === partie);
  return l.length ? `<div class="lienscalc">${l.map(x => ligneOutil(outilParId(x[2]), undefined, x[4], x[3])).join('')}</div>` : '';
}
function chercherOutils(ts) {
  const l = OUTILS.filter(o => { const n = norm(o.titre + ' ' + o.mots); return ts.every(t => n.includes(t)); });
  return l.length ? `<div class="grouph">Calculs</div><div class="list" style="margin-bottom:12px">${l.map(o => ligneOutil(o)).join('')}</div>` : '';
}

/* ---------- vues ---------- */
function viewCalc() {
  setTop({title: 'Calculs'});
  let h = '';
  for (const g of new Set(OUTILS.map(o => o.groupe))) h += `<div class="grouph">${esc(g)}</div><div class="list">${OUTILS.filter(o => o.groupe === g).map(o => ligneOutil(o)).join('')}</div>`;
  if (Object.keys(cadres).length) h += '<button class="effacer" id="effacer">Nouveau patient : tout effacer</button>';
  h += '<p class="small muted">Le poids et l’âge passent automatiquement de Doses enfant à l’abaque, et inversement. Aides au calcul, à vérifier avant toute administration. En cas d’écart, le manuel et le médecin référent priment. Rien n’est enregistré : fermer l’application efface les saisies.</p>';
  main.innerHTML = h;
  const b = document.getElementById('effacer');
  if (b) b.onclick = () => {
    if (!confirm('Effacer les saisies de tous les outils, y compris le chrono d’Apgar ?')) return;
    for (const id in cadres) { cadres[id].remove(); delete cadres[id]; }
    naissance = null; patient = {}; afficherChrono(); viewCalc(); toast('Saisies effacées');
  };
}
function viewOutil(id, sit) {
  const o = outilParId(id);
  setTop({title: o.titre, back: true, retour: '#/calc'});
  main.innerHTML = '';
  let f = cadres[id];
  if (!f) {
    f = cadres[id] = document.createElement('iframe');
    f.title = o.titre; f.allow = 'clipboard-write';
    f.onload = () => reglerOutils();
    const page = 'outil-' + id + '.html';
    if (location.protocol === 'file:') { f.src = page; document.getElementById('cadres').append(f); }
    // Lu puis injecté : le service worker répond index.html à toute navigation, cadres compris.
    else fetch(page).then(r => { if (!r.ok) throw r; return r.text(); })
      .then(t => { if (cadres[id] !== f) return; f.srcdoc = t; document.getElementById('cadres').append(f); })
      .catch(() => { if (cadres[id] !== f) return; delete cadres[id]; if (location.hash.startsWith('#/calc/' + id)) { cacherOutils(); main.innerHTML = '<p class="empty">Outil indisponible hors ligne. Connectez l’appareil une fois, puis rouvrez l’application.</p>'; } });
  }
  f.sit = sit || f.sit;
  f.classList.add('on');
  document.getElementById('cadres').classList.add('on');
  reglerOutils();
  requestAnimationFrame(() => window.scrollTo(0, 0));
}
function cacherOutils() {
  document.getElementById('cadres').classList.remove('on');
  for (const id in cadres) cadres[id].classList.remove('on');
}

/* ---------- échanges avec les cadres ---------- */
function reglerOutils() {
  for (const id in cadres) {
    const f = cadres[id];
    if (!f.contentWindow) continue;
    f.contentWindow.postMessage({theme: document.documentElement.dataset.theme, fs: S.fs, sit: f.pret ? f.sit : null}, '*');
    if (f.pret) f.sit = null;
  }
}
addEventListener('message', e => {
  const d = e.data || {}, id = Object.keys(cadres).find(k => cadres[k].contentWindow === e.source);
  if (!id) return;
  if (d.outil === 'pret') {
    cadres[id].pret = true; reglerOutils();
    if (PARTAGE.includes(id) && (patient.kg != null || patient.m != null)) e.source.postMessage({patient}, '*');
  }
  if (d.patient && PARTAGE.includes(id)) {
    Object.assign(patient, d.patient);
    const autre = cadres[PARTAGE.find(x => x !== id)];
    if (autre && autre.pret) autre.contentWindow.postMessage({patient: d.patient}, '*');
  }
  if (d.outil === 'apgar' && id === 'apgar') { naissance = d.naissance; afficherChrono(); }
});
function afficherChrono() {
  const a = document.querySelector('#tabs a[href="#/calc"]'); if (!a) return;
  const s = naissance == null ? null : Math.max(0, Math.floor((Date.now() - naissance) / 1000));
  a.classList.toggle('chrono', s != null);
  a.querySelector('span').textContent = s == null ? 'Calculs' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  a.setAttribute('aria-label', s == null ? 'Calculs' : 'Calculs, chrono Apgar en cours');
}
setInterval(() => { if (naissance != null) afficherChrono(); }, 1000);
