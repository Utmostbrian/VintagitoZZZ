import { Button } from '@/components/ui/Button';

/** aria-disabled y no disabled para no perder el foco del teclado; el doble toque lo frena useOrderSubmission (CP-05). */
export function WhatsAppOrderButton({ sending }) {
  return (
    <Button
      type="submit"
      size="lg"
      aria-disabled={sending}
      aria-busy={sending}
      className="w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
    >
      {sending ? 'Enviando…' : 'Enviar pedido por WhatsApp'}
    </Button>
  );
}
