import { useState } from 'react';
import { ApiError } from '@/services/apiClient';

const CONNECTION_ERROR = 'No pudimos conectar con el servidor. Intenta de nuevo en un momento.';

/** Error de validación en el navegador: su mensaje se muestra tal cual, como los 4xx de la API. */
export class FormError extends Error {}

// Los 4xx traen un mensaje para la persona (TRD §4); un 5xx o un corte de red no.
const messageFor = (error) =>
  error instanceof FormError || (error instanceof ApiError && error.status < 500) ? error.message : CONNECTION_ERROR;

/** Envío de un formulario del panel con su estado de espera y su mensaje de error. */
export function useFormSubmit(action) {
  const [state, setState] = useState({ pending: false, error: '' });

  const submit = async (event) => {
    event.preventDefault();
    setState({ pending: true, error: '' });
    try {
      await action();
      setState({ pending: false, error: '' });
    } catch (error) {
      setState({ pending: false, error: messageFor(error) });
    }
  };

  return { ...state, submit };
}
