import { PawRow } from './PawRow';

function Brand({ isPageHeading, subtitle }) {
  const Heading = isPageHeading ? 'h1' : 'p';
  return (
    <div className="flex flex-col items-center px-6 pt-[30px] text-paper">
      <span className="flex size-[151px] items-center justify-center overflow-hidden rounded-full bg-paper">
        <img src="/assets/mascot/logoprincipal.webp" alt="" width="196" height="196" className="size-[196px] max-w-none shrink-0" />
      </span>
      <Heading className="mt-[26px] font-display text-[1.3rem] leading-none">VINTAGITOZZZ</Heading>
      {subtitle && <p className="mt-[18px] font-heading text-base uppercase">{subtitle}</p>}
    </div>
  );
}

/**
 * Tarjeta negra de los wireframes «Inicio de sesión» con la fila decorativa del pie. Sin `title`
 * el formulario va sobre el negro (inicio de sesión); con `title` va en el panel blanco inferior.
 */
export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-(--viewport-height) flex-col bg-paper text-ink">
      <main className="flex justify-center px-4 pt-6 md:pt-[70px]">
        <div className="flex w-full max-w-[502px] flex-col overflow-hidden rounded-[30px] bg-ink">
          <Brand isPageHeading={!title} subtitle={subtitle} />
          {title ? (
            <section className="mt-4 flex min-h-[409px] flex-col items-center rounded-[20px] border-2 border-ink bg-paper px-6 pt-[30px] pb-10 text-center">
              <h1 className="text-2xl font-semibold">{title}</h1>
              {children}
            </section>
          ) : (
            children
          )}
        </div>
      </main>
      <PawRow />
    </div>
  );
}

/** Botón negro de las pantallas de recuperación («Enviar código», «Verificar», «Cambiar contraseña»). */
export function RecoveryButton({ pending, pendingLabel, children }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 min-w-[141px] rounded-lg bg-ink px-[18px] text-[1.05rem] font-semibold text-paper hover:bg-strong disabled:opacity-60"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Mensaje de error de los formularios de acceso, anunciado por lectores de pantalla. */
export function FormAlert({ message, className = '' }) {
  return (
    <p role="alert" className={`min-h-6 text-sm ${className}`}>
      {message}
    </p>
  );
}
