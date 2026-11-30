const VARIANTS = {
  primary: 'bg-ink text-paper hover:bg-strong active:bg-strong',
  outline: 'border-2 border-ink bg-paper text-ink hover:bg-canvas active:bg-canvas',
  inverse: 'bg-paper text-ink hover:bg-canvas active:bg-canvas',
  ghostOnDark: 'border-2 border-paper bg-ink text-paper hover:bg-strong active:bg-strong',
};

const SIZES = {
  sm: 'min-h-11 px-4 text-sm',
  md: 'min-h-12 px-6 text-lg',
  lg: 'min-h-14 px-9 text-2xl md:text-[2rem]',
};

/** Botón de los wireframes, con el radio común de botones; `as` permite usarlo como Link sin duplicar estilos. */
export function Button({ as: Component = 'button', variant = 'primary', size = 'md', className = '', ...props }) {
  const typeProps = Component === 'button' ? { type: props.type ?? 'button' } : {};
  return (
    <Component
      {...typeProps}
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-button font-heading leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    />
  );
}
