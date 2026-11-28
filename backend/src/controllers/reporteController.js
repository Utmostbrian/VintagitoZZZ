import { ReporteService } from '../services/index.js';

export async function generar(req, res, next) {
  try {
    const { tipo } = req.params;
    const { formato, ...filtros } = req.query;

    if (formato === 'csv') {
      const csv = await ReporteService.exportarCsv(tipo, filtros);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      const filename = (filtros.desde && filtros.hasta)
        ? `${tipo}-${filtros.desde}_${filtros.hasta}.csv`
        : `reporte_${tipo}_${Date.now()}.csv`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(csv);
    }

    const reporte = await ReporteService.generar(tipo, filtros);
    res.status(200).json({ tipo, ...reporte });
  } catch (error) {
    next(error);
  }
}

export async function dashboard(req, res, next) {
  try {
    const kpis = await ReporteService.resumenDashboard(req.query);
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
