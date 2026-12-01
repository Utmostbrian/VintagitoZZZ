const PAGE_BUTTON_CLASS = 'min-h-11 rounded-(--radius-badge) px-3 hover:bg-canvas disabled:opacity-50';

/** Paginación por número de página (`pagina` y `limite` del API del panel), compartida por Pedidos y Clientes. */
export function PageNav({ page, pageSize, total, loading, onChange, noun }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Paginación" className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-strong">
      <p>
        {total} {noun} · Página {page} de {totalPages}
      </p>
      <div className="flex gap-1">
        <button type="button" disabled={page <= 1 || loading} onClick={() => onChange(page - 1)} className={PAGE_BUTTON_CLASS}>
          ‹ Anterior
        </button>
        <button type="button" disabled={page >= totalPages || loading} onClick={() => onChange(page + 1)} className={PAGE_BUTTON_CLASS}>
          Siguiente ›
        </button>
      </div>
    </nav>
  );
}
