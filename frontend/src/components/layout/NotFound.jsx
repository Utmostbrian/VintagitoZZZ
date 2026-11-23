import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';

export function NotFound() {
  return (
    <section className="page-container flex flex-col items-center gap-6 py-20 text-center">
      <img src="/assets/mascot/error.webp" alt="" width="200" height="200" className="size-48" />
      <h1 className="font-display text-4xl">Página no encontrada</h1>
      <p className="text-lg">La página que buscas no existe o cambió de dirección.</p>
      <Button as={Link} to="/" size="md">
        Volver al inicio
      </Button>
    </section>
  );
}
