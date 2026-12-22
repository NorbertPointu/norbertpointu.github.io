// En-tête : message d'état et bouton « Envoyer vers la montre ».
import {$, sleep} from '../dom.js?v=f658112c';
import {errorText, hasToken} from '../github.js?v=f658112c';
import {pendingCount, recordChange, sendChanges} from '../store.js?v=f658112c';

export function setStatus(text, kind = '') {
  $('etat').textContent = text || '';
  $('etat').className = kind;
}

export function renderSend() {
  $('send').disabled = sending || !pendingCount() || !hasToken();
  $('nb').textContent = pendingCount();
}

/** Note une modification et met à jour le compteur. */
export function changed(label, files) {
  recordChange(label, files);
  renderSend();
  const n = pendingCount();
  setStatus(n ? n + ' modification' + (n > 1 ? 's' : '') + ' à envoyer' : 'Aucune modification à envoyer', 'ok');
}

let sending = false;
export async function send() {
  if (sending || !hasToken()) return;
  sending = true;
  renderSend();
  setStatus('Envoi vers la montre…');
  try {
    const result = await sendChanges();
    if (result.changed) {
      setStatus('Envoyé. Publication en cours…');
      waitForPublication(result.maj);
    } else setStatus('Rien à changer : la montre est déjà à jour.', 'ok');
  } catch (e) {
    setStatus(errorText(e), 'err');
  } finally {
    sending = false;
    renderSend();
  }
}

// Attend que GitHub Pages serve la nouvelle version de index.json. Un nouvel envoi remplace l'attente.
let currentWait = 0;
async function waitForPublication(maj) {
  const mine = ++currentWait;
  for (let i = 0; i < 24 && mine === currentWait; i++) {
    await sleep(i ? 10000 : 3000);
    try {
      const r = await fetch('gpxnav/index.json?t=' + Date.now(), {cache: 'no-store'});
      if ((await r.json()).maj === maj && mine === currentWait) {
        setStatus('Montre à jour : relance MySport sur la montre.', 'ok');
        return;
      }
    } catch { /* pas encore publié, ou pas de réseau : on réessaie */ }
  }
  if (mine === currentWait) setStatus('Envoyé. GitHub met parfois quelques minutes à publier.');
}

export function initHeader() {
  $('send').addEventListener('click', send);
  addEventListener('beforeunload', e => {
    if (!pendingCount()) return;
    e.preventDefault();
    e.returnValue = '';
  });
}
