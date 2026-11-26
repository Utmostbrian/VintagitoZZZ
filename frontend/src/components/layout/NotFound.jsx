import { ErrorScreen } from './ErrorScreen';

/**
 * 404 del wireframe «UPS, PARECE QUE LA PAGINA NO FUNCIONA» (1440 × 900): pantalla blanca sin barra ni pie,
 * el gato de error a la izquierda y los textos con el botón «Volver al inicio» a la derecha (cambio 41).
 */
export function NotFound() {
  return <ErrorScreen code="404" />;
}
