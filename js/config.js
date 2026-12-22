// Constantes du site. Rien d'autre que des valeurs : aucun état, aucun affichage.

// Dépôt GitHub qui héberge à la fois ce site, ses données (data/) et les fichiers de la montre (gpxnav/).
const isPages = location.hostname.endsWith('.github.io');
export const HOST = isPages ? location.hostname : 'norbertpointu.github.io';
export const OWNER = HOST.split('.')[0];
export const REPO = HOST;
export const BRANCH = 'main';
export const API = localStorage.getItem('gpxApi') || 'https://api.github.com';
// 127.0.0.1 : test local, les fichiers sont lus sur place.
export const IS_LOCAL = location.hostname === '127.0.0.1';
