// Lecture et écriture dans le dépôt GitHub. La clé reste dans ce navigateur.
import {API, BRANCH, IS_LOCAL, OWNER, REPO} from './config.js?v=f658112c';
import {sleep} from './dom.js?v=f658112c';

let token = localStorage.getItem('gpxToken') || '';
export const hasToken = () => !!token;
export function forgetToken() {
  localStorage.removeItem('gpxToken');
  token = '';
}

/** Essaie la clé et ne la garde que si elle permet d'écrire dans le dépôt. */
export async function tryToken(candidate) {
  const previous = token;
  token = candidate;
  try {
    const repo = await api('GET', '');
    if (repo.permissions && repo.permissions.push === false) throw httpError(403);
    localStorage.setItem('gpxToken', candidate);
  } catch (e) {
    token = previous;
    throw e;
  }
}

function httpError(status) {
  const e = new Error('HTTP ' + status);
  e.status = status;
  return e;
}

export function errorText(e) {
  if (e?.status === 401) return 'Clé GitHub refusée ou expirée : recrée-en une (Réglages).';
  if (e?.status === 403 || e?.status === 404) return 'La clé GitHub n’a pas le droit d’écrire dans ' + REPO + '.';
  return 'Pas de réponse de GitHub. Vérifie la connexion et réessaie.';
}

const repoUrl = path => API + '/repos/' + OWNER + '/' + REPO + path;

async function api(method, path, body) {
  const r = await fetch(repoUrl(path), {
    method, cache: 'no-store',
    headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json'},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw httpError(r.status);
  return r.status === 204 ? null : r.json();
}

/** Fichier JSON du dépôt, null s'il n'existe pas. Avec la clé : dernière version ; sans : version publiée. */
export async function readJson(path) {
  const r = token && !IS_LOCAL
    ? await fetch(repoUrl('/contents/' + path + '?ref=' + BRANCH), {cache: 'no-store',
        headers: {Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json'}})
    : await fetch(path + '?t=' + Date.now(), {cache: 'no-store'});
  if (r.status === 404) return null;
  if (!r.ok) throw httpError(r.status);
  return r.json();
}

// Empreinte d'un fichier telle que git la calcule : évite d'envoyer ce qui n'a pas changé.
async function blobSha(text) {
  const body = new TextEncoder().encode(text), head = new TextEncoder().encode('blob ' + body.length + '\0');
  const all = new Uint8Array(head.length + body.length);
  all.set(head);
  all.set(body, head.length);
  const hash = await crypto.subtle.digest('SHA-1', all);
  return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Un seul commit pour tous les fichiers. files : {chemin: texte, ou null pour supprimer}.
 * Les fichiers de la montre (gpxnav/) absents de `files` sont supprimés.
 * Rend faux s'il n'y avait rien à changer.
 */
export async function commit(files, message) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await commitOnce(files, message);
    } catch (e) {
      // le dépôt a bougé pendant l'envoi : un seul nouvel essai
      if (attempt > 0 || (e.status !== 409 && e.status !== 422)) throw e;
      await sleep(1500);
    }
  }
}

async function commitOnce(files, message) {
  const ref = await api('GET', '/git/ref/heads/' + BRANCH);
  const base = await api('GET', '/git/commits/' + ref.object.sha);
  const {tree} = await api('GET', '/git/trees/' + base.tree.sha + '?recursive=1');
  const changes = await listChanges(files, Object.fromEntries(tree.filter(t => t.type === 'blob').map(t => [t.path, t.sha])));
  if (!changes.length) return false;
  const newTree = await api('POST', '/git/trees', {base_tree: base.tree.sha, tree: changes});
  const newCommit = await api('POST', '/git/commits', {message, tree: newTree.sha, parents: [ref.object.sha]});
  await api('PATCH', '/git/refs/heads/' + BRANCH, {sha: newCommit.sha});
  return true;
}

async function listChanges(files, existing) {
  const write = (path, content) => ({path, mode: '100644', type: 'blob', content});
  const remove = path => ({path, mode: '100644', type: 'blob', sha: null});
  const out = [];
  for (const [path, content] of Object.entries(files)) {
    if (content === null) { if (existing[path]) out.push(remove(path)); }
    else if (existing[path] !== await blobSha(content)) out.push(write(path, content));
  }
  for (const path of Object.keys(existing)) if (path.startsWith('gpxnav/') && !(path in files)) out.push(remove(path));
  return out;
}
