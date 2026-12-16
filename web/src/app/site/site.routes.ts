import { Routes } from '@angular/router';
import { SiteLayout } from './layout/site-layout';

export const SITE_ROUTES: Routes = [
  {
    path: '',
    component: SiteLayout,
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/home/home').then((m) => m.Home),
      },
      {
        path: 'consultoria',
        loadComponent: () => import('./pages/consultoria/consultoria').then((m) => m.Consultoria),
      },
      {
        path: 'tecnologia',
        loadComponent: () => import('./pages/tecnologia/tecnologia').then((m) => m.Tecnologia),
      },
      {
        path: 'tecnologia/:produto',
        loadComponent: () => import('./pages/produto/produto').then((m) => m.Produto),
      },
      {
        path: 'contato',
        loadComponent: () => import('./pages/contato/contato').then((m) => m.Contato),
      },
    ],
  },
];
