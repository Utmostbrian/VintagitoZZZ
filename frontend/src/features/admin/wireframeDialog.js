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
