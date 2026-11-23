import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { WhatsAppOrderButton } from './WhatsAppOrderButton';

const UNPROCESSABLE_STATUS = 422;
// Mismo patrón que valida la API (TRD 4.1): solo dígitos, con código de país.
const INTERNATIONAL_PHONE = /^\d{8,15}$/;
const FIELD_ORDER = ['nombre', 'telefono', 'consentimiento'];
const INPUT_CLASS = 'mt-2 block min-h-11 w-full rounded-lg border-2 border-ink bg-field px-4 text-base aria-invalid:border-red-700';

const normalizePhone = (phone) => phone.replace(/[\s\-+().]/g, '');

function validate({ nombre, telefono, consentimiento }) {
  const errors = {};
  if (!nombre.trim()) errors.nombre = 'Escribe tu nombre.';
  if (!INTERNATIONAL_PHONE.test(normalizePhone(telefono))) {
    errors.telefono = 'Escribe tu teléfono con código de país, por ejemplo 591 70000000.';
  }
  if (!consentimiento) errors.consentimiento = 'Acepta el aviso de privacidad para enviar tu pedido.';
  return errors;
}

function submissionMessage(error) {
  if (error.status === UNPROCESSABLE_STATUS && error.message) return error.message;
  return 'No pudimos enviar tu pedido. Revisa tu conexión y vuelve a intentarlo.';
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-700">
      {message}
    </p>
  );
}

/** Paso «Tus datos» (P-05): solo nombre, teléfono internacional y aviso de privacidad (RF-09, RNF-05, RNF-07). */
export function CheckoutForm({ sending, submitError, onSubmit, onBack }) {
  const ids = { nombre: useId(), telefono: useId(), consentimiento: useId(), heading: useId() };
  const headingRef = useRef(null);
  const [values, setValues] = useState({ nombre: '', telefono: '', consentimiento: false });
  const [errors, setErrors] = useState({});

  useEffect(() => headingRef.current?.focus(), []);

  const update = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (sending) return;
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      event.currentTarget.elements.namedItem(firstInvalid).focus();
      return;
    }
    onSubmit({ nombre: values.nombre.trim(), telefono: normalizePhone(values.telefono) });
  };

  const errorProps = (field) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${ids[field]}-error` : undefined,
  });

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby={ids.heading} className="rounded-cart border-2 border-ink px-5 py-6 sm:px-10 sm:py-8">
      <h2 id={ids.heading} ref={headingRef} tabIndex={-1} className="font-heading text-[2.75rem] leading-none">
        Tus datos
      </h2>
      <hr className="mt-4 mb-6 border-t-2 border-line" />

      <div className="space-y-5">
        <div>
          <label htmlFor={ids.nombre} className="font-heading text-lg">
            Nombre
          </label>
          <input
            id={ids.nombre}
            name="nombre"
            autoComplete="name"
            value={values.nombre}
            onChange={update('nombre')}
            className={INPUT_CLASS}
            {...errorProps('nombre')}
          />
          <FieldError id={`${ids.nombre}-error`} message={errors.nombre} />
        </div>

        <div>
          <label htmlFor={ids.telefono} className="font-heading text-lg">
            Teléfono
          </label>
          <p id={`${ids.telefono}-hint`} className="text-sm">
            Con código de país, para coordinar tu pedido por WhatsApp.
          </p>
          <input
            id={ids.telefono}
            name="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.telefono}
            onChange={update('telefono')}
            className={INPUT_CLASS}
            {...errorProps('telefono')}
            aria-describedby={[`${ids.telefono}-hint`, errors.telefono && `${ids.telefono}-error`].filter(Boolean).join(' ')}
          />
          <FieldError id={`${ids.telefono}-error`} message={errors.telefono} />
        </div>

        <div>
          <div className="flex items-start gap-3">
            <input
              id={ids.consentimiento}
              name="consentimiento"
              type="checkbox"
              checked={values.consentimiento}
              onChange={update('consentimiento')}
              className="mt-0.5 size-6 shrink-0 accent-ink"
              {...errorProps('consentimiento')}
              aria-describedby={[`${ids.consentimiento}-hint`, errors.consentimiento && `${ids.consentimiento}-error`].filter(Boolean).join(' ')}
            />
            <div>
              <label htmlFor={ids.consentimiento} className="font-heading text-lg">
                Acepto el aviso de privacidad
              </label>
              <p id={`${ids.consentimiento}-hint`} className="text-sm">
                Usamos tu nombre y teléfono solo para registrar y coordinar este pedido.
              </p>
            </div>
          </div>
          <FieldError id={`${ids.consentimiento}-error`} message={errors.consentimiento} />
        </div>
      </div>

      {submitError && (
        <p role="alert" className="mt-6 rounded-lg border-2 border-red-700 px-4 py-3 text-red-700">
          {submissionMessage(submitError)}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <WhatsAppOrderButton sending={sending} />
        <Button type="button" variant="outline" onClick={onBack} disabled={sending}>
          Volver al carrito
        </Button>
      </div>
    </form>
  );
}
