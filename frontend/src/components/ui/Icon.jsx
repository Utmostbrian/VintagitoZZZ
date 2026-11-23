/**
 * Ícono del set del equipo UI (public/assets/icons). Se pinta con máscara CSS para que
 * herede el color del texto (currentColor) sin duplicar cada SVG como componente.
 */
export function Icon({ name, className = 'size-6', label }) {
  const source = `url(/assets/icons/${name}.svg)`;
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{ maskImage: source, WebkitMaskImage: source, maskSize: 'contain', maskRepeat: 'no-repeat', maskPosition: 'center' }}
    />
  );
}
