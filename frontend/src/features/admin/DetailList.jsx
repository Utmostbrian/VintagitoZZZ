/** Datos de una ficha del panel en pares rótulo/valor; `rows` es una lista de [rótulo, valor]. */
export function DetailList({ rows }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-strong uppercase">{label}</dt>
          <dd className="mt-0.5 font-medium text-ink">{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
