// Caja de despliegue del wireframe Colección Old Money (docs/DISENO.md): fondo blanco con borde 4, filas de 62 px
// en DM Sans 31 y la fila resaltada en negro.
export const DROPDOWN_BOX_CLASS = 'z-40 border-4 border-ink bg-paper';
const DROPDOWN_ROW_CLASS =
  'relative -mx-1 flex h-[62px] items-center justify-center font-sans text-[31px] leading-none lg:pl-2';
// Enlaces: se resalta la fila bajo el puntero o con el foco.
export const DROPDOWN_LINK_CLASS = `${DROPDOWN_ROW_CLASS} hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper`;
// Opciones de un listbox: solo la activa (data-active), que el puntero y las flechas mueven, para no pintar dos filas.
export const DROPDOWN_OPTION_CLASS = `${DROPDOWN_ROW_CLASS} data-active:bg-ink data-active:text-paper`;
