// Onglets (un par sport, et les routes).
import {$} from '../dom.js?v=f658112c';

const TABS = ['course', 'velo', 'hiit', 'route'];

function showTab(tab) {
  document.body.dataset.tab = tab;
  localStorage.setItem('msTab', tab);
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab));
  TABS.forEach(t => { $('p-' + t).hidden = t !== tab; });
}

export function initTabs() {
  document.querySelector('nav.tabs').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    showTab(button.dataset.t);
    scrollTo({top: 0});
  });
  const last = localStorage.getItem('msTab');
  showTab(TABS.includes(last) ? last : TABS[0]);
}
