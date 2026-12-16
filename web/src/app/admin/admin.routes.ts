import { Routes } from '@angular/router';
import { AdminLayout } from './layout/admin-layout';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login').then((m) => m.Login),
  },
  {
    path: '',
    component: AdminLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'clientes' },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./features/customers/pages/customer-list').then((m) => m.CustomerList),
      },
    ],
  },
];
