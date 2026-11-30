/**
 * Marco de las ventanas del panel desde lg: conserva el ancho de su rect en el SVG de 1440 px (`--dialog-left` y
 * `--dialog-right`) y se estira con la ventana, pero va centrado en ella en ambos ejes (pedido del 26/11/2026).
 * `--dialog-height` es el alto del dibujo; si la ventana es más baja, sube hasta que entra completa.
 */
export const WIREFRAME_DIALOG_FRAME = [
  'lg:absolute lg:top-(--dialog-offset-top) lg:right-(--dialog-inset) lg:left-(--dialog-inset)',
  'lg:w-auto lg:max-w-none',
  'lg:[--dialog-inset:calc((var(--dialog-left)_+_var(--dialog-right))/2)]',
  'lg:[--modal-max-height:calc(var(--viewport-height)_-_var(--dialog-offset-top)_-_var(--dialog-gap))]',
  'lg:[--dialog-gap:24px]',
  'lg:[--dialog-offset-top:max(var(--dialog-gap),(var(--viewport-height)_-_var(--dialog-height))/2)]',
].join(' ');

/**
 * Piezas comunes de «Editar presentación de la colección»: los SVG de Mi página y de Inventario la dibujan con el
 * mismo rect de 923 × 406, la misma bajada, el mismo campo y los mismos botones. El título y el peso de los rótulos
 * cambian entre ambos SVG, por eso quedan en cada diálogo.
 */
export const COLLECTION_DIALOG = {
  frame: `max-w-[923px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:367px] lg:[--dialog-right:150px] lg:[--dialog-height:406px]`,
  box: 'sm:rounded-[28.5px]',
  form: 'px-6 pb-13.5 sm:pr-9 sm:pl-7.5',
  subtitle: 'mt-2 text-lg font-medium sm:mt-1',
  grid: 'mt-6 grid gap-6 sm:mt-5.5 sm:grid-cols-[420fr_402fr] sm:gap-7.25',
  image: 'h-38.75 rounded-[15.4px]',
  field: 'h-11 w-full rounded-[9.5px] border border-field-border bg-receipt px-4 lg:pointer-fine:h-10',
  actions: 'mt-16 flex flex-wrap justify-end gap-5.5',
  action: 'w-34.5 font-sans text-2xl! font-semibold lg:pointer-fine:min-h-10.5',
};
