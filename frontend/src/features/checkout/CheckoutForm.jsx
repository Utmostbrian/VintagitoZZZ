import { useEffect, useId, useRef, useState } from 'react';
import { PHONE_DIGITS_PATTERN } from '@vintagitozzz/database/constants';
import { normalizePhone } from '@vintagitozzz/database/phone';
import { Button } from '@/components/ui/Button';
import { CART_PANEL_CLASS, CART_PANEL_HEADING_CLASS, CART_PANEL_RULE_CLASS } from './cartPanelStyles';
import { WhatsAppOrderButton } from './WhatsAppOrderButton';

const UNPROCESSABLE_STATUS = 422;
const FIELD_ORDER = ['nombre', 'telefono', 'consentimiento'];
// Wireframe «04 · Carrito _ Tus datos» corregido (14/12/2026): campos de 632 × 42 con radio 11,5, relleno #E4E4E4 y trazo de
// 1 px; rótulos en DM Sans semibold y botones centrados de 394 × 79 y 391 × 76.
const INPUT_CLASS = 'mt-2 block min-h-11 w-full rounded-[11.5px] border border-ink bg-receipt px-4 text-base aria-invalid:border-2 aria-invalid:border-red-700 lg:mt-[13.5px] lg:min-h-[42px]';
const FIELD_LABEL_CLASS = 'text-xl font-semibold lg:text-2xl';
const ACTION_CLASS = 'w-full max-w-[394px] lg:min-h-[79px] lg:text-[2.5rem]';

function validate({ nombre, telefono, consentimiento }) {
  const errors = {};
  if (!nombre.trim()) errors.nombre = 'Escribe tu nombre.';
  if (!PHONE_DIGITS_PATTERN.test(normalizePhone(telefono))) {
    errors.telefono = 'Escribe tu celular con código de país, por ejemplo 591 70000000.';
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

/** Paso «Tus datos» (P-05): solo nombre, celular con código de país y aviso de privacidad (RF-09, RNF-05, RNF-07). */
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

  const errorProps = (field, hintId) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': [hintId, errors[field] && `${ids[field]}-error`].filter(Boolean).join(' ') || undefined,
  });

  return (
    <form noValidate onSubmit={handleSubmit} aria-labelledby={ids.heading} className={CART_PANEL_CLASS}>
      <h2 id={ids.heading} ref={headingRef} tabIndex={-1} className={CART_PANEL_HEADING_CLASS}>
        Tus datos
      </h2>
      <hr className={`${CART_PANEL_RULE_CLASS} mb-6`} />

      <div className="space-y-5 lg:space-y-[22px]">
        <div>
          <label htmlFor={ids.nombre} className={FIELD_LABEL_CLASS}>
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
          <label htmlFor={ids.telefono} className={FIELD_LABEL_CLASS}>
            Celular
          </label>
          {/* El wireframe no dibuja la ayuda: queda para el lector de pantalla y el ejemplo va de placeholder. */}
          <p id={`${ids.telefono}-hint`} className="sr-only">
            Con código de país, para coordinar tu pedido por WhatsApp.
          </p>
          <input
            id={ids.telefono}
            name="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="591 70000000"
            value={values.telefono}
            onChange={update('telefono')}
            className={INPUT_CLASS}
            {...errorProps('telefono', `${ids.telefono}-hint`)}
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
              className="mt-0.5 size-6 shrink-0 accent-ink lg:size-[23px]"
              {...errorProps('consentimiento', `${ids.consentimiento}-hint`)}
            />
            <div>
              <label htmlFor={ids.consentimiento} className="font-heading text-lg leading-none">
                Acepto el aviso de privacidad
              </label>
              <p id={`${ids.consentimiento}-hint`} className="mt-1 text-sm">
                Usamos tu nombre y celular solo para registrar y coordinar este pedido.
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

      <div className="mt-8 flex flex-col items-center gap-3 lg:mt-[45px] lg:gap-[18px]">
        <WhatsAppOrderButton sending={sending} className={ACTION_CLASS} />
        <Button type="button" size="lg" variant="outline" onClick={onBack} disabled={sending} className={`${ACTION_CLASS} border-[3px] lg:min-h-[76px]`}>
          Volver al carrito
        </Button>
      </div>
    </form>
  );
}
