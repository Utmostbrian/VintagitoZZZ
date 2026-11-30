// Sin dependencias: el Core API y el mock del panel comparten estos KPI y el mensaje del 422.
export const DASHBOARD_PERIOD_MESSAGE = 'El período del dashboard no es válido';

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
