// État → fichiers du dépôt. Fonctions pures : {chemin: texte}.
//   data/   : ce que le site relit au chargement
//   gpxnav/ : ce que la montre télécharge
import {SPORTS} from './domain/sports.js?v=f658112c';
import {watchSteps} from './domain/watch-steps.js?v=f658112c';
import {activeRoute, activeSeance, currentPlan, freeSeanceId, planSeanceId, state} from './state.js?v=f658112c';

// Points par fichier : au-delà, la Venu 2 Plus refuse le fichier.
const POINTS_PER_FILE = 1000;
export const pieceCount = points => Math.max(1, Math.ceil(points / POINTS_PER_FILE));

export function dataFiles() {
  const files = {
    'data/config.json': JSON.stringify({
      vma: state.vma, hiitCd: state.hiitCountdown, hiitPlan: state.hiitPlanId, actif: savedChoices(),
      planId: state.planId, plans: Object.keys(state.plans).sort()}),
    'data/libres.json': JSON.stringify(state.libres, null, 1),
    'data/traces.json': JSON.stringify(state.traces.map(t =>
      ({id: t.id, nom: t.nom, km: t.km, n: t.n, montre: !!t.montre, ajoute: t.ajoute})), null, 1),
  };
  for (const plan of Object.values(state.plans)) files['data/plans/' + plan.id + '.json'] = JSON.stringify(plan);
  return files;
}

// Sans les sports vides : même état = même fichier.
function savedChoices() {
  const out = {};
  for (const sport of SPORTS) {
    const seance = state.active[sport]?.seance;
    if (seance) out[sport] = {seance};
  }
  if (activeRoute()) out.route = activeRoute();
  return out;
}

/** Fichiers de la montre et leur index (`maj` ne change que si l'index change). */
export function watchFiles(now = Date.now()) {
  const plan = currentPlan(), files = {};
  const index = {v: 1, plan: plan ? plan.id : null, vma: state.vma, hiitCd: state.hiitCountdown, maj: 0, traces: [], seances: []};
  const choices = watchChoices();
  if (Object.keys(choices).length) index.actif = choices;
  addTraces(index, files);
  if (plan) plan.semaines.forEach((week, wi) => week.jours.forEach((seance, di) =>
    addSeance(index, files, planSeanceId(plan.id, wi, di), 'S' + (wi + 1) + ' J' + (di + 1) + ' ' + (seance.titre || ''), 'course', seance)));
  for (const sport of SPORTS) for (const seance of state.libres[sport] || [])
    addSeance(index, files, freeSeanceId(sport, seance), seance.titre || 'Séance', sport, seance);

  const old = state.oldIndex;
  const same = old && JSON.stringify({...old, maj: 0}) === JSON.stringify(index);
  index.maj = same ? old.maj : Math.floor(now / 1000);
  files['gpxnav/index.json'] = JSON.stringify(index);
  return {files, index};
}

function watchChoices() {
  const out = {};
  for (const sport of SPORTS) {
    const choice = {}, seance = activeSeance(sport), trace = sport === 'hiit' ? null : activeRoute();   // pas de navigation en HIIT
    if (seance) choice.seance = seance;
    if (trace) choice.trace = trace;
    if (seance || trace) out[sport] = choice;
  }
  return out;
}

function addTraces(index, files) {
  for (const t of state.traces) {
    const flat = state.points[t.id];
    if (!flat) continue;
    const n = flat.length / 2, morceaux = pieceCount(n);
    index.traces.push({id: t.id, nom: t.nom, km: t.km, n, morceaux});
    for (let k = 0; k < morceaux; k++) files['gpxnav/traces/' + t.id + '/' + k + '.json'] =
      JSON.stringify({id: t.id, k, pts: flat.slice(k * POINTS_PER_FILE * 2, (k + 1) * POINTS_PER_FILE * 2)});
  }
}

function addSeance(index, files, id, titre, sport, seance) {
  index.seances.push({id, titre, sport});
  files['gpxnav/seances/' + id + '.json'] = JSON.stringify({id, titre, sport, etapes: watchSteps(seance, sport, state.vma)});
}
