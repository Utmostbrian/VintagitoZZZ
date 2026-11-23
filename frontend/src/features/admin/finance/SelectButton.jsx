import { useId } from 'react';
import { Icon } from '@/components/ui/Icon';

/**
 * Selector con la caja de 40 px del wireframe. El select nativo va encima, transparente y de 44 px,
 * para que el área táctil cumpla sin agrandar el dibujo.
 */
export function SelectButton({ label, value, options, onChange, withChevron = false }) {
  const selectId = useId();
  const selected = options.find((option) => String(option.value) === String(value));
  return (
    <div className="relative rounded-[6px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
      <label htmlFor={selectId} className="sr-only">
        {label}
      </label>
      <span
        aria-hidden="true"
        className="flex h-10 items-center gap-1.5 rounded-[6px] border border-field bg-paper px-[13px] text-xs font-medium text-ink"
      >
        {selected?.label}
        {withChevron && <Icon name="chevron-down" className="size-2" />}
      </span>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-x-0 -top-0.5 h-11 w-full cursor-pointer appearance-none opacity-0"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
