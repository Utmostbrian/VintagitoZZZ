/**
 * El botón pulsado se desmonta con su elemento de lista: sin esto el foco cae a <body> (WCAG 2.4.3).
 * Pasa el foco al botón del elemento vecino y avisa si no había vecino.
 */
export function focusNeighbourButton(button, itemSelector) {
  const item = button.closest(itemSelector);
  const neighbourButton = (item.nextElementSibling ?? item.previousElementSibling)?.querySelector('button');
  neighbourButton?.focus();
  return Boolean(neighbourButton);
}
