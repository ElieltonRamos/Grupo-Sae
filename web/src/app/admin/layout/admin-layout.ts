import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { BRAND_NAME } from '../../shared/brand';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './admin-layout.html',
})
export class AdminLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected readonly themeService = inject(ThemeService);
  protected readonly brand = BRAND_NAME;
  protected readonly section = computed(() =>
    this.url().includes('/sistemas')
      ? {
          key: 'sistemas',
          title: 'Os produtos que você vende',
          text: 'Cadastre cada sistema, envie o logo e monte a página que aparece no site.',
        }
      : {
          key: 'clientes',
          title: 'Quem usa os seus sistemas',
          text: 'Acompanhe os clientes e a validade das licenças de cada um.',
        },
  );

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/admin/login']);
  }
}
