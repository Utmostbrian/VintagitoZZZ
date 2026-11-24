import { ReporteService } from '../services/index.js';

export async function generar(req, res, next) {
  try {
    const { tipo } = req.params;
    const { formato, ...filtros } = req.query;

    if (formato === 'csv') {
      const csv = await ReporteService.exportarCsv(tipo, filtros);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="reporte_${tipo}_${Date.now()}.csv"`);
      return res.status(200).send(csv);
    }

    const reporte = await ReporteService.generar(tipo, filtros);
    res.status(200).json(reporte);
  } catch (error) {
    next(error);
  }
}

export async function dashboard(req, res, next) {
  try {
    const kpis = await ReporteService.resumenKpi(req.query.periodo);
    res.status(200).json(kpis);
  } catch (error) {
    next(error);
  }
}

export async function importarVentas(req, res, next) {
  try {
    const csvData = req.file ? req.file.buffer.toString('utf-8') : req.body.csv;
    const resultado = await ReporteService.importarVentas(csvData);
    res.status(200).json(resultado);
  } catch (error) {
    next(error);
  }
}
