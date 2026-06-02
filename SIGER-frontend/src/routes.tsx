import { createBrowserRouter } from 'react-router';
import { lazy } from 'react';
import { Navigate } from 'react-router';
import Layout from './layout';
import AuthPage from './auth/auth-page';
import ProcessMapPage from './pages/process-map/process-map-page';
import { RequireAuth, RequireRole } from './components/require-role';

export const router = createBrowserRouter([
  {
    path: '/',
    children: [
      {
        path: 'auth',
        Component: AuthPage,
      },
      {
        path: '',
        element: (
          <RequireAuth roles={['VISITANTE', 'EDITOR', 'ADMIN']}>
            <Layout />
          </RequireAuth>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="/pages/process-map" replace />,
          },
          {
            path: 'historical',
            Component: lazy(() => import('./documents/documents-page')),
          },

          {
            path: 'pages',
            children: [
              {
                path: '',
                element: <Navigate to="process-map" replace />,
              },
              {
                path: 'process-map',
                Component: ProcessMapPage,
              },
              // Redirects from old routes to process slugs
              {
                path: 'management',
                element: <Navigate to="/processes/gestion-integral" replace />,
              },
              {
                path: 'goals',
                element: <Navigate to="/processes/objetivos-del-sig" replace />,
              },
              {
                path: 'policies',
                element: <Navigate to="/processes/politicas-del-sig" replace />,
              },
            ],
          },
          {
            path: 'processes/:slug',
            Component: lazy(() => import('./processes/slug')),
          },
        ],
      },
      {
        path: 'admin',
        Component: lazy(() =>
          import('./admin/admin-layout').then((mod) => ({
            default: () => (
              <RequireAuth roles={['ADMIN', 'EDITOR']}>
                <mod.default />
              </RequireAuth>
            ),
          })),
        ),
        children: [
          {
            path: '',
            element: <Navigate to="processes" replace />,
          },

          {
            path: 'processes',
            Component: lazy(() => import('./processes/index')),
          },

          {
            path: 'processes/:slug',
            Component: lazy(() => import('./processes/slug')),
          },

          {
            path: 'images',
            Component: lazy(() => import('./admin/images-page')),
          },

          {
            path: 'document/:slug',
            Component: lazy(() => import('./admin/document-upload-page')),
          },

          {
            path: 'sig-management/:slug',
            Component: lazy(
              () => import('./pages/sig-management/sig-management-page'),
            ),
          },

          {
            path: 'processes/:slug/:code/edit',
            Component: lazy(
              () => import('./processes/documents/edit-document'),
            ),
          },
          {
            path: 'processes/:slug/create-document',
            Component: lazy(
              () => import('./processes/documents/create-document'),
            ),
          },

          {
            path: 'users',
            Component: lazy(() =>
              import('./admin/users/users-page').then((mod) => ({
                default: () => (
                  <RequireRole role="ADMIN">
                    <mod.default />
                  </RequireRole>
                ),
              })),
            ),
          },
        ],
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
