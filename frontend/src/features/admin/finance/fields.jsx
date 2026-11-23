const CONTROL = 'min-h-11 w-full rounded-(--radius-panel) border border-receipt bg-paper px-3 py-2 text-sm text-ink';

/** Campo con etiqueta visible para los formularios y filtros de Finanzas. */
export function TextField({ label, className = '', ...inputProps }) {
  return (
    <label className={`flex flex-col gap-1 text-xs text-line ${className}`}>
      {label}
      <input {...inputProps} className={CONTROL} />
    </label>
  );
}

/** Selector con etiqueta visible; `options` es una lista de { value, label }. */
export function SelectField({ label, options, emptyLabel, className = '', ...selectProps }) {
  return (
    <label className={`flex flex-col gap-1 text-xs text-line ${className}`}>
      {label}
      <select {...selectProps} className={CONTROL}>
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
