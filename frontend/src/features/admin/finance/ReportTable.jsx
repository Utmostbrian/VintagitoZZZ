import { EmptyNotice } from './Panel';
import { formatCell } from './reportFormat';

/** Tabla genérica de un reporte del Core API: columnas con su formato y filas por clave. */
export function ReportTable({ caption, columns, rows }) {
  if (!rows.length) return <EmptyNotice>No hay datos para este período.</EmptyNotice>;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-canvas text-xs uppercase text-strong">
          <tr>
            {columns.map((column) => (
              <th key={column.clave} scope="col" className="px-4 py-3 font-medium">
                {column.etiqueta}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-receipt last:border-0">
              {columns.map((column) => (
                <td key={column.clave} className="px-4 py-3">
                  {formatCell(row[column.clave], column.formato)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Totales del reporte (resumen) como lista de pares etiqueta–valor. */
export function ReportSummary({ items }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.clave} className="rounded-(--radius-panel) border border-receipt p-4">
          <dt className="text-xs uppercase text-line">{item.etiqueta}</dt>
          <dd className="mt-1 font-heading text-2xl text-ink">{formatCell(item.valor, item.formato)}</dd>
        </div>
      ))}
    </dl>
  );
}
