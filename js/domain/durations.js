// Durées : lecture de ce qui est saisi, écriture à l'écran. Toujours en secondes.

const pad = n => String(n).padStart(2, '0');

/** 95 → 1'35 */
export function minSec(s) {
  s = Math.round(s);
  return Math.floor(s / 60) + "'" + pad(s % 60);
}

/** 95 → 1'35 ; 600 → 10 min ; 4500 → 1 h 15 */
export function duration(s) {
  if (s >= 3600) return Math.floor(s / 3600) + ' h ' + pad(Math.round(s % 3600 / 60));
  return s % 60 ? minSec(s) : Math.round(s / 60) + ' min';
}

/** Durées courtes du HIIT : 30 → 30 s ; 60 → 1 min ; 90 → 1'30 */
export function shortDuration(s) {
  if (s % 60 === 0) return s / 60 + ' min';
  return s >= 60 ? minSec(s) : s + ' s';
}

/** Valeur d'un champ de saisie : 90 → 1:30 ; 3900 → 1:05:00 */
export function toField(s) {
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return h ? h + ':' + pad(m) + ':' + pad(s % 60) : m + ':' + pad(s % 60);
}

/** « 1:30 » → 90 ; « 10 » → 600 (minutes) ; « 1:05:00 » → 3900 ; vide → 0 ; illisible → null */
export function parseDuration(text) {
  const v = text.trim().replace(/[’'"]/g, ':').replace(/[.,]/g, ':').replace(/:$/, '');
  if (!v) return 0;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(v)) return null;
  const n = v.split(':').map(Number);
  if (n.length === 1) return n[0] * 60;
  if (n.slice(1).some(x => x >= 60)) return null;
  return n.reduce((total, x) => total * 60 + x, 0);
}

/** Champs du HIIT : un nombre seul = des secondes (« 30 » → 30). */
export function parseShortDuration(text) {
  const v = text.trim();
  return /^\d+$/.test(v) ? Number(v) : parseDuration(v);
}
