// Éditeur d'une séance : HTML, puis lecture de ce qui est saisi.
// Chaque champ dit ce qu'il modifie : data-f (propriété), data-b (bloc), data-s (étape), data-g (partie HIIT).
import {esc} from '../dom.js?v=f658112c';
import {parseDuration, parseShortDuration, toField} from '../domain/durations.js?v=f658112c';
import {pauseBefore} from '../domain/seances.js?v=f658112c';
import {checkbox, field, trashButton} from './components.js?v=f658112c';

const STEP_NAMES = {
  course: {footing: 'Footing', effort: 'Effort', recup: 'Récup', course: 'Course'},
  velo: {footing: 'Échauffement', effort: 'Effort', recup: 'Récup', course: 'Retour au calme'},
};

// ---------- HTML ----------
export function editorHtml(key, seance, sport) {
  const hiit = sport === 'hiit';
  return '<div class="ed" data-key="' + key + '" data-sp="' + sport + '">' +
    '<label class="f ttl">Titre<input data-f="titre" value="' + esc(seance.titre || '') + '"></label>' +
    (hiit ? hiitBody(seance) : blocksBody(seance, sport)) +
    '<div class="row"><button class="ghost" data-act="' + (hiit ? 'addGroup">+ Partie' : 'addBlock">+ Bloc') + '</button>' +
    '<button class="pri" data-act="save">Valider</button><button class="ghost" data-act="cancel">Annuler</button></div></div>';
}

const durationInput = (attrs, value) =>
  '<input type="text" inputmode="numeric" placeholder="mm:ss" ' + attrs + ' value="' + (value ? toField(value) : '') + '">';
const countInput = (attrs, value) =>
  '<input type="number" inputmode="numeric" min="1" ' + attrs + ' value="' + (value || 1) + '">';
const numberInput = (attrs, limits, value) =>
  '<input type="number" inputmode="' + (limits.includes('step') ? 'decimal' : 'numeric') + '" ' + limits + ' ' + attrs + ' value="' + (value || '') + '">';

const waitBox = seance => checkbox('data-f="attente"', seance.attente !== false, '⏸ Pause');

function hiitBody(seance) {
  return '<div class="two">' + checkbox('data-f="warmup"', seance.warmup !== false, 'Echauffement 5 min') + waitBox(seance) + '</div>' +
    (seance.groupes || []).map(groupHtml).join('');
}

function groupHtml(g, i) {
  const at = f => 'data-g="' + i + '" data-f="' + f + '"';
  return '<div class="blk"><div class="bh"><b>Partie ' + (i + 1) + '</b>' + trashButton('delGroup', 'data-g="' + i + '"', 'Supprimer la partie') + '</div>' +
    (i > 0 ? checkbox(at('pause'), g.pause, '⏸ Pause avant cette partie') : '') +
    '<div class="rep4">' + field('Blocs', countInput(at('sets'), g.sets)) + field('Répét.', countInput(at('n'), g.n)) +
    field('Effort', durationInput(at('eff'), g.eff)) + field('Récup', durationInput(at('rec'), g.rec)) + '</div></div>';
}

function blocksBody(seance, sport) {
  return (sport === 'course' ? '' : waitBox(seance)) +
    seance.blocs.map((b, i) => blockHtml(seance, b, i, sport)).join('');
}

function blockHtml(seance, block, i, sport) {
  const at = f => 'data-b="' + i + '" data-f="' + f + '"';
  return '<div class="blk"><div class="bh"><b>Bloc ' + (i + 1) + '</b>' +
    (sport === 'course' && i > 0 ? checkbox(at('pause'), pauseBefore(seance, i), '⏸ Pause avant', 'pzb') : '') +
    trashButton('delBlock', 'data-b="' + i + '"', 'Supprimer le bloc') + '</div>' +
    '<div class="rep">' + field('Répétitions', countInput(at('n'), block.n)) + field('Séries', countInput(at('sets'), block.sets)) +
    field('Entre séries', durationInput(at('rest'), block.rest)) + '</div>' +
    block.steps.map((s, si) => stepHtml(s, i, si, sport)).join('') +
    '<div class="row"><button class="ghost" data-act="addStep" data-b="' + i + '">+ Étape</button></div></div>';
}

function stepHtml(step, bi, si, sport) {
  const place = 'data-b="' + bi + '" data-s="' + si + '"', at = f => place + ' data-f="' + f + '"';
  const options = Object.entries(STEP_NAMES[sport]).map(([k, name]) =>
    '<option' + (k === step.k ? ' selected' : '') + ' value="' + k + '">' + name + '</option>').join('');
  const target = sport === 'velo'
    ? field('km/h', numberInput(at('kmh'), 'min="0" max="80" step="0.5"', step.kmh))
    : field('% VMA', numberInput(at('v'), 'min="0" max="120"', step.v)) + checkbox(at('eq'), step.eq, '= effort', '');
  return '<div class="step"><div class="fs">' + field('Type', '<select ' + at('k') + '>' + options + '</select>') +
    field('Mètres', numberInput(at('d'), 'min="0"', step.d)) + field('Durée', durationInput(at('t'), step.t)) + target +
    '</div><button class="x ghost" data-act="delStep" ' + place + ' aria-label="Supprimer l’étape">✕</button></div>';
}

// ---------- saisie ----------
/** Reporte dans la séance le champ qui vient de changer. */
export function readField(seance, el) {
  const {f, b, s, g} = el.dataset;
  if (g !== undefined) readGroup(seance.groupes[Number(g)], f, el);
  else if (s !== undefined) readStep(seance.blocs[Number(b)].steps[Number(s)], f, el);
  else if (b !== undefined) readBlock(seance.blocs[Number(b)], f, el);
  else if (f === 'titre') seance.titre = el.value;
  else setUnlessDefault(seance, f, el.checked, true);   // attente, warmup : oui par défaut
}

function setUnlessDefault(object, name, value, byDefault) {
  if (value === byDefault) delete object[name]; else object[name] = value;
}

const count = el => Math.max(1, Number(el.value) || 0);

// Durée lue, ou null (champ signalé en rouge) si elle est mal écrite.
function readDuration(el, parse = parseDuration) {
  const value = parse(el.value);
  el.classList.toggle('bad', value === null);
  return value;
}

function readGroup(group, f, el) {
  if (f === 'pause') setUnlessDefault(group, 'pause', el.checked, false);
  else if (f === 'sets' || f === 'n') group[f] = count(el);
  else group[f] = readDuration(el, parseShortDuration) ?? group[f];
}

function readBlock(block, f, el) {
  if (f === 'pause') block.pause = el.checked;
  else if (f === 'rest') block.rest = readDuration(el) ?? block.rest;
  else block[f] = count(el);
}

function readStep(step, f, el) {
  if (f === 'k') step.k = el.value;
  else if (f === 'eq') step.eq = el.checked;
  else {
    const value = f === 't' ? readDuration(el) : Number(el.value);
    if (value) step[f] = value;
    else if (value !== null) delete step[f];
  }
}

export const hasError = editor => !!editor.querySelector('input.bad');
