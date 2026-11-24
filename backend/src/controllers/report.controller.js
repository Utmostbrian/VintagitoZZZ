import { ReporteService } from '../services/ReporteService.js';
import { ValidationError } from '../errors/index.js';

export class ReportController {
  static async obtenerReporte(req, res, next) {
    try {
      const { tipo } = req.params;
      const { formato } = req.query;

      if (formato === 'csv') {
        const csvContent = await ReporteService.exportarCsv(tipo, req.query);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="reporte_${tipo}_${Date.now()}.csv"`);
        return res.status(200).send(csvContent);
      }

      const datos = await ReporteService.generar(tipo, req.query);
      res.status(200).json(datos);
    } catch (error) {
      next(error);
    }
  }

  static async obtenerDashboard(req, res, next) {
    try {
      const periodo = req.query.periodo || '30d';
      const kpis = await ReporteService.resumenKpi(periodo);
      res.status(200).json(kpis);
    } catch (error) {
      next(error);
    }
  }

  static async importarVentas(req, res, next) {
    try {
      if (!req.file) {
        throw new ValidationError('Debe adjuntar un archivo CSV para importar ventas');
      }

      const resultado = await ReporteService.importarVentas(req.file.buffer);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  }
}
