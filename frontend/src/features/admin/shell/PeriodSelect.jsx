const PERIOD_DAYS = [7, 30, 90];

/** Selector «Últimos N días» de los resúmenes del panel (Inicio y Finanzas). */
export function PeriodSelect({ label, value, onChange }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 appearance-none rounded-badge border border-field bg-paper px-3 text-[0.8rem] text-strong"
      >
        {PERIOD_DAYS.map((days) => (
          <option key={days} value={days}>
            Últimos {days} días
          </option>
        ))}
      </select>
    </label>
  );
}
