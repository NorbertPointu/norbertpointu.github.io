// Séances : cartes, plans, et tout ce qu'on fait en les touchant (les trois sports).
import {$, clone, esc} from '../dom.js?v=f658112c';
import {recapLines} from '../domain/recap.js?v=f658112c';
import {newBlock, newHiitGroup, newSeance, newStep} from '../domain/seances.js?v=f658112c';
import {HIIT_PLANS, partOf, SPORT_NAMES, SPORTS} from '../domain/sports.js?v=f658112c';
import {activeSeance, currentPlan, freeKey, getSeance, isFree, planKey, removeSeance, setSeance,
  sportOf, state, toggleActiveSeance, watchId} from '../state.js?v=f658112c';
import {chevronButton, defaultButton, emptyBox, trashButton} from './components.js?v=f658112c';
import {editorHtml, hasError, readField} from './seance-editor.js?v=f658112c';
import {changed, setStatus} from './header.js?v=f658112c';
import {requireToken} from './settings.js?v=f658112c';
import {isScrolling} from './touch.js?v=f658112c';

// ---------- affichage ----------
export function renderSeances() {
  renderRunPlan();
  SPORTS.forEach(renderFree);
}

const renderListOf = key => isFree(key) ? renderFree(sportOf(key)) : renderRunPlan();

// Carte : repliée, dépliée (résumé) ou ouverte (éditeur).
function card(key, kicker) {
  const seance = getSeance(key), edited = state.edits[key], unfolded = state.unfolded.has(key);
  const top = kicker ? '<div class="k">' + kicker + '</div>' : '';
  if (edited) return '<div class="day open">' + top + editorHtml(key, edited, sportOf(key)) + '</div>';
  const label = (unfolded ? 'Modifier ' : 'Déplier ') + esc(seance.titre || 'la séance');
  return '<div class="day tap" data-open="' + key + '" role="button" tabindex="0" aria-label="' + label + '">' + top + cardTitle(key, seance, unfolded) +
    (unfolded ? '<ol>' + recapLines(seance, sportOf(key), state.vma).join('') + '</ol>' : '') + '</div>';
}

function cardTitle(key, seance, unfolded) {
  const attrs = 'data-key="' + key + '"', isDefault = activeSeance(sportOf(key)) === watchId(key);
  return '<div class="dh">' + chevronButton('fold', attrs, unfolded) + '<h3>' + esc(seance.titre || 'Séance') + '</h3>' +
    defaultButton('default', attrs, isDefault, isDefault ? 'En cours sur la montre' : 'Mettre en cours sur la montre') +
    trashButton('remove', attrs, 'Supprimer la séance') + '</div>';
}

const partButtons = (parts, current, label) => parts.map(([value, text]) =>
  '<button class="' + (value === current ? 'on' : '') + '" data-w="' + value + '" aria-label="' + label + ' ' + value + '">' + text + '</button>').join('');
const planOption = (id, current, text) =>
  '<option value="' + esc(id) + '"' + (id === current ? ' selected' : '') + '>' + esc(text) + '</option>';

function renderRunPlan() {
  const ids = Object.keys(state.plans).sort(), plan = currentPlan();
  $('planSel').innerHTML = ids.map(id => planOption(id, state.planId, id + ' – ' + (state.plans[id].nom || ''))).join('');
  $('planSel').hidden = !ids.length;
  $('planVide').textContent = ids.length || !state.loaded ? '' : 'Aucun plan pour l’instant. Demande à Claude : « charge le plan 302 ».';
  $('planInfo').innerHTML = plan ? plan.semaines.length + ' semaines' + planLink(plan) : '';
  if (!plan) {
    $('weeks').innerHTML = $('days').innerHTML = '';
    return;
  }
  const week = Math.min(Math.max(1, state.week), plan.semaines.length);
  $('weeks').innerHTML = partButtons(plan.semaines.map((_, i) => [i + 1, 'S' + (i + 1)]), week, 'Semaine');
  $('days').innerHTML = plan.semaines[week - 1].jours.map((_, day) => card(planKey(plan.id, week - 1, day), 'Jour ' + (day + 1))).join('');
}

