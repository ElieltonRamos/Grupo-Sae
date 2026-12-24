import { NgOptimizedImage } from '@angular/common';
import { Component, computed, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PageMeta } from '../../../shared/page-meta';
import { ProductsService } from '../../services/products.service';
import { formatPrice } from '../../utils/format-price';

@Component({
  selector: 'app-produto',
  imports: [RouterLink, NgOptimizedImage],
  template: `
    @if (product.error()) {
      <p class="text-text-secondary">Não foi possível carregar este produto.</p>
      <a routerLink="/tecnologia" class="underline">Ver produtos</a>
    } @else if (product.hasValue()) {
      @let item = product.value();
      @if (item.logoUrl) {
        <img [ngSrc]="item.logoUrl" width="64" height="64" alt="" class="mb-3 object-contain" />
      }
      <h1 class="text-2xl font-semibold">{{ item.name }}</h1>
      @if (item.tagline) {
        <p class="mt-1 text-text-secondary">{{ item.tagline }}</p>
      }
      @if (item.startingPrice !== null) {
        <p class="mt-3 text-lg">{{ formatPrice(item.startingPrice) }}</p>
      }
      @if (item.ctaUrl) {
        <a [href]="item.ctaUrl" target="_blank" rel="noopener"
          class="mt-3 inline-block rounded-lg border border-border bg-bg-card px-4 py-2">Saiba mais</a>
      }
      @if (item.description) {
        <p class="mt-6 whitespace-pre-line">{{ item.description }}</p>
      }
      @if (item.features.length) {
        <h2 class="mt-6 font-semibold">Funcionalidades</h2>
        <ul class="mt-2 grid gap-4 sm:grid-cols-2">
          @for (feature of item.features; track $index) {
            <li>
              <h3 class="font-medium">{{ feature.title }}</h3>
              <p class="text-text-secondary">{{ feature.description }}</p>
            </li>
          }
        </ul>
      }
      @if (images().length) {
        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          @for (image of images(); track image.id) {
            <div class="relative aspect-video">
              <img [ngSrc]="image.url" [alt]="image.alt" fill class="object-contain" />
            </div>
          }
        </div>
      }
    } @else {
      <p class="text-text-secondary">Carregando...</p>
    }
  `,
})
export class Produto {
  private readonly pageMeta = inject(PageMeta);
  private readonly service = inject(ProductsService);

  readonly code = input.required<string>();
  protected readonly formatPrice = formatPrice;
  protected readonly product = rxResource({
    params: () => this.code(),
    stream: ({ params }) => this.service.findByCode(params),
  });
  protected readonly images = computed(() =>
    this.product.hasValue()
      ? [...this.product.value().images].sort((a, b) => Number(b.isCover) - Number(a.isCover))
      : [],
  );

  constructor() {
    effect(() => {
      if (!this.product.hasValue()) return;
      const { name, summary, tagline } = this.product.value();
      this.pageMeta.set(name, summary ?? tagline ?? '');
    });
  }
}
