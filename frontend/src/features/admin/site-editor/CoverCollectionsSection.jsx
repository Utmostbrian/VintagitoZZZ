import { useId, useState } from 'react';
import { Presence } from '@/components/ui/Presence';
import { CollectionCardModal } from './CollectionCardModal';
import { EditorSection, TextAction } from './EditorSection';
import { updateByKey } from './editorState';
import { PresentationCard } from './PresentationCard';
import { useReorder } from './useReorder';

/**
 * Colecciones de la portada (RF-26): «Quitar» oculta la tarjeta sin borrar su imagen y «Mostrar» la vuelve a publicar.
 * El orden es el de «Nuestras Colecciones» y del menú «Colecciones»: se cambia arrastrando o con ← → sobre «Editar».
 */
export function CoverCollectionsSection({ covers, styles, limit, onChange }) {
  const [editing, setEditing] = useState(null);
  const styleNames = new Map(styles.map((style) => [style.slug, style.nombre]));
  const titleOf = (card) => styleNames.get(card.estilo) ?? card.estilo;
  const { announcement, itemProps, controlProps } = useReorder(covers, onChange, titleOf);
  const hintId = useId();

  const update = (key, changes) => onChange(updateByKey(covers, key, changes));

  const apply = (card) => {
    update(card.key, card);
    setEditing(null);
  };

  return (
    <EditorSection title="Colecciones" description={`Edita hasta ${limit} colecciones para la portada.`}>
      <ul aria-label="Colecciones de portada" className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-6 lg:gap-6.5">
        {covers.map((card, index) => {
          const title = titleOf(card);
          return (
            <PresentationCard
              key={card.key}
              title={title}
              source={card.cloudinary_public_id}
              file={card.upload}
              alt={card.texto_alternativo ?? title}
              {...itemProps(card, index)}
            >
              <TextAction {...controlProps(card, index)} aria-describedby={`${hintId}-${index}`} onClick={() => setEditing(card)}>
                Editar
              </TextAction>
              <span id={`${hintId}-${index}`} className="sr-only">
                Posición {index + 1} de {covers.length}. Usa las flechas para moverla.
              </span>
              <span aria-hidden="true">·</span>
              <TextAction onClick={() => update(card.key, { visible: !card.visible })}>{card.visible ? 'Quitar' : 'Mostrar'}</TextAction>
            </PresentationCard>
          );
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <Presence when={editing}>
        {(editedCard) => (
          <CollectionCardModal
            card={editedCard}
            styles={styles}
            usedSlugs={covers.filter((card) => card.key !== editedCard.key).map((card) => card.estilo)}
            onApply={apply}
            onClose={() => setEditing(null)}
          />
        )}
      </Presence>
    </EditorSection>
  );
}
