const CONDITION_SCALE_MAX = 10;

/** Condición de la prenda en la escala de 1 a 10 del PRD (RF-04), como en la ficha: «Estado: 10/10». */
export function ConditionMeter({ value }) {
  return <p>{`Estado: ${value}/${CONDITION_SCALE_MAX}`}</p>;
}
