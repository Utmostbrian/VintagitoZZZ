/** El botón pulsado se desmonta con su elemento de lista y el foco caería a <body> (WCAG 2.4.3); devuelve si había vecino. */
export function focusNeighbourButton(button, itemSelector) {
  const item = button.closest(itemSelector);
  const neighbourButton = (item.nextElementSibling ?? item.previousElementSibling)?.querySelector('button');
  neighbourButton?.focus();
  return Boolean(neighbourButton);
}
