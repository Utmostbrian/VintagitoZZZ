import { useRef, useState } from 'react';
import { IconButton, RowControls } from './RowControls';

function ProfileRow({ profile, index, total, onChange, onMove, onRemove }) {
  const [editing, setEditing] = useState(!profile._id);
  const inputRef = useRef(null);
  const inputId = `red-${profile.key}`;

  function startEditing() {
    setEditing(true);
    inputRef.current.focus();
  }

  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 md:flex-nowrap">
      <legend className="sr-only">Red {index + 1}</legend>
      <label htmlFor={inputId} className="sr-only">
        URL
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="url"
        inputMode="url"
        value={profile.url}
        readOnly={!editing}
        onChange={(event) => onChange({ url: event.target.value })}
        placeholder="https://www.instagram.com/tu-cuenta"
        className={`min-h-11 w-full min-w-0 rounded-panel border border-subtle px-4 text-sm md:flex-1 ${editing ? 'bg-paper' : 'bg-field underline'}`}
      />
      <RowControls index={index} total={total} hidden={!profile.visible} onChange={onChange} onMove={onMove} onRemove={onRemove}>
        <IconButton icon="pencil" label="Editar" disabled={editing} onClick={startEditing} />
      </RowControls>
    </fieldset>
  );
}

/** «Tus redes actuales» del wireframe P-13: enlaces de Instagram y TikTok que ve la tienda. */
export function ProfileList({ profiles, onChange, onMove, onRemove, onAdd }) {
  return (
    <section aria-labelledby="redes-actuales">
      <h2 id="redes-actuales" className="font-heading text-lg">
        Tus redes actuales
      </h2>
      <p className="mt-1 text-sm text-muted">Agrega o edita los enlaces de Instagram y TikTok que se mostrarán en tu página.</p>
      {!profiles.length && <p className="mt-6 text-sm text-muted">Todavía no tienes redes. Agrega tu primer enlace.</p>}
      <div className="mt-6 space-y-5">
        {profiles.map((profile, index) => (
          <ProfileRow
            key={profile.key}
            profile={profile}
            index={index}
            total={profiles.length}
            onChange={(changes) => onChange(index, changes)}
            onMove={(offset) => onMove(index, offset)}
            onRemove={() => onRemove(index)}
          />
        ))}
      </div>
      <button type="button" onClick={onAdd} className="mt-5 flex min-h-11 items-center rounded-panel border border-ink px-4 text-sm hover:bg-canvas">
        + Agregar red
      </button>
    </section>
  );
}