function planLink(plan) {
  if (!plan.url) return '';
  const url = /^https:\/\//.test(plan.url) ? plan.url : '#';
  return ' · <a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(plan.source || 'source') + '</a>';
}

function renderHiitPlan() {
  const parts = HIIT_PLANS[state.hiitPlanId].parties;
  if (!parts.includes(state.hiitPart)) state.hiitPart = parts[0];
  $('hplanSel').innerHTML = Object.entries(HIIT_PLANS).map(([id, p]) => planOption(id, state.hiitPlanId, p.nom)).join('');
  $('hweeks').innerHTML = partButtons(parts.map(p => [p, p]), state.hiitPart, 'Partie');
}

// Séances créées sur le site. En HIIT, seulement celles de la partie choisie, numérotées par jour.
function renderFree(sport) {
  const hiit = sport === 'hiit';
  if (hiit) renderHiitPlan();
  const keys = state.libres[sport].map((_, i) => freeKey(sport, i))
    .filter(key => !hiit || partOf(getSeance(key)) === state.hiitPart);
  $('lib-' + sport).innerHTML = keys.map((key, n) => card(key, hiit ? 'Jour ' + (n + 1) : '')).join('') ||
    emptyBox(state.loaded ? 'Aucune séance ' + (hiit ? 'en ' + state.hiitPart : SPORT_NAMES[sport]) + '. Touche « + Nouvelle séance ».' : 'Chargement…');
}

// ---------- actions ----------
// Une action par data-act. Elle rend vrai si la liste doit être réaffichée.
const actions = {
  fold(key) {
    if (!state.unfolded.delete(key)) state.unfolded.add(key);
    return true;
  },
  default(key) {
    if (!requireToken()) return false;
    const name = SPORT_NAMES[sportOf(key)], on = toggleActiveSeance(key);
    changed(on ? 'Séance ' + name + ' en cours sur la montre' : 'Plus de séance ' + name + ' en cours');
    if (sportOf(key) === 'course') renderSeances();   // la case cochée peut être dans l'autre liste
    return true;
  },
  edit(key) {
    if (!requireToken()) return false;
    state.edits[key] = clone(getSeance(key));
    return true;
  },
  cancel(key) {
    if (state.edits[key]._new) removeSeance(key);
    delete state.edits[key];
    return true;
  },
  save(key, button) {
    if (hasError(button.closest('.ed'))) {
      setStatus('Une durée est mal écrite (format mm:ss).', 'err');
      return false;
    }
    const {_new, ...seance} = state.edits[key], title = ' « ' + (seance.titre || '') + ' »';
    setSeance(key, seance);
    delete state.edits[key];
    changed(isFree(key) ? 'Séance ' + SPORT_NAMES[sportOf(key)] + title : 'Plan : séance' + title);
    return true;
  },
  remove(key) {
    if (!requireToken() || !confirm('Supprimer la séance « ' + (getSeance(key).titre || '') + ' » ?')) return false;
    removeSeance(key);
    changed('Séance ' + SPORT_NAMES[sportOf(key)] + ' supprimée');
    return true;
  },
  addGroup: key => state.edits[key].groupes.push(newHiitGroup()),
  delGroup: (key, button) => state.edits[key].groupes.splice(Number(button.dataset.g), 1),
  addBlock: key => state.edits[key].blocs.push(newBlock(sportOf(key))),
  delBlock: (key, button) => state.edits[key].blocs.splice(Number(button.dataset.b), 1),
  addStep: (key, button) => state.edits[key].blocs[Number(button.dataset.b)].steps.push(newStep(sportOf(key))),
  delStep: (key, button) => state.edits[key].blocs[Number(button.dataset.b)].steps.splice(Number(button.dataset.s), 1),
};

function run(action, key, button) {
  if (actions[action](key, button)) renderListOf(key);
}

