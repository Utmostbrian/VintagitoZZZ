import { useEffect, useRef } from 'react';
import { STOCK_LABELS } from '@/components/ui/stockLabels';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { resultsLabel } from './filterLabels';

function OptionGroup({ legend, name, options, selected, onToggle }) {
  if (!options.length) return null;
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-2 font-heading text-xl">{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-lg">
          <input
            type="checkbox"
            name={name}
            checked={selected.includes(option.value)}
            onChange={() => onToggle(name, option.value)}
            className="size-5 accent-ink"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

function PriceInput({ label, name, value, onCommit }) {
  const inputRef = useRef(null);
  const commit = (event) => onCommit(name, event.target.value);

  // Sincroniza sin remontar el input: un remount al confirmar con Enter sacaba el foco del diálogo.
  useEffect(() => {
    inputRef.current.value = value ?? '';
  }, [value]);

  return (
    <label className="flex flex-1 flex-col gap-1 text-base">
      {label}
      <input
        ref={inputRef}
        type="number"
        min="0"
        inputMode="numeric"
        name={name}
        defaultValue={value ?? ''}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit(event)}
        className="min-h-11 w-full rounded-xl border-2 border-ink bg-paper px-3"
      />
    </label>
  );
}

/**
 * Panel de filtros combinables (RF-02): tipo, talla, precio y disponibilidad. En el teléfono
 * sube desde abajo y en escritorio queda como barra lateral (RNF-03); cada cambio se aplica al
 * instante y el botón final solo cierra mostrando cuántas prendas quedan.
 */
export function FilterPanel({ open, onClose, query, types, sizes, total, onToggle, onSetValue }) {
  const typeOptions = types.map((type) => ({ value: type.slug, label: type.nombre }));
  const sizeOptions = sizes.map((size) => ({ value: size, label: size }));
  const stockOptions = Object.entries(STOCK_LABELS).map(([value, label]) => ({ value, label }));

  return (
    <Modal open={open} onClose={onClose} title="Filtros" size="sm" placement="side">
      <div className="flex flex-col gap-8 px-6 pt-4 pb-6 sm:px-10">
        <OptionGroup legend="Tipo" name="tipo" options={typeOptions} selected={query.tipo ?? []} onToggle={onToggle} />
        <OptionGroup legend="Talla" name="talla" options={sizeOptions} selected={query.talla ?? []} onToggle={onToggle} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-heading text-xl">Precio</legend>
          <div className="flex gap-4">
            <PriceInput label="Desde" name="precio_min" value={query.precio_min} onCommit={onSetValue} />
            <PriceInput label="Hasta" name="precio_max" value={query.precio_max} onCommit={onSetValue} />
          </div>
        </fieldset>
        <OptionGroup legend="Disponibilidad" name="estado" options={stockOptions} selected={query.estado ?? []} onToggle={onToggle} />
        <Button onClick={onClose} className="sticky bottom-4">
          {`Ver ${resultsLabel(total)}`}
        </Button>
      </div>
    </Modal>
  );
}
