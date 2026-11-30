import { Types } from 'mongoose';
import { describe, expect, it } from 'vitest';
import { BusinessDocument } from './businessDocument';
import { Order } from './order';
import { Product } from './product';
import { SiteContent } from './siteContent';
import { SocialLink } from './social';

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

describe('SocialLink', () => {
  const profile = (fields = {}) => new SocialLink({ plataforma: 'instagram', usuario: 'vintagito07', url: 'https://www.instagram.com/vintagito07', ...fields });

  it('guarda la captura del perfil como public_id relativo con su texto alternativo, y sin captura queda en null', async () => {
    expect(profile().captura).toBeNull();
    const withCapture = profile({ captura: { cloudinary_public_id: 'site/social-instagram-profile', texto_alternativo: 'Perfil de Instagram' } });
    await expect(withCapture.validate()).resolves.toBeUndefined();
    expect(withCapture.toObject().captura).toEqual({ cloudinary_public_id: 'site/social-instagram-profile', texto_alternativo: 'Perfil de Instagram' });
  });

  it('exige el public_id y el texto alternativo de la captura (RF-26)', async () => {
    await expect(profile({ captura: { cloudinary_public_id: 'site/social-instagram-profile' } }).validate()).rejects.toThrow(/texto_alternativo/);
    await expect(profile({ captura: { texto_alternativo: 'Perfil de Instagram' } }).validate()).rejects.toThrow(/cloudinary_public_id/);
  });
});

describe('SiteContent: políticas comerciales', () => {
  const shipping = { pais: 'BO', costo: 15, dias_preparacion: { min: 0, max: 1 }, dias_transito: { min: 1, max: 3 } };
  const policies = (fields) => new SiteContent({ bloque: 'politicas_comerciales', ...fields });

  it('acepta envío y devoluciones completos, o ninguno', async () => {
    const returns = { pais: 'BO', categoria: 'plazo_limitado', dias: 7, metodo: 'tienda', cargo: 'cliente' };
    await expect(policies({ envio: shipping, devoluciones: returns }).validate()).resolves.toBeUndefined();
    await expect(policies({}).validate()).resolves.toBeUndefined();
  });

  it('exige los días cuando el plazo de devolución es limitado y rechaza categorías y costos inválidos', async () => {
    await expect(policies({ devoluciones: { pais: 'BO', categoria: 'plazo_limitado' } }).validate()).rejects.toThrow(/dias/);
    await expect(policies({ devoluciones: { pais: 'BO', categoria: 'canje' } }).validate()).rejects.toThrow(/categoria/);
    await expect(policies({ envio: { ...shipping, costo: -1 } }).validate()).rejects.toThrow(/costo/);
    await expect(policies({ envio: { ...shipping, pais: 'Bolivia' } }).validate()).rejects.toThrow(/pais/);
  });
});
