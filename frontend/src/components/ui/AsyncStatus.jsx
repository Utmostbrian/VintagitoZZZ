/**
 * Una línea de texto mientras una carga sigue en curso o si falla: los wireframes no dibujan
 * esqueletos ni bloques de error (CAMBIOS_PRD_TRD, cambio 7). El Core API en Render puede tardar
 * al despertar (TRD v1.4 §8), por eso la carga se anuncia con role="status".
 */
export function AsyncStatus({ status, loadingText = 'Cargando…', errorText, className = '' }) {
  const lineClass = `py-10 text-center font-heading text-lg ${className}`;
  if (status === 'loading') {
    return (
      <p role="status" className={lineClass}>
        {loadingText}
      </p>
    );
  }
  if (status === 'error') {
    return (
      <p role="alert" className={lineClass}>
        {errorText}
      </p>
    );
  }
  return null;
}
