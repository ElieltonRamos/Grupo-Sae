import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { BRAND_NAME } from '../../shared/brand';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="flex items-center gap-6 border-b border-border bg-surface p-4">
      <span class="font-semibold">{{ brand }} · Admin</span>
      <a routerLink="clientes">Clientes</a>
    </header>
    <main class="p-4">
      <router-outlet />
    </main>
  `,
})
export class AdminLayout {
  protected readonly brand = BRAND_NAME;
}
