// Morceaux de page partagés par les cartes de séance et de route.
// `attrs` : attributs data-… qui disent à quoi s'applique le bouton.

const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
const TRASH = icon('M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h1.5v-8H10zm3.5 0v8H15v-8h-1.5z');
const CHEVRON = icon('M8.6 5.4 7.2 6.8 12.4 12l-5.2 5.2 1.4 1.4 6.6-6.6z');
const CHECKED = icon('M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm5 14 8-8-1.4-1.4L10 14.2l-2.6-2.6L6 13l4 4z');
const UNCHECKED = icon('M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm0 2v14h14V5H5z');

export const trashButton = (action, attrs, label) =>
  '<button class="ic" data-act="' + action + '" ' + attrs + ' aria-label="' + label + '" title="' + label + '">' + TRASH + '</button>';

export const chevronButton = (action, attrs, open) =>
  '<button class="ic chev' + (open ? ' on' : '') + '" data-act="' + action + '" ' + attrs + ' aria-expanded="' + open +
  '" aria-label="' + (open ? 'Replier' : 'Déplier') + '">' + CHEVRON + '</button>';

/** Case verte : ce que la montre charge par défaut. */
export const defaultButton = (action, attrs, on, label) =>
  '<button class="ic chk' + (on ? ' on' : '') + '" data-act="' + action + '" ' + attrs + ' aria-pressed="' + on +
  '" aria-label="' + label + '" title="' + label + '">' + (on ? CHECKED : UNCHECKED) + '</button>';

export const field = (label, input) => '<label class="f">' + label + input + '</label>';

export const checkbox = (attrs, checked, label, css = 'wait') =>
  '<label class="f chk ' + css + '"><input type="checkbox" ' + attrs + (checked ? ' checked' : '') + '><span>' + label + '</span></label>';

export const emptyBox = text => '<div class="empty">' + text + '</div>';
