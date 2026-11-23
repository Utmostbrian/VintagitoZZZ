import { Button } from '@/components/ui/Button';

/** Aviso de carga fallida con reintento; el Core API en Render puede tardar o fallar al despertar (TRD v1.4 §8). */
export function SectionError({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-lg">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
  );
}
