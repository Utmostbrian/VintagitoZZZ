import { http, HttpResponse } from 'msw';
import { toIsoDay } from '@/features/admin/finance/financePeriods';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { currentUser } from '../auth';
import { nextOrderCode } from '../orders';
import { parseCsv } from './financeCsv';
import { requireAdmin } from './financeShared';

const REQUIRED_COLUMNS = ['fecha', 'titulo', 'estilo', 'tipo', 'precio'];
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LATIN_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const isCsvFile = (file) => Boolean(file) && typeof file !== 'string' && (file.type === 'text/csv' || /\.csv$/i.test(file.name ?? ''));
const findBySlugOrName = (items, value) =>
  items.find((item) => item.slug === value.toLowerCase() || item.nombre.toLowerCase() === value.toLowerCase());

const toDayMatches = (date, isoDay) => !Number.isNaN(date.getTime()) && date.toISOString().startsWith(isoDay);

/** Acepta AAAA-MM-DD o DD/MM/AAAA (formato de Excel en es-BO); hoy cuenta como pasado en la zona local. */
function parseSaleDate(value) {
  const iso = value.match(ISO_DATE);
  const latin = value.match(LATIN_DATE);
  const [year, month, day] = iso ? iso.slice(1) : latin ? [latin[3], latin[2], latin[1]] : [];
  const isoDay = `${year}-${month}-${day}`;
  const date = new Date(`${isoDay}T12:00:00Z`);
  return year && toDayMatches(date, isoDay) && isoDay <= toIsoDay(new Date()) ? date : null;
}

const parseAmount = (value) => (value === '' ? null : Number(value.replace(',', '.')));

function validateRow(record) {
  const date = parseSaleDate(record.fecha);
  const style = findBySlugOrName(db.styles, record.estilo);
  const type = findBySlugOrName(db.types, record.tipo);
  const price = parseAmount(record.precio);
  const cost = parseAmount(record.costo ?? '');
  if (!date) return { error: 'Fecha inválida o futura' };
  if (!record.titulo) return { error: 'Falta el título' };
  if (!style) return { error: 'Estilo desconocido' };
  if (!type) return { error: 'Tipo de prenda desconocido' };
  if (!(price > 0)) return { error: 'Precio inválido' };
  if (cost !== null && !(cost >= 0)) return { error: 'Costo inválido' };
  return { sale: { date: date.toISOString(), title: record.titulo, style: style.slug, type: type.slug, price, cost } };
}

function createImportedOrder(sale) {
  const code = nextOrderCode();
  db.orders.push({
    _id: `ord-${code.toLowerCase()}`,
    codigo_orden: code,
    cliente_id: null,
    items: [{ titulo: sale.title, estilo: sale.style, tipo: sale.type, precio_unitario: sale.price, costo_unitario: sale.cost }],
    total: sale.price,
    estado_flujo: 'entregado',
    origen: 'importado',
    createdAt: sale.date,
    fecha_pago: sale.date,
    historial_estados: [{ estado: 'entregado', fecha: new Date().toISOString(), actor: currentUser().id }],
  });
}

/** Importa ventas históricas fila por fila e informa cada fila rechazada (RF-22, TRD 4). */
export const financeImportHandlers = [
  http.post(apiPath('/api/admin/importar/ventas'), async ({ request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const file = (await request.formData()).get('archivo');
    if (!isCsvFile(file)) return errorResponse(422, 'DATOS_INVALIDOS', 'Sube un archivo CSV');
    const [header = { cells: [] }, ...rows] = parseCsv(await file.text());
    const columns = header.cells.map((name) => name.trim().toLowerCase());
    const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));
    if (missing.length) return errorResponse(422, 'DATOS_INVALIDOS', 'Faltan columnas obligatorias', { faltan: missing });
    if (!rows.length) return errorResponse(422, 'DATOS_INVALIDOS', 'El archivo no tiene ventas');
    const failed = [];
    rows.forEach(({ line, cells }) => {
      const record = Object.fromEntries(columns.map((name, position) => [name, (cells[position] ?? '').trim()]));
      const { sale, error } = validateRow(record);
      if (error) failed.push({ fila: line, error });
      else createImportedOrder(sale);
    });
    return HttpResponse.json({ importadas: rows.length - failed.length, fallidas: failed });
  }),
];
