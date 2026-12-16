import { RenderMode, ServerRoute } from '@angular/ssr';
import { PRODUCTS } from './shared/products';

export const serverRoutes: ServerRoute[] = [
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  {
    path: 'tecnologia/:produto',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PRODUCTS.map(({ slug }) => ({ produto: slug })),
  },
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'consultoria', renderMode: RenderMode.Prerender },
  { path: 'tecnologia', renderMode: RenderMode.Prerender },
  { path: 'contato', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
