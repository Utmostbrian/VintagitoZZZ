import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { PRESENCE_FADE_CLASS, usePresence } from '@/hooks/usePresence';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { ImageUploadField } from './ImageUploadField';

const FIELD_CLASS = 'h-11 w-full rounded-[9.5px] border border-field-border bg-receipt px-4 lg:pointer-fine:h-10';
const ACTION_CLASS = 'w-34.5 rounded-[13px]! font-sans text-2xl! font-semibold lg:pointer-fine:min-h-10.5';

function validate({ upload, altText, card }) {
  if (!upload && !card.cloudinary_public_id) return 'Sube la imagen de la tarjeta.';
  if (upload && !altText.trim()) return 'Escribe el texto alternativo de la imagen.';
  return '';
}

/**
 * Lista desplegable del wireframe «Elegir colección»: cuadros que se rellenan en la elegida. Las
 * colecciones ya usadas por otra tarjeta quedan deshabilitadas porque la portada no admite repetidas.
 */
function CollectionPicker({ styles, value, usedSlugs, onChange }) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const valueId = useId();
  const current = styles.find((style) => style.slug === value);
  const { mounted, presenceProps } = usePresence(open);

  const choose = (slug) => {
    onChange(slug);
    setOpen(false);
  };

  // Escape cierra solo la lista; sin detenerlo, el diálogo entero también se cerraría.
  const closeList = (event) => {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
  };

  return (
    <div className="relative">
      <p id={labelId} className="text-xl font-semibold sm:pl-1 sm:text-[22.5px]/[32.2px]">
        Nombre de visualización
      </p>
      <button
        type="button"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => setOpen(!open)}
        onKeyDown={closeList}
        className={`group relative z-20 mt-1.5 flex items-center justify-between ${FIELD_CLASS}`}
      >
        <span id={valueId} className="text-2xl font-semibold">
          {current?.nombre}
        </span>
        <Icon name="chevron-down" className="-mr-2 mt-1 size-3 text-strong transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 group-focus-visible:opacity-100" />
      </button>
      {mounted && (
        // Como en el wireframe, la lista arranca 8 px por encima del borde inferior del selector, que la tapa.
        <div
          role="group"
          aria-label="Colecciones"
          {...presenceProps}
          className={`absolute inset-x-0 top-full z-10 -mt-2 border border-field-border bg-receipt pt-2.75 pb-4 ${PRESENCE_FADE_CLASS}`}
        >
          {styles.map((style) => (
            <button
              key={style.slug}
              type="button"
              aria-pressed={style.slug === value}
              disabled={usedSlugs.includes(style.slug)}
              onClick={() => choose(style.slug)}
              onKeyDown={closeList}
              className="flex min-h-11 w-full items-center gap-2.5 px-3.75 text-left text-2xl font-semibold disabled:text-line lg:pointer-fine:min-h-8.5"
            >
              <span aria-hidden="true" className={`mt-0.5 size-3.5 border border-ink ${style.slug === value ? 'bg-ink' : ''}`} />
              {style.nombre}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * «Editar presentación de la colección»: imagen de la tarjeta de portada y colección que muestra.
 * Una imagen nueva exige texto alternativo (RNF-04), igual que el endpoint que la recibe; el campo
 * aparece al elegirla porque el wireframe no lo dibuja.
 */
export function CollectionCardModal({ card, styles, usedSlugs, onApply, onClose }) {
  const [styleSlug, setStyleSlug] = useState(card.estilo);
  const [upload, setUpload] = useState(card.upload ?? null);
  const [altText, setAltText] = useState(card.texto_alternativo ?? '');
  const [error, setError] = useState('');
  const altId = useId();

  const apply = (event) => {
    event.preventDefault();
    const problem = validate({ upload, altText, card });
    if (problem) return setError(problem);
    onApply({ ...card, estilo: styleSlug, upload, texto_alternativo: altText.trim() || card.texto_alternativo });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Editar presentación de la colección"
      hideClose
      classNames={{
        frame: `max-w-[923px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:367px] lg:[--dialog-right:150px] lg:[--dialog-top:335px] lg:[--dialog-height:406px]`,
        box: 'sm:rounded-[28.5px]',
        title: 'px-6 pt-6 sm:pt-6.5 text-3xl leading-none font-bold sm:pl-7.5 sm:text-[31px]',
      }}
    >
      <form onSubmit={apply} noValidate className="px-6 pb-13.5 sm:pr-9 sm:pl-7.5">
        <p className="mt-2 text-lg sm:mt-1">Personaliza la imagen y el nombre de esta colección</p>
        <h3 className="mt-6 text-xl font-semibold sm:mt-5.5 sm:text-[22px]/9 sm:font-bold sm:[font-variation-settings:'opsz'_14]">Imagen de tarjeta (página principal)</h3>
        <div className="mt-6 grid gap-6 sm:mt-5.75 sm:grid-cols-[420fr_402fr] sm:gap-7.25">
          <ImageUploadField file={upload} source={card.cloudinary_public_id} alt={altText} onSelect={setUpload} className="h-38.75 rounded-[15.4px]" />
          <div className="sm:-mt-2">
            <CollectionPicker styles={styles} value={styleSlug} usedSlugs={usedSlugs} onChange={setStyleSlug} />
            {upload && (
              <div className="mt-4">
                <label htmlFor={altId} className="text-xl font-semibold">
                  Texto alternativo
                </label>
                <input id={altId} value={altText} onChange={(event) => setAltText(event.target.value)} className={`mt-1 text-xl ${FIELD_CLASS}`} />
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm">
                {error}
              </p>
            )}
            <div className="mt-16 flex flex-wrap justify-end gap-5.5">
              <Button type="submit" size="sm" className={ACTION_CLASS}>
                Guardar
              </Button>
              <Button variant="outline" size="sm" onClick={onClose} className={ACTION_CLASS}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
