import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getReport } from '@/services/adminService';
import { listGarmentTypes, listStyles } from '@/services/productService';
import { SelectField, TextField } from './fields';
import { toOptions } from './labels';
import { downloadReportCsv } from './fileExport';
import { lastDaysRange } from './financePeriods';
import { ErrorNotice, Panel } from './Panel';
import { ReportSummary, ReportTable } from './ReportTable';

/** Reportes de RF-21 que expone GET /api/admin/reportes/:tipo. */
const REPORT_LABELS = {
  ventas: 'Ventas',
  ganancia: 'Ganancia',
  inventario: 'Inventario',
  sell_through: 'Sell-through',
  dias_hasta_venta: 'Días hasta la venta',
  antiguedad: 'Antigüedad del inventario',
  segmentos: 'Segmentos de clientes',
};
const GROUPING_LABELS = { dia: 'Día', semana: 'Semana', mes: 'Mes' };
const DEFAULT_DAYS = 30;
const DEFAULT_GROUPING = 'semana';

const toCatalogOptions = (items = []) => items.map((item) => ({ value: item.slug, label: item.nombre }));

function CatalogFilters({ catalog, query, onChange }) {
  const [styles, types] = catalog.data ?? [];
  const selectedStyle = styles?.find((style) => style.slug === query.estilo);
  const collections = selectedStyle ? selectedStyle.colecciones : styles?.flatMap((style) => style.colecciones);
  return (
    <>
      <SelectField label="Estilo" value={query.estilo} onChange={onChange('estilo')} emptyLabel="Todos" options={toCatalogOptions(styles)} />
      <SelectField label="Colección" value={query.coleccion} onChange={onChange('coleccion')} emptyLabel="Todas" options={toCatalogOptions(collections)} />
      <SelectField label="Tipo de prenda" value={query.tipo} onChange={onChange('tipo')} emptyLabel="Todos" options={toCatalogOptions(types)} />
    </>
  );
}

/** Explorador de reportes (RF-21) con filtros de catálogo y fechas, exportable a CSV. */
export function ReportsExplorer() {
  const { notify } = useToast();
  const [type, setType] = useState('ventas');
  const [query, setQuery] = useState(() => ({ ...lastDaysRange(DEFAULT_DAYS), estilo: '', coleccion: '', tipo: '', agrupar: DEFAULT_GROUPING }));
  const catalog = useAsync(() => Promise.all([listStyles(), listGarmentTypes()]), []);
  const report = useAsync(() => getReport(type, query), [type, query]);
  const setFilter = (key) => (event) =>
    setQuery((current) => ({ ...current, [key]: event.target.value, ...(key === 'estilo' ? { coleccion: '' } : {}) }));

  const exportCsv = () => downloadReportCsv(type, query).catch((error) => notify(error.message));

  return (
    <Panel
      title="Reportes"
      description="Ventas, ganancia, inventario y clientes con los filtros que necesites."
      actions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={report.status !== 'success'}>
          Exportar CSV
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField label="Reporte" value={type} onChange={(event) => setType(event.target.value)} options={toOptions(REPORT_LABELS)} />
        <TextField label="Desde" type="date" value={query.desde} onChange={setFilter('desde')} />
        <TextField label="Hasta" type="date" value={query.hasta} onChange={setFilter('hasta')} />
        {type === 'ventas' && <SelectField label="Agrupar por" value={query.agrupar} onChange={setFilter('agrupar')} options={toOptions(GROUPING_LABELS)} />}
        <CatalogFilters catalog={catalog} query={query} onChange={setFilter} />
      </div>
      <div className="mt-6 space-y-6" aria-busy={report.status === 'loading'}>
        {report.status === 'error' && <ErrorNotice error={report.error} onRetry={report.reload} />}
        {!report.data && report.status === 'loading' && <Skeleton className="h-48 rounded-(--radius-panel)" />}
        {report.data && (
          <>
            <ReportSummary items={report.data.resumen} />
            <ReportTable caption={report.data.titulo} columns={report.data.columnas} rows={report.data.filas} />
          </>
        )}
      </div>
    </Panel>
  );
}
