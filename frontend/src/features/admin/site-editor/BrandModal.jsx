import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ImageUploadField } from './ImageUploadField';

/** Alta o edición de una marca del carrusel: nombre (texto alternativo del logo) e imagen. */
export function BrandModal({ brand, onApply, onRemove, onClose }) {
  const [name, setName] = useState(brand?.nombre ?? '');
  const [upload, setUpload] = useState(brand?.upload ?? null);
  const [error, setError] = useState('');
  const nameId = useId();

  const apply = (event) => {
    event.preventDefault();
    if (!name.trim()) return setError('Escribe el nombre de la marca.');
    if (!upload && !brand?.imagen) return setError('Sube el logo de la marca.');
    onApply({ ...brand, nombre: name.trim(), upload });
  };

  return (
    <Modal open onClose={onClose} title={brand ? 'Editar marca' : 'Añadir marca'} size="sm">
      <form onSubmit={apply} noValidate className="space-y-5 px-6 pt-4 pb-8 sm:px-10">
        <div>
          <label htmlFor={nameId} className="font-semibold">
            Nombre de la marca
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 min-h-11 w-full rounded-(--radius-panel) border border-line px-3"
          />
        </div>
        <ImageUploadField file={upload} source={brand?.imagen} alt={name} onSelect={setUpload} className="h-32" />
        {error && (
          <p role="alert" className="text-sm">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-3">
          {brand && (
            <Button variant="outline" size="sm" onClick={onRemove} className="mr-auto">
              Quitar marca
            </Button>
          )}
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
