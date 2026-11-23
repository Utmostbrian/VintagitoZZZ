import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';

export function ContinueShoppingLink({ className = '' }) {
  return (
    <Link to="/catalogo" className={`inline-flex min-h-11 items-start gap-[11.5px] font-heading text-xl leading-none lg:ml-[3px] ${className}`}>
      <Icon name="arrow-back" className="mt-[1.33px] h-[22.095px] w-[30.503px]" />
      Seguir comprando
    </Link>
  );
}
