import { authHandlers } from './auth';
import { catalogHandlers } from './catalog';
import { eventHandlers } from './events';
import { orderHandlers } from './orders';
import { siteHandlers } from './site';
import { assistantHandlers } from './admin/assistant';
import { dashboardHandlers } from './admin/dashboard';
import { financeHandlers } from './admin/finance';
import { inventoryHandlers } from './admin/inventory';
import { manualSaleHandlers } from './admin/manualSale';
import { orderAdminHandlers } from './admin/orders';
import { recoveryHandlers } from './admin/recovery';
import { siteEditorHandlers } from './admin/siteEditor';
import { socialHandlers } from './admin/social';

export const handlers = [
  ...catalogHandlers,
  ...siteHandlers,
  ...orderHandlers,
  ...eventHandlers,
  ...authHandlers,
  ...recoveryHandlers,
  ...dashboardHandlers,
  ...inventoryHandlers,
  ...manualSaleHandlers,
  ...orderAdminHandlers,
  ...financeHandlers,
  ...assistantHandlers,
  ...socialHandlers,
  ...siteEditorHandlers,
];
