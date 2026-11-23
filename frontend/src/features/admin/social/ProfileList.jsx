import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';

const ICON_BUTTON = 'flex size-11 items-center justify-center text-muted hover:text-ink lg:pointer-fine:w-7';

function ProfileRow({ profile, position, locked, onChange, onRemove }) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef(null);
  const inputId = `red-${profile._id}`;

  function startEditing() {
    setEditing(true);
    inputRef.current.focus();
  }

  return (
    <fieldset className="flex items-center gap-1 lg:gap-0">
      <legend className="sr-only">Red {position}</legend>
      <label htmlFor={inputId} className="sr-only">
        URL
      </label>
      <input
        id={inputId}
        ref={inputRef}
        type="url"
        inputMode="url"
        value={profile.url}
        readOnly={!editing || locked}
        onChange={(event) => onChange(event.target.value)}
        className={`h-11 min-w-0 flex-1 rounded-md border border-locked-border px-[21px] text-xs text-strong lg:h-10 ${editing ? 'bg-paper' : 'bg-locked-field hover:underline'}`}
      />
      <div className="flex lg:mr-7 lg:ml-[54px]">
        <button type="button" aria-label="Editar" disabled={locked} onClick={startEditing} className={ICON_BUTTON}>
          <Icon name="edit" className="size-[15px]" />
        </button>
        <button type="button" aria-label="Quitar" disabled={locked} onClick={onRemove} className={ICON_BUTTON}>
          <Icon name="trash" className="size-[15px]" />
        </button>
      </div>
    </fieldset>
  );
}

/** Campos de «Tus redes actuales» (P-13): cada red se edita o se quita; agregar no está en el wireframe. */
export function ProfileList({ profiles, locked, onChange, onRemove }) {
  return (
    <div className="space-y-[21px]">
      {profiles.map((profile, index) => (
        <ProfileRow
          key={profile._id}
          profile={profile}
          position={index + 1}
          locked={locked}
          onChange={(url) => onChange(profile._id, url)}
          onRemove={() => onRemove(profile._id)}
        />
      ))}
    </div>
  );
}
