import { IconButton, RowControls } from './RowControls';
import { ProductPicker } from './ProductPicker';

const FIELD = 'min-h-11 w-full rounded-panel border border-line bg-paper px-4 text-sm';

function LinkedProducts({ ids, titles, onUnlink }) {
  if (!ids.length) return <p className="text-sm text-strong">Sin prendas vinculadas.</p>;
  return (
    <ul aria-label="Prendas vinculadas" className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const title = titles[id] ?? `Prenda ${id}`;
        return (
          <li key={id} className="flex items-center rounded-panel bg-canvas pl-3 text-sm">
            <span>{title}</span>
            <IconButton icon="x" label={`Desvincular ${title}`} onClick={() => onUnlink(id)} />
          </li>
        );
      })}
    </ul>
  );
}

function PostRow({ post, index, total, titles, onChange, onMove, onRemove, onProductPicked }) {
  const prefix = `publicacion-${post.key}`;

  function link(product) {
    onProductPicked(product);
    onChange({ product_ids: [...post.product_ids, product._id] });
  }

  return (
    <fieldset className="rounded-panel border border-field p-4 md:p-5">
      <legend className="px-1 font-heading text-base">Publicación {index + 1}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor={`${prefix}-url`} className="text-xs font-semibold text-strong uppercase">
            URL
          </label>
          <input
            id={`${prefix}-url`}
            type="url"
            inputMode="url"
            value={post.url}
            onChange={(event) => onChange({ url: event.target.value })}
            placeholder="https://www.instagram.com/p/…"
            className={`mt-1 ${FIELD}`}
          />
        </div>
        <div>
          <label htmlFor={`${prefix}-texto`} className="text-xs font-semibold text-strong uppercase">
            Texto
          </label>
          <input
            id={`${prefix}-texto`}
            value={post.texto}
            onChange={(event) => onChange({ texto: event.target.value })}
            className={`mt-1 ${FIELD}`}
          />
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <LinkedProducts ids={post.product_ids} titles={titles} onUnlink={(id) => onChange({ product_ids: post.product_ids.filter((linkedId) => linkedId !== id) })} />
        <ProductPicker linkedIds={post.product_ids} onPick={link} />
      </div>
      <div className="mt-3 flex justify-end">
        <RowControls index={index} total={total} hidden={!post.visible} onChange={onChange} onMove={onMove} onRemove={onRemove} />
      </div>
    </fieldset>
  );
}

/** Publicaciones de la sección de redes (social_posts): orden, visibilidad y prendas vinculadas (RF-28). */
export function PostList({ posts, titles, onChange, onMove, onRemove, onAdd, onProductPicked }) {
  return (
    <section aria-labelledby="publicaciones-redes">
      <h2 id="publicaciones-redes" className="font-heading text-lg">
        Publicaciones
      </h2>
      <p className="mt-1 text-sm text-strong">Elige qué publicaciones se ven en tu página, en qué orden y con qué prendas.</p>
      {!posts.length && <p className="mt-6 text-sm text-strong">Todavía no hay publicaciones. Agrega la primera.</p>}
      <div className="mt-6 space-y-5">
        {posts.map((post, index) => (
          <PostRow
            key={post.key}
            post={post}
            index={index}
            total={posts.length}
            titles={titles}
            onChange={(changes) => onChange(index, changes)}
            onMove={(offset) => onMove(index, offset)}
            onRemove={() => onRemove(index)}
            onProductPicked={onProductPicked}
          />
        ))}
      </div>
      <button type="button" onClick={onAdd} className="mt-5 flex min-h-11 items-center rounded-panel border border-ink px-4 text-sm hover:bg-canvas">
        + Agregar publicación
      </button>
    </section>
  );
}
