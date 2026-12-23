import { Component, inject } from '@angular/core';
import { PageMeta } from '../../../../shared/page-meta';

@Component({
  selector: 'app-customer-list',
  template: `
    <section class="p-4">
      <h1 class="text-2xl font-semibold">Clientes</h1>
      <p class="mt-2 text-text-secondary">TODO: tela</p>
    </section>
  `,
})
export class CustomerList {
  constructor() {
    inject(PageMeta).noIndex('Clientes');
  }
}
