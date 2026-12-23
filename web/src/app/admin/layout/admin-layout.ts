import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { BRAND_NAME } from '../../shared/brand';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header class="flex items-center gap-6 border-b border-border bg-bg-card p-4">
      <span class="font-semibold">{{ brand }} · Admin</span>
      <a routerLink="clientes">Clientes</a>
      <button type="button" class="ml-auto" (click)="themeService.toggle()">
        {{ themeService.theme() === 'dark' ? 'Claro' : 'Escuro' }}
      </button>
      <button type="button" (click)="logout()">Sair</button>
    </header>
    <main class="p-4">
      <router-outlet />
    </main>
  `,
})
export class AdminLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly themeService = inject(ThemeService);
  protected readonly brand = BRAND_NAME;

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/admin/login']);
  }
}