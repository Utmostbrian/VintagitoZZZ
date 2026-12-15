import { Button } from '@/components/ui/Button';

/** aria-disabled y no disabled para no perder el foco del teclado; el doble toque lo frena useOrderSubmission (CP-05). */
export function WhatsAppOrderButton({ sending, className = '' }) {
  return (
    <Button
      type="submit"
      size="lg"
      aria-disabled={sending}
      aria-busy={sending}
      className={`aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${className}`}
    >
      {sending ? 'Enviando…' : 'Enviar pedido'}
    </Button>
  );
}
