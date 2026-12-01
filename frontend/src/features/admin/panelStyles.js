/** Etiqueta gris de estado, la misma que usa la tabla del inventario. */
export const STATE_BADGE_CLASS = 'inline-block min-w-20 rounded-[5px] bg-canvas px-2 text-center text-xs leading-[25px] font-medium text-ink';

/** Clases de las tablas de Pedidos y Clientes, tomadas de la tabla del inventario. */
export const TABLE_CLASSES = {
  scroller: 'mt-4 overflow-x-auto',
  table: 'w-full text-left text-sm lg:text-xs',
  headRow: 'bg-canvas text-xs text-strong uppercase lg:text-[10px]',
  headCell: 'py-2 pr-4 font-medium first:rounded-l-[4px] first:pl-4 last:rounded-r-[4px]',
  row: 'border-b border-field',
  cell: 'py-2 pr-4 first:pl-4',
  action: 'min-h-11 px-2 text-sm underline hover:text-ink lg:text-xs',
};

/** Ventana de detalle (pedido, ficha de cliente) con el título visible. */
export const DETAIL_DIALOG_CLASSES = { frame: 'sm:max-w-[760px]', title: 'font-heading text-3xl text-ink' };
