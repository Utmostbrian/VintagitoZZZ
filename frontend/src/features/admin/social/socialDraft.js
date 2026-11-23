import { adminSocialPosts, adminSocialProfiles } from '@/services/adminService';
import { getProduct } from '@/services/productService';

const profileBody = ({ url, visible }) => ({ url, visible });
const postBody = ({ url, texto, visible, product_ids }) => ({ url, texto, visible, product_ids });

export const COLLECTIONS = {
  perfiles: { service: adminSocialProfiles, toBody: profileBody },
  publicaciones: { service: adminSocialPosts, toBody: postBody },
};

export const newProfile = () => ({ key: crypto.randomUUID(), url: '', visible: true });
export const newPost = () => ({ key: crypto.randomUUID(), url: '', texto: '', visible: true, product_ids: [] });

const withKey = (item) => ({ ...item, key: item._id });

export async function loadSocial() {
  const [perfiles, publicaciones] = await Promise.all([adminSocialProfiles.list(), adminSocialPosts.list()]);
  return { perfiles: perfiles.map(withKey), publicaciones: publicaciones.map(withKey) };
}

/** Títulos de las prendas ya vinculadas; una prenda despublicada queda sin título y se muestra por su id. */
export async function loadProductTitles(posts) {
  const ids = [...new Set(posts.flatMap((post) => post.product_ids))];
  const results = await Promise.allSettled(ids.map(getProduct));
  return Object.fromEntries(results.filter((result) => result.status === 'fulfilled').map(({ value }) => [value._id, value.titulo]));
}

export const moveItem = (items, index, offset) => {
  const moved = [...items];
  const [item] = moved.splice(index, 1);
  moved.splice(index + offset, 0, item);
  return moved;
};

export const replaceItem = (items, index, changes) => items.map((item, position) => (position === index ? { ...item, ...changes } : item));

export const removeItem = (items, index) => items.filter((_, position) => position !== index);

const requestBody = (collection, item, index) => ({ ...COLLECTIONS[collection].toBody(item), orden: index + 1 });

const isUnchanged = (savedItem, body) => Object.entries(body).every(([field, value]) => JSON.stringify(savedItem[field]) === JSON.stringify(value));

export function hasChanges(saved, draft) {
  return Object.keys(COLLECTIONS).some(
    (collection) =>
      saved[collection].length !== draft[collection].length ||
      draft[collection].some((item, index) => item._id !== saved[collection][index]._id || !isUnchanged(saved[collection][index], requestBody(collection, item, index))),
  );
}

/**
 * Lleva una colección del borrador a la API. Va en serie a propósito: si una escritura falla
 * (p. ej. 422 por URL inválida), lo ya creado conserva su _id en el borrador devuelto en
 * `error.draft` y el siguiente «Guardar cambios» no lo duplica.
 */
async function syncCollection(collection, savedItems, draftItems) {
  const { service } = COLLECTIONS[collection];
  const keptIds = new Set(draftItems.map((item) => item._id));
  for (const item of savedItems.filter((savedItem) => !keptIds.has(savedItem._id))) await service.remove(item._id);

  const synced = [...draftItems];
  for (const [index, item] of draftItems.entries()) {
    const body = requestBody(collection, item, index);
    const savedItem = savedItems.find((candidate) => candidate._id === item._id);
    try {
      if (!item._id) synced[index] = { ...item, ...body, _id: (await service.create(body))._id };
      // Un _id que la base no conoce se creó en un guardado cuya recarga falló: se reenvía entero, la actualización es idempotente.
      else if (!savedItem || !isUnchanged(savedItem, body)) {
        await service.update(item._id, body);
        synced[index] = { ...item, ...body };
      }
    } catch (error) {
      error.synced = synced;
      throw error;
    }
  }
  return synced;
}

export async function saveSocial(saved, draft) {
  const next = { ...draft };
  for (const collection of Object.keys(COLLECTIONS)) {
    try {
      next[collection] = await syncCollection(collection, saved[collection], draft[collection]);
    } catch (error) {
      if (error.synced) next[collection] = error.synced;
      error.draft = next;
      throw error;
    }
  }
  return next;
}
