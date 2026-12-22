// Onglet « Route » : cartes des routes et ajout de fichiers GPX.
import {$, esc} from '../dom.js?v=f658112c';
import {parseGpx, previewSvg, simplify, toFlat, totalDistance} from '../domain/gpx.js?v=f658112c';
import {pieceCount} from '../files.js?v=f658112c';
import {activeRoute, state, toggleActiveRoute} from '../state.js?v=f658112c';
import {chevronButton, defaultButton, emptyBox, trashButton} from './components.js?v=f658112c';
import {changed, setStatus} from './header.js?v=f658112c';
import {requireToken} from './settings.js?v=f658112c';
import {isScrolling} from './touch.js?v=f658112c';

const MAX_NAME = 60;
const dataPath = id => 'data/traces/' + id + '.json';

// ---------- affichage ----------
export function renderRoutes() {
  $('trList').innerHTML = state.traces.map(card).join('') ||
    emptyBox(state.loaded ? 'Aucune route. Ajoute un fichier GPX.' : 'Chargement…');
}

function card(trace) {
  const edited = state.editedTrace === trace.id, open = edited || state.unfoldedTraces.has(trace.id), isDefault = activeRoute() === trace.id;
  return '<div class="day ' + (edited ? 'open"' : 'tap" role="button" tabindex="0"') + ' data-tr="' + esc(trace.id) + '">' +
    '<div class="dh">' + chevronButton('fold', '', open) + '<h3>' + esc(trace.nom) + '</h3>' +
    defaultButton('default', '', isDefault, isDefault ? 'Route par défaut sur la montre' : 'Mettre comme route par défaut') +
    trashButton('remove', '', 'Supprimer la route') + '</div>' +
    (edited ? nameEditor(trace) : '') + (open ? details(trace) : '') + '</div>';
}

const nameEditor = trace => '<div class="ed"><label class="f ttl">Nom<input data-f="nom" value="' + esc(trace.nom) + '"></label>' +
  '<div class="row"><button class="pri" data-act="save">Valider</button><button class="ghost" data-act="cancel">Annuler</button></div></div>';

function details(trace) {
  const pieces = pieceCount(trace.n);
  return '<div class="trb"><svg viewBox="0 0 96 96" aria-hidden="true">' + previewSvg(state.points[trace.id]) + '</svg><div class="info">' +
    esc(trace.km) + ' km<br>' + esc(trace.n) + ' points<br>' + pieces + ' fichier' + (pieces > 1 ? 's' : '') + ' montre</div></div>';
}

// ---------- actions ----------
const actions = {
  fold({id}) {
    if (!state.unfoldedTraces.delete(id)) state.unfoldedTraces.add(id);
    if (state.editedTrace === id) state.editedTrace = null;
  },
  cancel() { state.editedTrace = null; },
  edit({id}) { if (requireToken()) state.editedTrace = id; },
  save(trace, cardElement) {
    const name = cardElement.querySelector('[data-f=nom]').value.trim().slice(0, MAX_NAME);
    state.editedTrace = null;
    if (!name || name === trace.nom) return;
    trace.nom = name;
    changed('Route « ' + name + ' » renommée');
  },
  default(trace) {
    if (!requireToken()) return;
    changed(toggleActiveRoute(trace.id) ? 'Route par défaut : « ' + trace.nom + ' »' : 'Plus de route par défaut');
  },
  remove(trace) {
    if (!requireToken() || !confirm('Supprimer la route « ' + trace.nom + ' » ?')) return;
    state.traces = state.traces.filter(t => t !== trace);
    state.unfoldedTraces.delete(trace.id);
    changed('Route « ' + trace.nom + ' » supprimée', {[dataPath(trace.id)]: null});
  },
};

function onClick(e) {
  const cardElement = e.target.closest('.day[data-tr]');
  const trace = state.traces.find(t => t.id === cardElement?.dataset.tr);
  if (!trace) return;
  let action = e.target.closest('button[data-act]')?.dataset.act;
  if (!action) {
    if (e.target.closest('input') || isScrolling() || state.editedTrace === trace.id) return;
    action = state.unfoldedTraces.has(trace.id) ? 'edit' : 'fold';
  }
  actions[action](trace, cardElement);
  renderRoutes();
  if (action === 'edit') $('trList').querySelector('[data-f=nom]')?.focus();
}

function onKeydown(e) {
  if (e.key !== 'Enter' || !e.target.matches('[data-f=nom]')) return;
  e.preventDefault();
  e.target.closest('.day').querySelector('[data-act=save]').click();
}

// ---------- ajout de GPX ----------
async function addFiles(files) {
  if (!files.length || !requireToken()) return;
  for (const file of files) {
    try {
      addRoute(file.name, parseGpx(await file.text()));
    } catch {
      setStatus(file.name + ' : fichier illisible.', 'err');
    }
  }
}

function addRoute(fileName, {points, name}) {
  if (points.length < 2) {
    setStatus(fileName + ' : aucun point trouvé.', 'err');
    return;
  }
  const kept = simplify(points, Infinity, 0.5), flat = toFlat(kept);
  const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.points[id] = flat;
  state.traces.push({
    id, nom: (name || fileName.replace(/\.gpx$/i, '')).slice(0, MAX_NAME),
    km: Math.round(totalDistance(points) / 10) / 100, n: kept.length, montre: true, ajoute: Date.now(),
  });
  renderRoutes();
  changed('Trace ajoutée : ' + fileName, {[dataPath(id)]: JSON.stringify({pts: flat})});
}

export function initRoutes() {
  $('trList').addEventListener('click', onClick);
  $('trList').addEventListener('keydown', onKeydown);
  $('gpx').addEventListener('change', e => {
    const files = [...e.target.files];
    e.target.value = '';
    addFiles(files);
  });
}
