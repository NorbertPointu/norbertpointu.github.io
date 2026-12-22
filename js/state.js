// État du site : les données chargées, ce qui est affiché, et les questions qu'on leur pose.
// Aucune écriture à l'écran ici. Seules les vues et store.js modifient `state`.
import {DEFAULT_HIIT_PLAN} from './domain/sports.js?v=f658112c';

export const state = {
  loaded: false,

  // données enregistrées (voir files.js)
  vma: null,
  hiitCountdown: true,
  planId: null,
  plans: {},                                 // plans de course, par identifiant
  hiitPlanId: DEFAULT_HIIT_PLAN,
  libres: {course: [], velo: [], hiit: []},  // séances créées sur le site
  traces: [],                                // routes (nom, km…)
  points: {},                                // points des routes, par identifiant
  active: {},                                // au lancement sur la montre : {sport: {seance}, route}
  oldIndex: null,                            // gpxnav/index.json en ligne

  // affichage
  week: Number(localStorage.getItem('gpxSem') || 1),
  hiitPart: localStorage.getItem('hiitSem') || 'W1',
  edits: {},                                 // séances en cours de modification, par clé
  unfolded: new Set(),                       // clés des séances dépliées
  unfoldedTraces: new Set(),
  editedTrace: null,
};

// ---------- séances ----------
// Clé d'une séance : « P|plan|semaine|jour » (plan de course) ou « L|sport|rang » (séance libre).
export const planKey = (planId, week, day) => ['P', planId, week, day].join('|');
export const freeKey = (sport, index) => ['L', sport, index].join('|');
export const isFree = key => key.startsWith('L|');
export const sportOf = key => isFree(key) ? key.split('|')[1] : 'course';

/** Où est rangée la séance : la liste et le rang dans cette liste. */
function locate(key) {
  const [kind, a, b, c] = key.split('|');
  return kind === 'P' ? [state.plans[a].semaines[b].jours, Number(c)] : [state.libres[a], Number(b)];
}
export function getSeance(key) { const [list, i] = locate(key); return list[i]; }
export function setSeance(key, seance) { const [list, i] = locate(key); list[i] = seance; }

/** Retire la séance ; les modifications ouvertes dans la même liste sont abandonnées (les rangs changent). */
export function removeSeance(key) {
  const [list, i] = locate(key), prefix = key.slice(0, key.lastIndexOf('|') + 1);
  list.splice(i, 1);
  Object.keys(state.edits).filter(k => k.startsWith(prefix)).forEach(k => delete state.edits[k]);
}

export const currentPlan = () => state.plans[state.planId] || state.plans[Object.keys(state.plans).sort()[0]] || null;

// ---------- identifiants des séances sur la montre ----------
export const planSeanceId = (planId, week, day) => planId + '-S' + (week + 1) + 'J' + (day + 1);
export const freeSeanceId = (sport, seance) => sport + '-' + seance.id;
export function watchId(key) {
  if (isFree(key)) return freeSeanceId(sportOf(key), getSeance(key));
  const [, plan, week, day] = key.split('|');
  return planSeanceId(plan, Number(week), Number(day));
}

function seanceExists(sport, id) {
  const plan = currentPlan();
  return (state.libres[sport] || []).some(j => freeSeanceId(sport, j) === id) ||
    (sport === 'course' && !!plan && plan.semaines.some((w, wi) => w.jours.some((_, di) => planSeanceId(plan.id, wi, di) === id)));
}

// ---------- choix « au lancement » : au plus une séance par sport et une route ----------
/** Séance par défaut du sport, si elle existe encore. */
export function activeSeance(sport) {
  const id = state.active[sport]?.seance;
  return id && seanceExists(sport, id) ? id : undefined;
}

/** Route par défaut (course et vélo), si elle existe encore. */
export function activeRoute() {
  const id = state.active.route;
  return id && state.points[id] && state.traces.some(t => t.id === id) ? id : null;
}

/** Coche cette séance, ou la décoche si elle l'était. Rend vrai si elle est cochée. */
export function toggleActiveSeance(key) {
  const sport = sportOf(key), id = watchId(key), on = activeSeance(sport) !== id;
  state.active[sport] = on ? {seance: id} : {};
  return on;
}

/** Même chose pour une route. */
export function toggleActiveRoute(id) {
  const on = activeRoute() !== id;
  if (on) state.active.route = id; else delete state.active.route;
  return on;
}
