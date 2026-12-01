import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { NoIndex } from '@/components/seo/SeoHead';
import { ROLES } from '@/context/AuthContext';
import { AdminLayout } from './shell/AdminLayout';
import { RequireRole } from './shell/RequireRole';

const LoginPage = lazy(() => import('./auth/LoginPage'));
const ForgotPasswordPage = lazy(() => import('./auth/ForgotPasswordPage'));
const VerifyCodePage = lazy(() => import('./auth/VerifyCodePage'));
const ChangePasswordPage = lazy(() => import('./auth/ChangePasswordPage'));
const Dashboard = lazy(() => import('./dashboard/Dashboard'));
const SiteEditor = lazy(() => import('./site-editor/SiteEditor'));
const AssistantChat = lazy(() => import('./assistant/AssistantChat'));
const Inventory = lazy(() => import('./inventory/Inventory'));
const Finance = lazy(() => import('./finance/Finance'));
const SocialEditor = lazy(() => import('./social/SocialEditor'));
const Documents = lazy(() => import('./documents/Documents'));
const Forecast = lazy(() => import('./forecast/Forecast'));
const Orders = lazy(() => import('./orders/Orders'));
const Customers = lazy(() => import('./customers/Customers'));

const adminOnly = (element) => <RequireRole roles={[ROLES.admin]}>{element}</RequireRole>;

/** Rutas del panel, fuera de los buscadores; los permisos por sección salen de shell/sections.js y los repite el servidor. */
export default function AdminRoutes() {
  return (
    <Suspense fallback={<p role="status" className="p-8">Cargando…</p>}>
      <NoIndex />
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="recuperar" element={<ForgotPasswordPage />} />
        <Route path="recuperar/codigo" element={<VerifyCodePage />} />
        <Route path="recuperar/nueva-clave" element={<ChangePasswordPage />} />
        <Route
          element={
            <RequireRole>
              <AdminLayout />
            </RequireRole>
          }
        >
          <Route index element={adminOnly(<Dashboard />)} />
          <Route path="mi-pagina" element={adminOnly(<SiteEditor />)} />
          <Route path="chat-ia" element={adminOnly(<AssistantChat />)} />
          <Route path="inventario" element={<RequireRole roles={[ROLES.admin, ROLES.curator]}><Inventory /></RequireRole>} />
          <Route path="finanzas" element={adminOnly(<Finance />)} />
          <Route path="pedidos" element={adminOnly(<Orders />)} />
          <Route path="clientes" element={adminOnly(<Customers />)} />
          <Route path="redes-sociales" element={adminOnly(<SocialEditor />)} />
          <Route path="documentos" element={adminOnly(<Documents />)} />
          <Route path="prediccion" element={adminOnly(<Forecast />)} />
        </Route>
      </Routes>
    </Suspense>
  );
}
