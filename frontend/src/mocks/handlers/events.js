import { http, HttpResponse } from 'msw';
import { EVENT_NAMES } from '@/lib/analytics';
import { db } from '../db';
import { apiPath, errorResponse } from '../http';

const KNOWN_EVENTS = new Set(Object.values(EVENT_NAMES));

/** POST /api/eventos: 204 para eventos del PRD, 422 para tipos desconocidos. */
export const eventHandlers = [
  http.post(apiPath('/api/eventos'), async ({ request }) => {
    const event = await request.json();
    if (!KNOWN_EVENTS.has(event?.tipo)) return errorResponse(422, 'EVENTO_DESCONOCIDO', 'Tipo de evento no admitido');
    db.events.push({ ...event, createdAt: new Date().toISOString() });
    return new HttpResponse(null, { status: 204 });
  }),
];
