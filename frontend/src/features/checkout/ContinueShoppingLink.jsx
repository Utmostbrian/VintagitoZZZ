import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';

export function ContinueShoppingLink({ className = '' }) {
  return (
    <Link to="/catalogo" className={`inline-flex min-h-11 items-center gap-2 font-heading text-lg ${className}`}>
      <Icon name="arrow-left" className="size-6" />
      Seguir comprando
    </Link>
  );
}
