import { financeDocumentHandlers } from './financeDocuments';
import { financeImportHandlers } from './financeImport';
import { financeOrderHandlers } from './financeOrders';
import { financeReportHandlers } from './financeReports';

/** Handlers del mock para Finanzas (RF-18 a RF-22): pedidos, clientes, documentos, reportes e importación. */
export const financeHandlers = [...financeOrderHandlers, ...financeDocumentHandlers, ...financeReportHandlers, ...financeImportHandlers];
