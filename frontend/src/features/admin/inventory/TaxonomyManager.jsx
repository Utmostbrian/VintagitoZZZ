import { useCallback, useId, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { adminCollections, adminGarmentTypes, adminStyles } from '@/services/adminService';
import { CollectionModal } from './CollectionModal';

const ICON_BUTTON = 'flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-canvas';
const FIELD_CLASS = 'min-h-11 min-w-0 flex-1 rounded-(--radius-badge) border border-line/40 bg-paper px-3 text-sm';

/** Renombra en el sitio: el nombre pasa a ser un campo hasta guardar o cancelar. */
function RenameForm({ item, onRename, onCancel }) {
  return (
    <form
      className="flex flex-1 gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onRename(item, new FormData(event.currentTarget).get('nombre').trim());
      }}
    >
      <input name="nombre" defaultValue={item.nombre} aria-label={`Nuevo nombre de ${item.nombre}`} className={FIELD_CLASS} />
      <button type="submit" aria-label="Guardar nombre" className={ICON_BUTTON}>
        <Icon name="check" className="size-5" />
      </button>
      <button type="button" onClick={onCancel} aria-label="Cancelar" className={ICON_BUTTON}>
        <Icon name="x" className="size-5" />
      </button>
    </form>
  );
}

/** Ejecuta un cambio y avisa con el resultado o con el mensaje del API (p. ej. el 409 si está en uso). */
function useTaxonomyAction(onChanged) {
  const { notify } = useToast();
  return async (action, message) => {
    try {
      await action();
      notify(message);
      onChanged();
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };
}

/** Lista de estilos o tipos: alta, renombrado y borrado (el API responde 409 si están en uso). */
function TaxonomyList({ title, singular, items, service, onChanged }) {
  const run = useTaxonomyAction(onChanged);
  const [editingId, setEditingId] = useState(null);
  const newItemId = useId();

  async function handleAdd(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const nombre = new FormData(form).get('nombre').trim();
    if (await run(() => service.create({ nombre }), `${nombre} añadido.`)) form.reset();
  }

  async function handleRename(item, nombre) {
    if (await run(() => service.update(item._id, { nombre }), `${nombre} guardado.`)) setEditingId(null);
  }

  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 divide-y divide-line/30">
        {items.map((item) => (
          <li key={item._id} className="flex min-h-11 items-center gap-1">
            {editingId === item._id ? (
              <RenameForm item={item} onRename={handleRename} onCancel={() => setEditingId(null)} />
            ) : (
              <>
                <span className="flex-1">{item.nombre}</span>
                <button type="button" onClick={() => setEditingId(item._id)} aria-label={`Renombrar ${item.nombre}`} className={ICON_BUTTON}>
                  <Icon name="pencil" className="size-5" />
                </button>
              </>
            )}
            <button type="button" onClick={() => run(() => service.remove(item._id), `${item.nombre} eliminado.`)} aria-label={`Eliminar ${item.nombre}`} className={ICON_BUTTON}>
              <Icon name="trash" className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={handleAdd} className="mt-3">
        <label htmlFor={newItemId} className="text-sm text-strong">
          Nuevo {singular}
        </label>
        <div className="mt-1 flex gap-2">
          <input id={newItemId} name="nombre" required className={FIELD_CLASS} />
          <button type="submit" aria-label={`Añadir ${singular}`} className={ICON_BUTTON}>
            <Icon name="plus" className="size-5" />
          </button>
        </div>
      </form>
    </div>
  );
}

/** Colecciones: la portada y el estilo se editan en el modal «Editar presentación de la colección». */
function CollectionList({ collections, styles, onChanged }) {
  const { notify } = useToast();
  const run = useTaxonomyAction(onChanged);
  const [editing, setEditing] = useState(null);
  const closeModal = useCallback(() => setEditing(null), []);

  return (
    <div>
      <h3 className="font-semibold">Colecciones</h3>
      <ul className="mt-2 divide-y divide-line/30">
        {collections.map((collection) => (
          <li key={collection._id} className="flex min-h-11 items-center gap-1">
            <span className="flex-1">{collection.nombre}</span>
            <button type="button" onClick={() => setEditing({ collection })} aria-label={`Editar ${collection.nombre}`} className={ICON_BUTTON}>
              <Icon name="pencil" className="size-5" />
            </button>
            <button type="button" onClick={() => run(() => adminCollections.remove(collection._id), `${collection.nombre} eliminada.`)} aria-label={`Eliminar ${collection.nombre}`} className={ICON_BUTTON}>
              <Icon name="trash" className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setEditing({ collection: null })} className="mt-3 min-h-11 underline">
        Nueva colección
      </button>
      {editing && (
        <CollectionModal
          collection={editing.collection}
          styles={styles}
          onClose={closeModal}
          onSaved={(saved) => {
            notify(`${saved.nombre} guardada.`);
            closeModal();
            onChanged();
          }}
        />
      )}
    </div>
  );
}

/** Estilos, colecciones y tipos de prenda que clasifican el inventario (RF-16). */
export function TaxonomyManager({ taxonomies, onChanged }) {
  return (
    <section aria-labelledby="taxonomias-titulo" className="rounded-(--radius-panel) bg-paper px-5 py-6">
      <h2 id="taxonomias-titulo" className="text-lg font-semibold text-ink">
        Estilos, colecciones y tipos
      </h2>
      <div className="mt-4 grid gap-8 md:grid-cols-3">
        <TaxonomyList title="Estilos" singular="estilo" items={taxonomies.styles} service={adminStyles} onChanged={onChanged} />
        <CollectionList collections={taxonomies.collections} styles={taxonomies.styles} onChanged={onChanged} />
        <TaxonomyList title="Tipos de prenda" singular="tipo de prenda" items={taxonomies.types} service={adminGarmentTypes} onChanged={onChanged} />
      </div>
    </section>
  );
}
