import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageMeta } from '../../../shared/page-meta';
import { PRODUCTS } from '../../../shared/products';

@Component({
  selector: 'app-tecnologia',
  imports: [RouterLink],
  template: `
    <h1 class="text-2xl font-semibold">Blue Tech Informática</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>
    <ul class="mt-4 grid gap-4 sm:grid-cols-2">
      @for (product of products; track product.slug) {
        <li>
          <a [routerLink]="product.slug" class="block rounded-lg border border-border bg-bg-card p-4">
            {{ product.name }}
          </a>
        </li>
      }
    </ul>
  `,
})
export class Tecnologia {
  protected readonly products = PRODUCTS;

  constructor() {
    inject(PageMeta).set('Blue Tech Informática', 'TODO: conteúdo');
  }
}
