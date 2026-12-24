import { DatePipe } from '@angular/common';
import { Component, inject, input, output, signal, viewChild } from '@angular/core';
import { Observable, finalize } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { CustomersService } from '../services/customers.service';
import { Backup, License, STATUS_CLASSES, STATUS_LABELS, Usage } from '../types/customer';
import { apiError } from '../utils/ui';
import { LicenseForm } from './license-form';

@Component({ selector: 'app-license-card', imports: [LicenseForm, DatePipe], templateUrl: './license-card.html' })
export class LicenseCard {
  readonly license = input.required<License>();
  readonly single = input(false);
  readonly changed = output<void>();

  private readonly service = inject(CustomersService);
  private readonly notification = inject(NotificationService);
  private readonly form = viewChild(LicenseForm);
  protected readonly labels = STATUS_LABELS;
  protected readonly classes = STATUS_CLASSES;
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly confirming = signal('');
  protected readonly usage = signal<Usage | 'empty' | null>(null);
  protected readonly backups = signal<Backup[] | null>(null);
  protected readonly downloading = signal('');

  protected toggleBackups(): void {
    if (this.backups()) {
      this.backups.set(null);
      return;
    }
    this.service.backups(this.license().id).subscribe({
      next: (list) => this.backups.set(list),
      error: (error) => this.notification.error(apiError(error)),
    });
  }

  protected download(fileName: string): void {
    if (this.downloading()) return;
    this.downloading.set(fileName);
    this.service
      .downloadBackup(this.license().id, fileName)
      .pipe(finalize(() => this.downloading.set('')))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = fileName;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url));
        },
        error: (error) => this.notification.error(apiError(error)),
      });
  }

  protected formatSize(bytes: number): string {
    const [value, unit] = bytes < 1024 * 1024 ? [bytes / 1024, 'KB'] : [bytes / (1024 * 1024), 'MB'];
    return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unit}`;
  }

  protected copy(): void {
    navigator.clipboard.writeText(this.license().licenseKey).then(
      () => this.notification.success('Chave copiada'),
      () => this.notification.error('Não foi possível copiar'),
    );
  }

  protected act(action: 'renew' | 'inactivate' | 'reactivate' | 'remove'): void {
    if (action !== 'reactivate' && this.confirming() !== action) {
      this.confirming.set(action);
      return;
    }
    const id = this.license().id;
    this.run(action === 'remove' ? this.service.removeLicense(id) : this.service.action(id, action));
  }

  protected save(): void {
    const body = this.form()?.value();
    if (body) this.run(this.service.updateLicense(this.license().id, body));
  }

  protected showUsage(): void {
    this.service.usage(this.license().id).subscribe({
      next: (usage) => this.usage.set(usage ?? 'empty'),
      error: (error) => this.notification.error(apiError(error)),
    });
  }

  private run(request: Observable<unknown>): void {
    if (this.busy()) return;
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.notification.success('Licença atualizada');
        this.editing.set(false);
        this.confirming.set('');
        this.changed.emit();
      },
      error: (error) => this.notification.error(apiError(error)),
    });
  }
}
