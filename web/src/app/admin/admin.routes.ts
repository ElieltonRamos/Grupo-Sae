import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '../core/auth/auth.guard';
import { AdminLayout } from './layout/admin-layout';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/pages/login').then((m) => m.Login),
  },
  {
    path: '',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'clientes' },
      {
        path: 'clientes',
        loadComponent: () => import('./features/customers/pages/customer-list').then((m) => m.CustomerList),
      },
      {
        path: 'sistemas',
        loadComponent: () => import('./features/systems/pages/system-list').then((m) => m.SystemList),
      },
    ],
  },
];