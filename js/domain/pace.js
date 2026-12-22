// Allures calculées depuis la VMA.

/** Allure en s/km pour un pourcentage de VMA ; null si l'un des deux manque. */
export const paceAt = (percent, vma) => vma && percent ? 3600 / (vma * percent / 100) : null;

/** Durée d'une étape en secondes, estimée depuis l'allure si elle est définie en distance. */
export function stepTime(step, vma) {
  const pace = paceAt(step.v, vma);
  return step.d && pace ? step.d * pace / 1000 : step.t || 0;
}
