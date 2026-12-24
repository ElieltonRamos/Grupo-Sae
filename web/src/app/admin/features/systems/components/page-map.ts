import { Component, input } from '@angular/core';

/** Desenho da página pública, destacando onde o conteúdo aparece. */
@Component({
  selector: 'app-page-map',
  template: `
    <svg viewBox="0 0 96 72" class="w-24 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="94" height="70" rx="6" class="fill-none stroke-text-disabled" />
      <rect x="10" y="10" width="52" height="8" rx="2" [class]="tone('topo')" />
      <rect x="10" y="24" width="76" height="4" rx="2" [class]="tone('texto')" />
      <rect x="10" y="31" width="64" height="4" rx="2" [class]="tone('texto')" />
      <rect x="10" y="41" width="22" height="13" rx="2" [class]="tone('lista')" />
      <rect x="37" y="41" width="22" height="13" rx="2" [class]="tone('lista')" />
      <rect x="64" y="41" width="22" height="13" rx="2" [class]="tone('lista')" />
      <rect x="34" y="60" width="28" height="7" rx="3.5" [class]="tone('botao')" />
    </svg>
  `,
})
export class PageMap {
  readonly area = input.required<'topo' | 'texto' | 'lista' | 'botao'>();

  protected tone(area: string): string {
    return this.area() === area ? 'fill-primary' : 'fill-text-disabled opacity-30';
  }
}
