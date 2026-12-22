// Le format des séances telles qu'on les édite, et leurs valeurs de départ.
//
// Course et vélo : {id, titre, blocs: [{n, sets, rest, pause, steps: [étape]}]}
//   n = répétitions, sets = séries, rest = repos entre séries (s)
//   étape : {k: footing|effort|recup|course, t: secondes, d: mètres,
//            v: % VMA (course), kmh: vitesse (vélo), eq: récup = temps d'effort}
// HIIT : {id, titre, partie, warmup, groupes: [{sets, rest, n, eff, rec, pause}]}
//   sets = blocs, n = répétitions, eff = effort (s), rec = récup (s)
// attente: false → pas de pause après l'échauffement (vélo, HIIT).

export const HIIT_WARMUP = 300;

const isWork = step => step.k === 'effort' || step.k === 'course';
/** Rang du premier bloc qui contient un effort, -1 s'il n'y en a pas. */
export const firstWorkBlock = seance => seance.blocs.findIndex(b => b.steps.some(isWork));

/**
 * Course : la montre attend-elle un appui avant ce bloc ? (jamais avant le premier)
 * Sans choix enregistré, c'est le cas du bloc du premier effort.
 */
export function pauseBefore(seance, blockIndex) {
  if (blockIndex < 1) return false;
  const {pause} = seance.blocs[blockIndex];
  if (pause !== undefined) return !!pause;
  return blockIndex === firstWorkBlock(seance) && seance.attente !== false;
}

export const newHiitGroup = () => ({sets: 1, rest: 0, n: 8, eff: 30, rec: 30});

export function newBlock(sport) {
  return sport === 'velo'
    ? {n: 1, steps: [{k: 'effort', t: 300, kmh: 30}, {k: 'recup', t: 120}]}
    : {n: 1, steps: [{k: 'effort', d: 200, v: 100}, {k: 'recup', eq: true}]};
}

export const newStep = sport => sport === 'course' ? {k: 'footing', t: 600} : {k: 'recup', t: 60};

/** Séance proposée par « + Nouvelle séance ». part : partie du plan HIIT affichée. */
export function newSeance(sport, id, part) {
  if (sport === 'hiit') return {id, titre: part + ' HIIT', partie: part, groupes: [newHiitGroup()]};
  if (sport === 'velo') return {id, titre: 'Vélo 5 × 3 min', blocs: [
    {n: 1, steps: [{k: 'footing', t: 900}]},
    {n: 5, steps: [{k: 'effort', t: 180, kmh: 32}, {k: 'recup', t: 120}]},
    {n: 1, steps: [{k: 'course', t: 600}]}]};
  return {id, titre: 'Fractionné 10 × 200 m', blocs: [
    {n: 1, steps: [{k: 'footing', t: 1200}]},
    {n: 10, steps: [{k: 'effort', d: 200, v: 100}, {k: 'recup', eq: true}]},
    {n: 1, steps: [{k: 'footing', t: 600}]}]};
}
