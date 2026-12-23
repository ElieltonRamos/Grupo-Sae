import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { BRAND_NAME } from '../../shared/brand';
// kk eae men
@Component({
  selector: 'app-site-layout',
  imports: [RouterLink, RouterOutlet],
  template: `
    <div class="flex min-h-screen flex-col">
      <header class="border-b border-border">
        <nav class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 p-4">
          <a routerLink="/" class="font-semibold">{{ brand }}</a>
          <div class="flex gap-4 text-text-secondary">
            <a routerLink="/consultoria">Consultoria</a>
            <a routerLink="/tecnologia">Tecnologia</a>
            <a routerLink="/contato">Contato</a>
          </div>
        </nav>
      </header>
      <main class="mx-auto w-full max-w-5xl flex-1 p-4">
        <router-outlet />
      </main>
      <footer class="border-t border-border p-4 text-center text-sm text-text-secondary">
        {{ brand }}
      </footer>
    </div>
  `,
})
export class SiteLayout {
  protected readonly brand = BRAND_NAME;
}
