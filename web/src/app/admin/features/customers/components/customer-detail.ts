import { Component, OnChanges, inject, input, output, signal, viewChild } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize, switchMap } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { CustomersService } from '../services/customers.service';
import { Customer } from '../types/customer';
import { FIELD, apiError } from '../utils/ui';
import { LicenseCard } from './license-card';
import { LicenseForm } from './license-form';

@Component({ selector: 'app-customer-detail', imports: [ReactiveFormsModule, LicenseCard, LicenseForm], templateUrl: './customer-detail.html' })
export class CustomerDetail implements OnChanges {
  readonly customer = input<Customer | null>(null);
  readonly saved = output<Customer>();
  readonly removed = output<void>();

  private readonly service = inject(CustomersService);
  private readonly notification = inject(NotificationService);
  private readonly licenseForm = viewChild(LicenseForm);
  private loadedId: number | null = null;
  protected readonly field = FIELD;
  protected readonly busy = signal(false);
  protected readonly adding = signal(false);
  protected readonly confirming = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(191)]],
    cnpj: ['', Validators.required],
    contactName: [''], phone: [''], email: ['', Validators.email], notes: ['', Validators.maxLength(2000)],
  });

  ngOnChanges(): void {
    const c = this.customer();
    const id = c?.id ?? null;
    if (id === this.loadedId && this.form.dirty) return;
    if (id !== this.loadedId) {
      this.adding.set(false);
      this.confirming.set(false);
    }
    this.loadedId = id;
    this.form.reset(c ? {
      name: c.name, cnpj: c.cnpj, contactName: c.contactName ?? '', phone: c.phone ?? '',
      email: c.email ?? '', notes: c.notes ?? '',
    } : {});
  }

  protected systemIds(): number[] {
    return this.customer()?.licenses.map((l) => l.systemId) ?? [];
  }

  protected allInactive(): boolean {
    return !!this.customer()?.licenses.every((l) => !l.active);
  }

  protected save(): void {
    const v = this.form.getRawValue();
    if (this.form.invalid || v.cnpj.replace(/\D/g, '').length !== 14) {
      this.form.markAllAsTouched();
      this.notification.warning('Informe o nome, um CNPJ com 14 dígitos e um email válido');
      return;
    }
    const data = {
      name: v.name, cnpj: v.cnpj, contactName: v.contactName || null, phone: v.phone || null,
      email: v.email || null, notes: v.notes || null,
    };
    const current = this.customer();
    if (current) return this.run(this.service.update(current.id, data));
    const license = this.licenseForm()?.value();
    if (license) this.run(this.service.create({ ...data, licenses: [license] }));
  }

  protected addLicense(): void {
    const current = this.customer();
    const body = this.licenseForm()?.value();
    if (!current || !body) return;
    this.run(this.service.addLicense(current.id, body).pipe(switchMap(() => this.service.get(current.id))));
  }

  protected reload(): void {
    const current = this.customer();
    if (!current) return;
    this.service.get(current.id).subscribe({
      next: (c) => this.saved.emit(c),
      error: (error) => this.notification.error(apiError(error)),
    });
  }

  protected remove(): void {
    const current = this.customer();
    if (!current) return;
    if (!this.confirming()) return this.confirming.set(true);
    this.service.remove(current.id).subscribe({
      next: () => {
        this.notification.success('Cliente excluído');
        this.removed.emit();
      },
      error: (error) => this.notification.error(apiError(error)),
    });
  }

  private run(request: Observable<Customer>): void {
    if (this.busy()) return;
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (customer) => {
        this.notification.success('Salvo');
        this.form.markAsPristine();
        this.adding.set(false);
        this.saved.emit(customer);
      },
      error: (error) => this.notification.error(apiError(error)),
    });
  }
}
