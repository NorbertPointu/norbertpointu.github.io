// Résumé d'une séance, ligne par ligne (HTML), affiché sur sa carte.
import {duration, minSec, shortDuration} from './durations.js?v=f658112c';
import {paceAt, stepTime} from './pace.js?v=f658112c';
import {firstWorkBlock, pauseBefore} from './seances.js?v=f658112c';

const PAUSE = '<li class="pz">⏸ Pause</li>';
const li = text => '<li>' + text + '</li>';
const strong = text => '<span class="pace">' + text + '</span>';

export function recapLines(seance, sport, vma) {
  if (sport === 'hiit') return hiitLines(seance);
  if (sport === 'course') return seance.blocs.flatMap((b, i) =>
    [...(pauseBefore(seance, i) ? [PAUSE] : []), li(blockText(b, runStepText, vma))]);
  const lines = seance.blocs.map(b => li(blockText(b, bikeStepText)));
  const at = firstWorkBlock(seance);
  if (seance.attente !== false && at > 0) lines.splice(at, 0, PAUSE);
  return lines;
}

function hiitLines(seance) {
  const groups = seance.groupes || [], lines = [];
  if (seance.warmup !== false) {
    lines.push(li('Echauffement 5 min'));
    if (seance.attente !== false && groups.length) lines.push(PAUSE);
  }
  groups.forEach((g, i) => {
    if (i > 0 && g.pause) lines.push(PAUSE);
    lines.push(li((g.sets > 1 ? g.sets + ' × ' : '') + (g.n || 1) + ' × ' + strong(shortDuration(g.eff || 30)) +
      ' / ' + shortDuration(g.rec || 0) + (g.sets > 1 && g.rest > 0 ? ' · ' + minSec(g.rest) + ' entre blocs' : '')));
  });
  return lines;
}

function blockText(block, stepText, vma) {
  let text = block.steps.map((s, i) => stepText(s, block.steps[i - 1], vma)).join(' + ');
  if (block.n > 1) text = block.n + ' × (' + text + ')';
  if (block.sets > 1) text = block.sets + ' séries de ' + text +
    (block.rest ? ', ' + duration(block.rest) + ' entre les séries' : '');
  return text;
}

const BIKE_NAMES = {footing: 'roulage', effort: 'effort', recup: 'récup', course: 'retour au calme'};
function bikeStepText(step) {
  const amount = !step.d ? duration(step.t || 0) : step.d >= 1000 ? step.d / 1000 + ' km' : step.d + ' m';
  return (BIKE_NAMES[step.k] || step.k) + ' ' + amount + (step.kmh ? ' à ' + strong(step.kmh + ' km/h') : '');
}

function runStepText(step, previous, vma) {
  const amount = step.d ? step.d + ' m' : duration(step.t || 0);
  if (step.k === 'recup') {
    if (!step.eq) return 'récup ' + amount + ' footing';
    const time = previous ? stepTime(previous, vma) : 0;
    return 'récup = temps d’effort' + (time ? ' (' + minSec(time) + ')' : '');
  }
  if (step.k === 'course') return 'course ' + (step.d ? step.d / 1000 + ' km' : amount);
  if (!step.v) return 'footing ' + amount;
  const pace = paceAt(step.v, vma);
  return amount + ' à ' + step.v + ' % VMA' + (pace ? ' ' + strong(minSec(pace) + ' /km') : '');
}
