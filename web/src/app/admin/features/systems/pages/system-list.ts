import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, debounceTime, finalize, map, of, switchMap, tap } from 'rxjs';
import { PageMeta } from '../../../../shared/page-meta';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { SystemImages } from '../components/system-images';
import { SystemInstallers } from '../components/system-installers';
import { SystemPlans } from '../components/system-plans';
import { SystemPageForm } from '../components/system-page-form';
import { SystemsService } from '../services/systems.service';
import { Page, System } from '../types/system';

const toCode = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');

@Component({
  selector: 'app-system-list',
  imports: [ReactiveFormsModule, SystemPageForm, SystemImages, SystemInstallers, SystemPlans],
  templateUrl: './system-list.html',
})
export class SystemList {
  private readonly service = inject(SystemsService);
  private readonly notification = inject(NotificationService);

  protected readonly query = signal({ search: '', active: '', page: 1 });
  protected readonly result = signal<Page<System> | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly selected = signal<System | 'new' | null>(null);
  protected readonly confirming = signal(false);
  protected readonly editingCode = signal(false);
  protected readonly logoFile = signal<File | null>(null);
  protected readonly logoPreview = signal<string | null>(null);
  protected readonly logoRemoved = signal(false);
  protected readonly tab = signal<'geral' | 'pagina' | 'imagens' | 'instalacao' | 'planos'>('geral');

  protected pageSaved(system: System): void {
    const current = this.selected();
    if (current !== 'new' && current?.id === system.id) this.selected.set(system);
    this.filter({ page: this.query().page });
  }

  protected readonly form = inject(NonNullableFormBuilder).group({
    code: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/^[a-z0-9-]+$/)]],
    name: ['', [Validators.required, Validators.maxLength(191)]],
    active: [true],
  });

  constructor() {
    inject(PageMeta).noIndex('Sistemas');

    this.form.controls.name.valueChanges.pipe(takeUntilDestroyed()).subscribe((name) => {
      if (this.selected() === 'new' && !this.editingCode()) {
        this.form.controls.code.setValue(toCode(name));
      }
    });

    toObservable(this.query)
      .pipe(
        tap(() => this.loading.set(true)),
        debounceTime(250),
        switchMap(({ search, active, page }) =>
          this.service.list(search.trim(), active, page).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.result.set(result);
        this.loading.set(false);
      });
  }

  protected filter(change: Partial<{ search: string; active: string; page: number }>): void {
    this.query.update((query) => ({ ...query, page: 1, ...change }));
  }

  protected open(system: System | 'new'): void {
    this.selected.set(system);
    this.confirming.set(false);
    this.editingCode.set(false);
    if (system === 'new') this.tab.set('geral');
    this.form.reset(system === 'new' ? {} : system);
    this.setLogo(null, false);
  }

  protected pickLogo(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      this.notification.error('Use uma imagem PNG, JPG ou WebP de até 2 MB');
      return;
    }

    this.setLogo(file, false);
  }

  protected setLogo(file: File | null, removed: boolean): void {
    const previous = this.logoPreview();
    if (previous?.startsWith('blob:')) URL.revokeObjectURL(previous);

    const current = this.selected();
    const saved = current && current !== 'new' ? current.logoUrl : null;

    this.logoFile.set(file);
    this.logoRemoved.set(removed);
    this.logoPreview.set(file ? URL.createObjectURL(file) : removed ? null : saved);
  }

  private saveLogo(system: System) {
    const file = this.logoFile();
    if (file) return this.service.uploadLogo(system.id, file);
    if (this.logoRemoved()) {
      return this.service.removeLogo(system.id).pipe(map(() => ({ ...system, logoUrl: null })));
    }
    return of(system);
  }

  protected save(): void {
    const current = this.selected();
    if (!current || this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { code, name, active } = this.form.getRawValue();
    const request =
      current === 'new'
        ? this.service.create({ code, name: name.trim() })
        : this.service.update(current.id, { name: name.trim(), active });

    this.saving.set(true);
    request
      .pipe(
        switchMap((system) =>
          this.saveLogo(system).pipe(
            catchError((error) => {
              this.fail(error);
              return of(system);
            }),
          ),
        ),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (system) => {
          this.notification.success(current === 'new' ? 'Sistema cadastrado' : 'Alterações salvas');
          this.open(system);
          this.filter({ page: this.query().page });
        },
        error: (error) => this.fail(error),
      });
  }

  protected remove(system: System): void {
    if (!this.confirming()) {
      this.confirming.set(true);
      return;
    }

    this.service.remove(system.id).subscribe({
      next: () => {
        this.notification.success('Sistema excluído');
        this.selected.set(null);
        this.filter({});
      },
      error: (error) => {
        this.confirming.set(false);
        this.fail(error);
      },
    });
  }

  private fail(error: HttpErrorResponse): void {
    const message: unknown = error.status >= 400 && error.status < 500 ? error.error?.message : null;
    const text = Array.isArray(message) ? message.join('. ') : message;
    this.notification.error(typeof text === 'string' ? text : 'Não foi possível concluir. Tente novamente');
  }
}
