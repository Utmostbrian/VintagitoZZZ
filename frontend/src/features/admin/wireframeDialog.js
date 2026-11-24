/**
 * Marco de las ventanas del panel desde lg: se ancla a los bordes izquierdo, derecho y superior de su rect en el SVG
 * de 1440 px y se estira con la ventana. Cada diálogo fija `--dialog-left`, `--dialog-right`, `--dialog-top` y
 * `--dialog-height` con su rect; si la ventana es más baja que el dibujo, sube hasta que la ventana entra completa.
 */
export const WIREFRAME_DIALOG_FRAME = [
  'lg:absolute lg:top-(--dialog-offset-top) lg:right-(--dialog-right) lg:left-(--dialog-left)',
  'lg:flex lg:w-auto lg:max-w-none lg:flex-col',
  'lg:max-h-[calc(var(--viewport-height)_-_var(--dialog-offset-top)_-_var(--dialog-gap))]',
  'lg:[--dialog-gap:24px]',
  'lg:[--dialog-offset-top:max(var(--dialog-gap),min(var(--dialog-top),var(--viewport-height)_-_var(--dialog-height)_-_var(--dialog-gap)))]',
].join(' ');
