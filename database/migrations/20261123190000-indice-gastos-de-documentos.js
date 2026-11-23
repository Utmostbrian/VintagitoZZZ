// Gastos del reporte de Finanzas: documentos con monto en un rango de fechas (CAMBIOS_PRD_TRD, cambio 14).
// Parcial con $gt y no $exists, porque el modelo guarda monto: null en los documentos que no son gasto.
export const EXPENSES_INDEX = {
  name: 'expenses_by_date',
  key: { fecha_documento: 1 },
  partialFilterExpression: { monto: { $gt: 0 } },
};

export async function up(db) {
  await db.collection('documents').createIndexes([EXPENSES_INDEX]);
}

export async function down(db) {
  await db.collection('documents').dropIndex(EXPENSES_INDEX.name).catch(() => {});
}
