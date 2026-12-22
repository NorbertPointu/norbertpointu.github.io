// Séance éditée → liste d'étapes à plat, dans l'ordre où la montre les joue.
// Étape montre : {type, duree (s) | dist (m), allure (s/km), attendre, pause}
//   attendre : la montre attend un appui pour passer à la suite ; pause : étape « Pause » seule.
// Ce format est lu par WorkoutReader.mc : ne pas le changer d'un seul côté.
import {paceAt, stepTime} from './pace.js?v=f658112c';
import {HIIT_WARMUP, pauseBefore} from './seances.js?v=f658112c';

const pauseStep = () => ({type: 'recup', duree: 1, attendre: true, pause: true});
const rest = duree => ({type: 'recup', duree});

export function watchSteps(seance, sport, vma) {
  if (sport === 'course') return runSteps(seance, vma);
  return waitAfterWarmup(sport === 'hiit' ? hiitSteps(seance) : bikeSteps(seance), seance);
}

function runSteps(seance, vma) {
  const out = [];
  seance.blocs.forEach((block, bi) => {
    if (pauseBefore(seance, bi)) addPause(out);
    eachRep(block, out, lastRep => block.steps.forEach((step, i) => {
      const lastStep = i === block.steps.length - 1;
      // pas de récup « = effort » après la dernière répétition
      if (step.k === 'recup' && step.eq && lastRep && lastStep && block.n > 1) return;
      out.push(runStep(step, block.steps[i - 1], vma));
    }));
  });
  return out;
}

function runStep(step, previous, vma) {
  const e = {type: step.k};
  if (step.k === 'recup') {
    if (step.eq) e.duree = Math.round(previous ? stepTime(previous, vma) : 0) || 60;
    else if (step.d) e.dist = step.d;
    else e.duree = step.t || 60;
    return e;
  }
  const pace = paceAt(step.v, vma);
  if (step.d) e.dist = step.d;
  if (step.t) e.duree = step.t;
  if (pace) e.allure = Math.round(pace);
  return e;
}

// Après un échauffement, c'est lui qui attend l'appui (son chrono continue) ; sinon, étape « Pause ».
function addPause(out) {
  const last = out[out.length - 1];
  if (last && last.type === 'footing' && !last.attendre) last.attendre = true;
  else out.push(pauseStep());
}

function bikeSteps(seance) {
  const out = [], lastBlock = seance.blocs[seance.blocs.length - 1];
  for (const block of seance.blocs) {
    eachRep(block, out, lastRep => block.steps.forEach((step, i) => {
      const endsSeance = block === lastBlock && lastRep && i === block.steps.length - 1;
      if (step.k === 'recup' && endsSeance && block.n > 1 && (block.sets || 1) === 1) return;
      const e = {type: step.k};
      if (step.d) e.dist = step.d; else e.duree = step.t || 60;
      if (step.kmh && step.k === 'effort') e.allure = Math.round(3600 / step.kmh);
      out.push(e);
    }));
  }
  return out;
}

// Joue un bloc : séries × répétitions, avec le repos entre les séries.
function eachRep(block, out, play) {
  const sets = block.sets || 1, reps = block.n || 1;
  for (let s = 0; s < sets; s++) {
    for (let r = 0; r < reps; r++) play(r === reps - 1);
    if (s < sets - 1 && block.rest) out.push(rest(block.rest));
  }
}

function hiitSteps(seance) {
  const out = [], groups = seance.groupes || [];
  if (seance.warmup !== false) out.push({type: 'footing', duree: HIIT_WARMUP});
  groups.forEach((g, gi) => {
    if (gi > 0 && g.pause) out.push(pauseStep());
    const sets = g.sets || 1, reps = g.n || 1, next = groups[gi + 1];
    const betweenSets = g.rest > 0 ? g.rest : g.rec;
    for (let s = 0; s < sets; s++) for (let r = 0; r < reps; r++) {
      out.push({type: 'effort', duree: g.eff || 30});
      if (r < reps - 1) out.push(rest(g.rec || 0));
      else if (s < sets - 1 || (next && !next.pause)) out.push(rest(betweenSets));
    }
  });
  return out.filter(e => e.duree > 0);
}

// La dernière étape d'échauffement avant le premier effort ne s'arrête pas seule.
function waitAfterWarmup(steps, seance) {
  if (seance.attente === false) return steps;
  const firstWork = steps.findIndex(e => e.type === 'effort' || e.type === 'course');
  const warmup = steps.slice(0, Math.max(firstWork, 0)).reverse().find(e => e.type === 'footing');
  if (warmup) warmup.attendre = true;
  return steps;
}
