import { Component, computed, effect, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PageMeta } from '../../../shared/page-meta';
import { PRODUCTS } from '../../../shared/products';

@Component({
  selector: 'app-produto',
  template: `
    <h1 class="text-2xl font-semibold">{{ product()?.name }}</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>
  `,
})
export class Produto {
  private readonly pageMeta = inject(PageMeta);
  private readonly router = inject(Router);

  readonly produto = input.required<string>();
  protected readonly product = computed(() => PRODUCTS.find((p) => p.slug === this.produto()));

  constructor() {
    effect(() => {
      const product = this.product();
      if (product) {
        this.pageMeta.set(product.name, 'TODO: conteúdo');
      } else {
        void this.router.navigateByUrl('/tecnologia');
      }
    });
  }
}
