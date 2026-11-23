import { Link } from 'react-router';
import { formatCell, formatPeriod, formatTime, REPORTS_SECTION, sectionForQuery, sectionHref } from './chatFormat';

export const UNAVAILABLE_NOTICE = 'no_disponible';

function ReportLink({ section, children }) {
  return (
    <Link to={sectionHref(section)} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
      {children}
    </Link>
  );
}

function AnswerTable({ tabla }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-ink">
            {tabla.columnas.map((column) => (
              <th key={column.etiqueta} scope="col" className={`py-2 pr-6 font-semibold ${column.formato === 'texto' ? '' : 'text-right'}`}>
                {column.etiqueta}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabla.filas.map((row) => (
            <tr key={row.join('|')} className="border-b border-field last:border-0">
              {row.map((value, index) => {
                const { formato } = tabla.columnas[index];
                return (
                  <td key={tabla.columnas[index].etiqueta} className={`py-2 pr-6 ${formato === 'texto' ? '' : 'text-right tabular-nums'}`}>
                    {formatCell(value, formato)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AnswerDetails({ respuesta }) {
  const section = sectionForQuery(respuesta.consulta);
  return (
    <div className="mt-4 space-y-3">
      {respuesta.periodo && <p className="text-sm text-muted">Periodo: {formatPeriod(respuesta.periodo)}</p>}
      {respuesta.tabla && <AnswerTable tabla={respuesta.tabla} />}
      {respuesta.consultas_disponibles && (
        <ul aria-label="Consultas disponibles" className="list-disc space-y-1 pl-5 text-sm">
          {respuesta.consultas_disponibles.map((query) => (
            <li key={query.consulta}>{query.descripcion}</li>
          ))}
        </ul>
      )}
      {section && <ReportLink section={section}>Ver reporte en {section.label}</ReportLink>}
    </div>
  );
}

function UnavailableNotice() {
  return (
    <>
      <p>El asistente no está disponible en este momento. El resto del panel sigue funcionando y las cifras están en los reportes.</p>
      <ReportLink section={REPORTS_SECTION}>Ver reportes en {REPORTS_SECTION.label}</ReportLink>
    </>
  );
}

/** Burbuja del hilo: ASISTENTE con borde negro y TÚ en negro, como en el wireframe P-12. */
export function ChatMessage({ message }) {
  const fromUser = message.autor === 'usuario';
  return (
    <li className={`flex flex-col ${fromUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`w-fit max-w-full rounded-panel border-2 border-ink px-4 py-4 md:px-5 ${fromUser ? 'bg-ink text-paper md:max-w-[70%]' : 'bg-paper md:max-w-[85%]'}`}
      >
        <p className={`mb-2 text-[0.7rem] font-semibold uppercase ${fromUser ? 'text-paper' : 'text-muted'}`}>{fromUser ? 'Tú' : 'Asistente'}</p>
        {message.aviso === UNAVAILABLE_NOTICE ? <UnavailableNotice /> : <p className="whitespace-pre-line">{message.texto}</p>}
        {message.respuesta && <AnswerDetails respuesta={message.respuesta} />}
      </div>
      {message.fecha && (
        <time dateTime={message.fecha} className="mt-1.5 px-1 text-xs text-muted">
          {formatTime(message.fecha)}
        </time>
      )}
    </li>
  );
}
