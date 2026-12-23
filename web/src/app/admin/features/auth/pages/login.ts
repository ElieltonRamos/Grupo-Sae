import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { version } from '../../../../../../package.json';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeService } from '../../../../core/services/theme.service';
import { BRAND_NAME } from '../../../../shared/brand';
import { PageMeta } from '../../../../shared/page-meta';
import { NotificationService } from '../../../../shared/toastr/notification.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly emailInput = viewChild.required<ElementRef<HTMLInputElement>>('emailInput');

  protected readonly themeService = inject(ThemeService);
  protected readonly brand = BRAND_NAME;
  protected readonly version = version;
  protected readonly showPassword = signal(false);
  protected readonly loading = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  constructor() {
    inject(PageMeta).noIndex('Login');
    afterNextRender(() => this.emailInput().nativeElement.focus());
  }

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected onSubmit(): void {
    if (this.loading()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.loading.set(true);

    this.auth
      .login(email.trim(), password)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.notification.success('Bem-vindo!');
          void this.router.navigate(['/admin']);
        },
        error: (error: HttpErrorResponse) => {
          this.notification.error(this.messageFor(error));
          this.form.controls.password.reset();
        },
      });
  }

  private messageFor(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Não foi possível conectar ao servidor';
    if (error.status === 429) return 'Muitas tentativas. Aguarde um minuto';
    if (error.status === 401) return 'Email ou senha inválidos';
    return 'Não foi possível entrar. Tente novamente';
  }
}
