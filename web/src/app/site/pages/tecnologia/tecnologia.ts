import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PageMeta } from '../../../shared/page-meta';
import { ProductsService } from '../../services/products.service';
import { formatPrice } from '../../utils/format-price';

@Component({
  selector: 'app-tecnologia',
  imports: [RouterLink, NgOptimizedImage],
  template: `
    <h1 class="text-2xl font-semibold">Blue Tech Informática</h1>
    <p class="mt-2 text-text-secondary">TODO: conteúdo</p>

    @if (products.error()) {
      <p class="mt-4 text-text-secondary">Não foi possível carregar os produtos.</p>
      <button type="button" class="mt-2 underline" (click)="products.reload()">Tentar novamente</button>
    } @else if (products.isLoading()) {
      <p class="mt-4 text-text-secondary">Carregando...</p>
    } @else {
      <ul class="mt-4 grid gap-4 sm:grid-cols-2">
        @for (product of products.value(); track product.code) {
          <li>
            <a [routerLink]="product.code" class="block h-full rounded-lg border border-border bg-bg-card p-4">
              @if (product.logoUrl) {
                <img [ngSrc]="product.logoUrl" width="48" height="48" alt="" class="mb-2 object-contain" />
              }
              <h2 class="font-semibold">{{ product.name }}</h2>
              @if (product.summary) {
                <p class="mt-1 text-text-secondary">{{ product.summary }}</p>
              }
              @if (product.startingPrice !== null) {
                <p class="mt-2">{{ formatPrice(product.startingPrice) }}</p>
              }
            </a>
          </li>
        } @empty {
          <li class="text-text-secondary">Nenhum produto publicado.</li>
        }
      </ul>
    }
  `,
})
export class Tecnologia {
  private readonly service = inject(ProductsService);
  protected readonly formatPrice = formatPrice;
  protected readonly products = rxResource({ stream: () => this.service.findAll() });

  constructor() {
    inject(PageMeta).set('Blue Tech Informática', 'TODO: conteúdo');
  }
}
