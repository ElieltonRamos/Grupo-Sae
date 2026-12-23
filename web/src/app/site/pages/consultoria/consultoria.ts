import { Component, inject } from '@angular/core';
import { PageMeta } from '../../../shared/page-meta';

@Component({
  selector: 'app-consultoria',
  template: `
    <h1 class="text-2xl font-semibold">Sae Consultoria</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>
  `,
})
export class Consultoria {
  constructor() {
    inject(PageMeta).set('Sae Consultoria', 'TODO: conteúdo');
  }
}
