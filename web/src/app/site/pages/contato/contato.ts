import { Component, inject } from '@angular/core';
import { PageMeta } from '../../../shared/page-meta';

@Component({
  selector: 'app-contato',
  template: `
    <h1 class="text-2xl font-semibold">Contato</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>
  `,
})
export class Contato {
  constructor() {
    inject(PageMeta).set('Contato', 'TODO: conteúdo');
  }
}
