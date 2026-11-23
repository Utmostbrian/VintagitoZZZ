import { useState } from 'react';
import { CollectionCardModal } from './CollectionCardModal';
import { EditorSection, TextAction } from './EditorSection';
import { newCover } from './editorState';
import { PresentationCard } from './PresentationCard';

/** Colecciones de la portada (RF-26): hasta `limit` tarjetas; «Quitar» las oculta sin borrar su imagen. */
export function CoverCollectionsSection({ covers, styles, limit, onChange }) {
  const [editing, setEditing] = useState(null);
  const styleNames = new Map(styles.map((style) => [style.slug, style.nombre]));

  const update = (key, changes) => onChange(covers.map((card) => (card.key === key ? { ...card, ...changes } : card)));

  const apply = (card) => {
    if (card.key) update(card.key, card);
    else onChange([...covers, newCover(card)]);
    setEditing(null);
  };

  return (
    <EditorSection
      title="Colecciones"
      description={`Edita hasta ${limit} colecciones para la portada.`}
      action={covers.length < limit && <TextAction onClick={() => setEditing({ card: null })}>+ Añadir colección</TextAction>}
    >
      <ul aria-label="Colecciones de portada" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {covers.map((card) => {
          const title = styleNames.get(card.estilo) ?? card.estilo;
          return (
            <PresentationCard
              key={card.key}
              title={title}
              source={card.cloudinary_public_id}
              file={card.upload}
              alt={card.texto_alternativo ?? title}
              dimmed={!card.visible}
            >
              <TextAction onClick={() => setEditing({ card })}>Editar</TextAction>
              <span aria-hidden="true">·</span>
              <TextAction onClick={() => update(card.key, { visible: !card.visible })}>{card.visible ? 'Quitar' : 'Mostrar'}</TextAction>
            </PresentationCard>
          );
        })}
      </ul>
      {editing && (
        <CollectionCardModal
          card={editing.card}
          styles={styles}
          usedSlugs={covers.map((card) => card.estilo)}
          onApply={apply}
          onClose={() => setEditing(null)}
        />
      )}
    </EditorSection>
  );
}