function onClick(e) {
  const button = e.target.closest('button[data-act]');
  if (button) {
    const key = button.dataset.key || button.closest('.ed')?.dataset.key;
    if (key && actions[button.dataset.act]) run(button.dataset.act, key, button);
    return;
  }
  // toucher la carte la déplie ; la toucher à nouveau l'ouvre
  const key = e.target.closest('.day[data-open]')?.dataset.open;
  if (key && !e.target.closest('button,input,select,a') && !isScrolling()) run(state.unfolded.has(key) ? 'edit' : 'fold', key);
}

function onKeydown(e) {
  if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches('.day[data-open]')) return;
  e.preventDefault();
  e.target.click();
}

function onInput(e) {
  const editor = e.target.closest('.ed[data-key]');
  if (editor) readField(state.edits[editor.dataset.key], e.target);
}

function addSeance(sport) {
  if (!requireToken()) return;
  const seance = newSeance(sport, Date.now().toString(36), state.hiitPart), list = state.libres[sport];
  list.push(seance);
  state.edits[freeKey(sport, list.length - 1)] = {...clone(seance), _new: true};   // « Annuler » la retire
  renderFree(sport);
}

// En quittant la page, les séances ouvertes sans changement se referment
// (Safari garde la page telle quelle et la remontrerait ouverte au retour).
function closeUntouched() {
  const same = Object.keys(state.edits).filter(key =>
    !state.edits[key]._new && JSON.stringify(state.edits[key]) === JSON.stringify(getSeance(key)));
  same.forEach(key => delete state.edits[key]);
  if (same.length) renderSeances();
}

// ---------- réglages des onglets ----------
/** Champ enregistré : sans clé, il reprend sa valeur ; sinon `apply` change l'état et rend le libellé. */
function onSetting(id, restore, apply) {
  $(id).addEventListener('change', e => {
    if (!requireToken()) restore(e.target); else changed(apply(e.target));
  });
}

function onPartChosen(id, choose) {
  $(id).addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button) choose(button.dataset.w);
  });
}

function showWeek(week) {
  state.week = week;
  localStorage.setItem('gpxSem', week);
  renderRunPlan();
}

export function initSeances() {
  const main = document.querySelector('main');
  main.addEventListener('click', onClick);
  main.addEventListener('keydown', onKeydown);
  main.addEventListener('input', onInput);
  document.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => addSeance(b.dataset.add)));
  document.addEventListener('visibilitychange', () => { if (document.hidden) closeUntouched(); });
  addEventListener('pagehide', closeUntouched);
  addEventListener('pageshow', e => { if (e.persisted) closeUntouched(); });

  onPartChosen('weeks', w => showWeek(Number(w)));
  onPartChosen('hweeks', part => {
    state.hiitPart = part;
    localStorage.setItem('hiitSem', part);
    renderFree('hiit');
  });
  onSetting('planSel', el => { el.value = state.planId; }, el => {
    state.planId = el.value;
    showWeek(1);
    return 'Plan ' + state.planId + ' choisi';
  });
  onSetting('hplanSel', el => { el.value = state.hiitPlanId; }, el => {
    state.hiitPlanId = el.value;
    state.hiitPart = HIIT_PLANS[state.hiitPlanId].parties[0];
    renderFree('hiit');
    return 'Plan HIIT choisi';
  });
  onSetting('vma', el => { el.value = state.vma ?? ''; }, el => {
    const v = Number(el.value);
    state.vma = v >= 8 && v <= 25 ? v : null;
    el.value = state.vma ?? '';
    renderRunPlan();
    renderFree('course');
    return 'VMA ' + (state.vma ?? 'effacée');
  });
  onSetting('hiitCd', el => { el.checked = state.hiitCountdown; }, el => {
    state.hiitCountdown = el.checked;
    return 'Décompte HIIT ' + (state.hiitCountdown ? 'activé' : 'désactivé');
  });
}

/** Champs fixes de la page, une fois les données chargées. */
export function fillSettings() {
  $('vma').value = state.vma ?? '';
  $('hiitCd').checked = state.hiitCountdown;
}
