import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ImageUploadField } from './ImageUploadField';

const FIELD_CLASS = 'mt-2 min-h-11 w-full rounded-(--radius-panel) border border-line bg-canvas px-3';

function validate({ styleSlug, upload, altText, card }) {
  if (!styleSlug) return 'Elige la colección que muestra la tarjeta.';
  if (!upload && !card?.cloudinary_public_id) return 'Sube la imagen de la tarjeta.';
  if (upload && !altText.trim()) return 'Escribe el texto alternativo de la imagen.';
  return '';
}

/**
 * «Editar presentación de la colección»: imagen de la tarjeta de portada y colección que muestra.
 * Una imagen nueva exige texto alternativo (RNF-04), igual que el endpoint que la recibe.
 */
export function CollectionCardModal({ card, styles, usedSlugs, onApply, onClose }) {
  const [styleSlug, setStyleSlug] = useState(card?.estilo ?? '');
  const [upload, setUpload] = useState(card?.upload ?? null);
  const [altText, setAltText] = useState(card?.texto_alternativo ?? '');
  const [error, setError] = useState('');
  const styleId = useId();
  const altId = useId();

  const apply = (event) => {
    event.preventDefault();
    const problem = validate({ styleSlug, upload, altText, card });
    if (problem) return setError(problem);
    onApply({ ...card, estilo: styleSlug, upload, texto_alternativo: altText.trim() || card?.texto_alternativo });
  };

  return (
    <Modal open onClose={onClose} title="Editar presentación de la colección" size="md">
      <form onSubmit={apply} noValidate className="px-6 pt-1 pb-8 sm:px-10">
        <p>Personaliza la imagen y el nombre de esta colección</p>
        <h3 className="mt-8 text-xl font-semibold">Imagen de tarjeta (página principal)</h3>
        <div className="mt-4 grid gap-6 sm:grid-cols-2 sm:gap-8">
          <ImageUploadField file={upload} source={card?.cloudinary_public_id} alt={altText} onSelect={setUpload} className="h-40" />
          <div className="space-y-5">
            <div>
              <label htmlFor={styleId} className="text-lg font-semibold">
                Nombre de visualización
              </label>
              <select id={styleId} value={styleSlug} onChange={(event) => setStyleSlug(event.target.value)} className={FIELD_CLASS}>
                <option value="" disabled>
                  Elige una colección
                </option>
                {styles.map((style) => (
                  <option key={style.slug} value={style.slug} disabled={style.slug !== card?.estilo && usedSlugs.includes(style.slug)}>
                    {style.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={altId} className="text-lg font-semibold">
                Texto alternativo
              </label>
              <input id={altId} value={altText} onChange={(event) => setAltText(event.target.value)} className={FIELD_CLASS} />
            </div>
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-4">
          <Button type="submit" size="sm">
            Guardar
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
