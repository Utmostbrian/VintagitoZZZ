import config from '../config/env.js';

// Endpoint público de la API transaccional de Brevo (docs/CAMBIOS_PRD_TRD.md, cambio 2).
const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';
const MAIL_TIMEOUT_MS = 10_000;

/** Envía un correo de texto por Brevo; lanza si Brevo no lo acepta. */
export async function sendMail({ to, subject, text }) {
  const response = await fetch(BREVO_SEND_URL, {
    method: 'POST',
    headers: { 'api-key': config.BREVO_API_KEY, 'content-type': 'application/json', 'accept': 'application/json' },
    body: JSON.stringify({ sender: { email: config.MAIL_FROM }, to: [{ email: to }], subject, textContent: text }),
    signal: AbortSignal.timeout(MAIL_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Brevo rechazó el correo con estado ${response.status}`);
}
