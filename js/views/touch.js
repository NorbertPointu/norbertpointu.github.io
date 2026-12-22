// Particularités du téléphone : défilement et clavier.

// Un toucher pendant ou juste après un défilement ne doit rien ouvrir.
let lastScroll = 0, startY = null, moved = false;
export const isScrolling = () => moved || Date.now() - lastScroll < 300;

// Pendant la saisie, la barre d'onglets remonterait au-dessus du clavier et cacherait les champs.
const isTextField = el => !!el?.matches?.('input:not([type=checkbox]):not([type=file]),select,textarea');

export function initTouch() {
  addEventListener('scroll', () => { lastScroll = Date.now(); }, {passive: true});
  addEventListener('touchstart', e => { startY = e.touches[0].clientY; moved = false; }, {passive: true});
  addEventListener('touchmove', e => {
    if (startY !== null && Math.abs(e.touches[0].clientY - startY) > 8) moved = true;
  }, {passive: true});

  addEventListener('focusin', e => { if (isTextField(e.target)) document.body.classList.add('kb'); });
  addEventListener('focusout', () => setTimeout(() => {
    if (!isTextField(document.activeElement)) document.body.classList.remove('kb');
  }, 50));
}
