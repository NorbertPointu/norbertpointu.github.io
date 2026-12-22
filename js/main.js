// Point d'entrée : branche les vues, charge les données, affiche.
import {errorText} from './github.js?v=f658112c';
import {state} from './state.js?v=f658112c';
import {loadData, pendingCount} from './store.js?v=f658112c';
import {initHeader, setStatus} from './views/header.js?v=f658112c';
import {initRoutes, renderRoutes} from './views/routes.js?v=f658112c';
import {fillSettings, initSeances, renderSeances} from './views/seances.js?v=f658112c';
import {initSettings} from './views/settings.js?v=f658112c';
import {initTabs} from './views/tabs.js?v=f658112c';
import {initTouch} from './views/touch.js?v=f658112c';

function render() {
  renderSeances();
  renderRoutes();
}

async function load() {
  await loadData();
  fillSettings();
  render();
}

initTouch();
initTabs();
initHeader();
initSettings({onNewToken: () => { if (!pendingCount()) load(); }});
initSeances();
initRoutes();
render();   // « Chargement… »

load()
  .then(() => setStatus(state.vma ? '' : 'Indique ta VMA (onglet Course) pour voir les allures.'))
  .catch(e => setStatus(e.status === 401 ? errorText(e) : 'Impossible de lire les données. Vérifie la connexion.', 'err'));
