// Petits outils communs aux vues.

export const $ = id => document.getElementById(id);

const ENTITIES = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
/** Texte saisi → HTML sans danger. À utiliser pour tout ce qui vient des données. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const clone = o => JSON.parse(JSON.stringify(o));
