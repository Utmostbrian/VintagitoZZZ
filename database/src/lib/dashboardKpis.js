// Sin dependencias: el Core API y el mock del panel calculan los KPI del dashboard con esta función.
/** Los tres KPI del wireframe «Inicio» a partir de las ventas semanales del periodo (RF-27). */
export function salesKpis(weeks) {
  const ventasTotales = weeks.reduce((total, week) => total + week.monto, 0);
  const mejorPeriodo = weeks.reduce((best, week) => (week.monto > best.monto ? week : best));
  return {
    ventas_totales: { valor: ventasTotales },
    promedio_periodo: { valor: ventasTotales / weeks.length, cantidad: weeks.length },
    mejor_periodo: {
      valor: mejorPeriodo.monto,
      desde: mejorPeriodo.desde,
      hasta: mejorPeriodo.hasta,
      porcentaje: ventasTotales ? Math.round((mejorPeriodo.monto / ventasTotales) * 1000) / 10 : 0,
    },
  };
}
