import { Component, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { PlansService } from '../../systems/services/plans.service';
import { SystemsService } from '../../systems/services/systems.service';
import { Plan, System } from '../../systems/types/system';
import { License, LicenseBody } from '../types/customer';
import { FIELD, apiError } from '../utils/ui';

@Component({ selector: 'app-license-form', imports: [ReactiveFormsModule], templateUrl: './license-form.html' })
export class LicenseForm implements OnInit {
  readonly license = input<License | null>(null);
  readonly usedSystems = input<number[]>([]);

  private readonly systemsService = inject(SystemsService);
  private readonly plansService = inject(PlansService);
  private readonly notification = inject(NotificationService);
  protected readonly field = FIELD;
  protected readonly systems = signal<System[]>([]);
  protected readonly plans = signal<Plan[]>([]);
  protected readonly modules = signal<string[]>([]);
  protected readonly form = inject(NonNullableFormBuilder).group({
    systemId: [null as number | null, Validators.required],
    planId: [null as number | null, Validators.required],
    validUntil: ['', Validators.required],
    graceDays: [5, [Validators.required, Validators.min(0), Validators.max(365)]],
    fiscal: [false],
    fiscalPrice: [80, [Validators.required, Validators.min(0)]],
    customPrice: [null as number | null, Validators.min(0)],
    custom: [false],
  });

  ngOnInit(): void {
    const license = this.license();
    if (license) {
      this.form.reset({ ...license, custom: license.customModules !== null });
      this.modules.set(license.customModules ?? []);
      this.loadPlans(license.systemId);
    }
    this.systemsService.list('', '', 1).subscribe({
      next: (page) => this.systems.set(page.data),
      error: (error) => this.notification.error(apiError(error)),
    });
  }

  protected systemOptions(): System[] {
    return this.systems().filter((s) => s.active && !this.usedSystems().includes(s.id));
  }

  protected planOptions(): Plan[] {
    return this.plans().filter((p) => p.active || p.id === this.license()?.planId);
  }

  protected catalog() {
    const id = this.form.controls.systemId.value;
    return this.systems().find((s) => s.id === id)?.moduleCatalog.filter((m) => m.key !== '/fiscal') ?? [];
  }

  protected systemChanged(): void {
    this.form.patchValue({ planId: null, custom: false });
    this.plans.set([]);
    this.modules.set([]);
    const id = this.form.controls.systemId.value;
    if (id) this.loadPlans(id);
  }

  protected customChanged(): void {
    const plan = this.plans().find((p) => p.id === this.form.controls.planId.value);
    this.modules.set(this.form.controls.custom.value ? [...(plan?.modules ?? [])] : []);
  }

  protected toggle(key: string): void {
    this.modules.update((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  }

  value(): LicenseBody | null {
    const { systemId, planId, custom, ...rest } = this.form.getRawValue();
    if (this.form.invalid || planId === null || systemId === null) {
      this.form.markAllAsTouched();
      this.notification.warning('Informe sistema, plano e validade da licença');
      return null;
    }
    const body = { ...rest, planId, customModules: custom ? this.modules() : null };
    return this.license() ? body : { ...body, systemId };
  }

  private loadPlans(systemId: number): void {
    this.plansService.listPlans(systemId).subscribe({
      next: (plans) => {
        if (this.form.controls.systemId.value === systemId) this.plans.set(plans);
      },
      error: (error) => this.notification.error(apiError(error)),
    });
  }
}
