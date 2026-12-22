// Fenêtre « Réglages » : clé GitHub, fichiers de la montre.
import {HOST, REPO} from '../config.js?v=f658112c';
import {$} from '../dom.js?v=f658112c';
import {watchFiles} from '../files.js?v=f658112c';
import {errorText, forgetToken, hasToken, tryToken} from '../github.js?v=f658112c';
import {pendingCount, requestRebuild} from '../store.js?v=f658112c';
import {renderSend, send, setStatus} from './header.js?v=f658112c';

/** Vrai si on peut modifier ; sinon ouvre les réglages pour demander la clé. */
export function requireToken() {
  if (hasToken()) return true;
  openSettings();
  setStatus('Pour modifier, ajoute d’abord ta clé GitHub.', 'err');
  return false;
}

function openSettings() {
  renderConnection();
  if (!$('dlg').open) $('dlg').showModal();
}

function renderConnection() {
  $('cle').hidden = hasToken();
  $('conn').innerHTML = hasToken()
    ? 'Clé GitHub enregistrée dans ce navigateur. <button class="ghost" id="oubli">Oublier la clé</button>'
    : 'Mode lecture seule : aucune clé GitHub.';
  renderSend();
}

async function saveToken(onNewToken) {
  const token = $('tok').value.trim();
  if (!token) return;
  setStatus('Vérification de la clé…');
  try {
    await tryToken(token);
  } catch (e) {
    setStatus(errorText(e), 'err');
    return;
  }
  $('tok').value = '';
  renderConnection();
  setStatus('Clé enregistrée.', 'ok');
  $('dlg').close();
  onNewToken();
}

function rebuild() {
  if (!requireToken()) return;
  if (pendingCount() && !confirm('Envoyer aussi les modifications en attente ?')) return;
  $('dlg').close();
  requestRebuild();
  send();
}

async function downloadZip() {
  if (!window.JSZip) {
    setStatus('Zip indisponible (pas de connexion ?).', 'err');
    return;
  }
  const zip = new JSZip();
  for (const [path, content] of Object.entries(watchFiles().files)) zip.file(path, content);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await zip.generateAsync({type: 'blob'}));
  link.download = 'gpxnav.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

export function initSettings({onNewToken}) {
  $('repoNom').textContent = REPO;
  $('adr').textContent = 'Adresse lue par la montre : https://' + HOST + '/gpxnav/';
  $('gear').addEventListener('click', openSettings);
  $('dlgClose').addEventListener('click', () => $('dlg').close());
  $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
  $('maj').addEventListener('click', rebuild);
  $('zip').addEventListener('click', downloadZip);
  $('tokOk').addEventListener('click', () => saveToken(onNewToken));
  $('conn').addEventListener('click', e => {
    if (e.target.id !== 'oubli') return;
    forgetToken();
    renderConnection();
    setStatus('Clé oubliée.');
  });
  renderConnection();
}
