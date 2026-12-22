// Chargement des données et suivi des modifications pas encore envoyées.
import {HIIT_PLANS} from './domain/sports.js?v=f658112c';
import {dataFiles, watchFiles} from './files.js?v=f658112c';
import {commit, readJson} from './github.js?v=f658112c';
import {state} from './state.js?v=f658112c';

// ---------- chargement ----------
const readOrNull = path => readJson(path).catch(() => null);

export async function loadData() {
  const [config, traces, index, libres] = await Promise.all(
    ['data/config.json', 'data/traces.json', 'gpxnav/index.json', 'data/libres.json'].map(path =>
      readJson(path).catch(e => { if (e.status === 401) throw e; return null; })));

  state.plans = await loadPlans(config);
  state.traces = (traces || []).sort((a, b) => (a.ajoute || 0) - (b.ajoute || 0));
  state.oldIndex = index;
  state.vma = config?.vma ?? null;
  state.planId = state.plans[config?.planId] ? config.planId : Object.keys(state.plans).sort()[0] || null;
  state.hiitCountdown = config?.hiitCd !== false;
  if (HIIT_PLANS[config?.hiitPlan]) state.hiitPlanId = config.hiitPlan;
  state.libres = {course: libres?.course || [], velo: libres?.velo || [], hiit: libres?.hiit || []};
  state.active = readChoices(config?.actif || {});
  await loadPoints();
  state.loaded = true;
  if (!pending.length) markBase();
}

async function loadPlans(config) {
  const ids = config ? (config.plans || [config.planId]).filter(Boolean) : [], plans = {};
  await Promise.all(ids.map(async id => {
    const plan = await readOrNull('data/plans/' + id + '.json');
    if (plan) plans[id] = {...plan, id};
  }));
  return plans;
}

async function loadPoints() {
  await Promise.all(state.traces.filter(t => !state.points[t.id]).map(async t => {
    const file = await readOrNull('data/traces/' + t.id + '.json');
    if (file) state.points[t.id] = file.pts;
  }));
}

// Anciens fichiers : la route était enregistrée par sport.
function readChoices(choices) {
  const route = choices.route || choices.course?.trace || choices.velo?.trace;
  if (route) return {...choices, route};
  const {route: _, ...others} = choices;
  return others;
}

// ---------- modifications en attente ----------
// On compare l'état à celui déjà envoyé : cocher puis décocher la même case ne compte pas.
const pending = [];       // libellé de chaque modification
let seen = [];            // état du site après chacune d'elles
let base = '';            // état déjà envoyé
let extraFiles = {};      // fichiers à écrire ou à supprimer (null) en plus de dataFiles()

const signature = () => JSON.stringify(dataFiles()) + '|' + Object.keys(extraFiles).sort().join(',');
function markBase() {
  base = signature();
  seen = [];
}

export const pendingCount = () => pending.length;

/** À appeler après chaque changement de l'état enregistré. */
export function recordChange(label, files = {}) {
  Object.assign(extraFiles, files);
  const now = signature(), back = seen.indexOf(now);
  if (now === base) pending.length = seen.length = 0;
  else if (back >= 0) pending.length = seen.length = back + 1;   // retour à un état déjà vu
  else {
    pending.push(label);
    seen.push(now);
  }
}

/** Force un envoi même sans modification (« Recréer tous les fichiers »). */
export function requestRebuild() {
  if (pending.length) return;
  pending.push('Mise à jour des fichiers de la montre');
  seen.push('');
}

/** Envoie tout dans un seul commit. Rend {changed, maj}. */
export async function sendChanges() {
  const count = pending.length;   // ce qui est modifié pendant l'envoi reste en attente
  const {files, index} = watchFiles();
  const message = pending.slice(0, 6).join(' ; ') + (count > 6 ? ' …' : '');
  const changed = await commit({...dataFiles(), ...extraFiles, ...files}, message);
  state.oldIndex = index;
  extraFiles = {};
  pending.splice(0, count);
  seen.splice(0, count);
  if (!pending.length) markBase();
  return {changed, maj: index.maj};
}
