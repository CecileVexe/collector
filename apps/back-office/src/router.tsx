import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from '@/components/layout/Layout';
import { AlertsPage } from '@/pages/AlertsPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { OffersPage } from '@/pages/OffersPage';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/alertes" replace /> },
      { path: 'alertes', element: <AlertsPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'offres', element: <OffersPage /> },
      { path: '*', element: <Navigate to="/alertes" replace /> },
    ],
  },
]);
