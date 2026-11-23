import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { BusinessDocument } from './businessDocument';
import { Order } from './order';
import { Product } from './product';
import { SiteContent } from './siteContent';

const id = () => new Types.ObjectId();
const product = (fields = {}) =>
  new Product({ sku: 'vtz-0001', slug: 'Solera-FUBU', titulo: 'Solera FUBU', precio: 45, coleccion_id: id(), estilo_id: id(), tipo_id: id(), ...fields });

describe('Product', () => {
  it('acepta talla, medidas, condición y costo vacíos (CAMBIOS_PRD_TRD, cambio 5)', async () => {
    const doc = product();
    await expect(doc.validate()).resolves.toBeUndefined();
    expect(doc).toMatchObject({ sku: 'VTZ-0001', slug: 'solera-fubu', talla_etiqueta: null, costo: null, estado_stock: 'disponible', estado_publicacion: 'borrador' });
  });

  it('rechaza una condición fuera de la escala de 1 a 10 y un estado desconocido', async () => {
    await expect(product({ condicion: 11 }).validate()).rejects.toThrow(/condicion/);
    await expect(product({ estado_stock: 'agotada' }).validate()).rejects.toThrow(/estado_stock/);
  });

  it('no entrega el costo salvo que se pida con select', () => {
    expect(Product.schema.path('costo').options.select).toBe(false);
  });
});

describe('Order', () => {
  it('rechaza un estado de pedido fuera del flujo del PRD', async () => {
    const order = new Order({ codigo_orden: 'ORD-2026-1', total: 0, estado_flujo: 'enviado' });
    await expect(order.validate()).rejects.toThrow(/estado_flujo/);
  });
});

describe('BusinessDocument', () => {
  const document = (fields = {}) =>
    new BusinessDocument({ tipo: 'recibo_compra', cloudinary_public_id: 'docs/recibo-1', nombre_original: 'recibo.pdf', tamano: 1000, fecha_documento: new Date(), subido_por: id(), ...fields });

  it('guarda monto y categoría de un gasto y los deja en null en los demás documentos (cambio 14)', async () => {
    await expect(document({ monto: 180, categoria: 'Inventario' }).validate()).resolves.toBeUndefined();
    expect(document()).toMatchObject({ monto: null, categoria: null });
  });

  it('rechaza un monto de cero o negativo', async () => {
    await expect(document({ monto: 0 }).validate()).rejects.toThrow(/monto/);
    await expect(document({ monto: -5 }).validate()).rejects.toThrow(/monto/);
  });
});

describe('SiteContent', () => {
  it('exige texto alternativo cuando el bloque tiene imagen (RF-26)', async () => {
    await expect(new SiteContent({ bloque: 'portada', cloudinary_public_id: 'site/conjunto-1' }).validate()).rejects.toThrow(/texto_alternativo/);
    await expect(new SiteContent({ bloque: 'nosotros', titulo: '¿Quiénes Somos?' }).validate()).resolves.toBeUndefined();
  });
});
