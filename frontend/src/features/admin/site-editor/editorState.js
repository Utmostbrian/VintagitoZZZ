import { replaceSiteImage, updateSiteContent } from '@/services/adminService';

/** Copia de `items` con el elemento de `from` movido a `to`; si `to` cae fuera, la lista queda igual. */
export function moveItem(items, from, to) {
  if (from === to || to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Copia de `items` con `changes` aplicados al elemento cuya `key` coincide. */
export const updateByKey = (items, key, changes) => items.map((item) => (item.key === key ? { ...item, ...changes } : item));

const toSlug = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const withKey = (item) => ({ key: crypto.randomUUID(), upload: null, ...item });

/** Borrador local de la portada: lo editado no llega al sitio hasta «Guardar cambios». */
export const toDraft = ({ site, featured }) => ({
  brands: site.marcas.map(({ nombre, imagen }) => withKey({ nombre, imagen })),
  featured,
  covers: site.colecciones_portada.map(({ orden: _order, ...card }) => withKey(card)),
});

/** Marca añadida desde «Subir imagen»: el nombre se escribe después, antes de guardar. */
export const newBrand = (file) => withKey({ nombre: '', imagen: null, upload: file });

/** Una marca recién añadida aún sin nombre: el nombre es el texto alternativo de su logo (RNF-04). */
export const missingBrandName = (draft) => draft.brands.some((brand) => !brand.nombre.trim());

/** Dos marcas con el mismo nombre se repetirían en la portada y compartirían el bloque de su logo. */
export function duplicateBrandName(draft) {
  const slugs = draft.brands.map((brand) => toSlug(brand.nombre));
  return new Set(slugs).size < slugs.length;
}

async function resolveUploads(items, { blockOf, altTextOf, imageField }) {
  const resolved = [];
  // En serie a propósito: son pocas imágenes y el reemplazo de cada bloque no debe competir con otro.
  for (const item of items) {
    if (!item.upload) {
      resolved.push(item);
      continue;
    }
    const image = await replaceSiteImage(blockOf(item), { file: item.upload, altText: altTextOf(item) });
    resolved.push({ ...item, [imageField]: image.cloudinary_public_id, upload: null });
  }
  return resolved;
}

/**
 * Sube las imágenes pendientes (PUT /api/admin/sitio/imagenes/:bloque, RF-26) y guarda el orden de
 * marcas, colecciones y destacados (PATCH /api/admin/sitio, RF-06). Devuelve el borrador ya guardado.
 */
export async function saveDraft(draft) {
  const brands = await resolveUploads(draft.brands, {
    blockOf: (brand) => `marca-${toSlug(brand.nombre)}`,
    altTextOf: (brand) => brand.nombre,
    imageField: 'imagen',
  });
  const covers = await resolveUploads(draft.covers, {
    blockOf: (card) => `coleccion-${card.estilo}`,
    altTextOf: (card) => card.texto_alternativo,
    imageField: 'cloudinary_public_id',
  });
  await updateSiteContent({
    marcas: brands.map(({ nombre, imagen }, index) => ({ nombre, imagen, orden: index + 1 })),
    colecciones_portada: covers.map(({ estilo, cloudinary_public_id, visible, texto_alternativo }, index) => ({
      estilo,
      cloudinary_public_id,
      orden: index + 1,
      visible,
      texto_alternativo,
    })),
    destacados: draft.featured.map((product, index) => ({ product_id: product._id, orden: index + 1 })),
  });
  return { ...draft, brands, covers };
}
