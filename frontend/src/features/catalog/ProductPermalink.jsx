import { Navigate, useParams } from 'react-router';
import { productHref } from './productLink';

const CATALOG_LOCATION = { pathname: '/catalogo', search: '' };

/** /prenda/:id, la URL canónica de la prenda: abre su ficha sobre el catálogo. */
export default function ProductPermalink() {
  const { id } = useParams();
  return <Navigate replace to={productHref(CATALOG_LOCATION, id)} />;
}
