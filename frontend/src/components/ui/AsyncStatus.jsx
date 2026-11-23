const ROLE_BY_STATUS = { loading: 'status', error: 'alert' };

/**
 * Una línea de texto mientras una carga sigue en curso o si falla: los wireframes no dibujan
 * esqueletos ni bloques de error (CAMBIOS_PRD_TRD, cambio 7). El Core API en Render puede tardar
 * al despertar (TRD v1.4 §8), por eso la carga se anuncia con role="status".
 */
export function AsyncStatus({ status, loadingText = 'Cargando…', errorText, className = '' }) {
  const role = ROLE_BY_STATUS[status];
  if (!role) return null;
  return (
    <p role={role} className={`py-10 text-center font-heading text-lg ${className}`}>
      {status === 'loading' ? loadingText : errorText}
    </p>
  );
}
