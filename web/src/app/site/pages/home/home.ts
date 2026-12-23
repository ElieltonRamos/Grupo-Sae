import { Component, inject } from '@angular/core';
import { PageMeta } from '../../../shared/page-meta';

@Component({
  selector: 'app-home',
  template: `
    <h1 class="text-2xl font-semibold">Início</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>
  `,
})
export class Home {
  constructor() {
    inject(PageMeta).set('Início', 'TODO: conteúdo');
  }
}
