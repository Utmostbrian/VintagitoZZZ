import { Button } from '@/components/ui/Button';

/**
 * Botón de envío del pedido. Mientras envía queda aria-disabled en vez de disabled para no
 * perder el foco del teclado; el doble toque lo frena useOrderSubmission (CP-05).
 */
export function WhatsAppOrderButton({ sending }) {
  return (
    <Button type="submit" size="lg" aria-disabled={sending} aria-busy={sending} className="w-full">
      Enviar pedido por WhatsApp
    </Button>
  );
}
