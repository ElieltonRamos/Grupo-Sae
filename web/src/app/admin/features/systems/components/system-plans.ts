import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnChanges, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, finalize, forkJoin } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { PlansService } from '../services/plans.service';
import { SystemsService } from '../services/systems.service';
import { BusinessType, Plan, System } from '../types/system';

type ModuleGroup = FormGroup<{ key: FormControl<string>; label: FormControl<string> }>;
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

@Component({
  selector: 'app-system-plans',
  imports: [ReactiveFormsModule],
  templateUrl: './system-plans.html',
})
export class SystemPlans implements OnChanges {
  readonly system = input.required<System>();
  readonly saved = output<System>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(PlansService);
  private readonly systems = inject(SystemsService);
  private readonly notification = inject(NotificationService);
  private loadedId = 0;

  protected readonly plans = signal<Plan[]>([]);
  protected readonly types = signal<BusinessType[]>([]);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly busy = signal(false);
  protected readonly editing = signal<number | 'new' | null>(null);
  protected readonly selectedModules = signal<string[]>([]);
  protected readonly confirming = signal('');
  protected readonly field =
    'mt-1 block w-full rounded-(--radius-input) border border-(--color-border-md) bg-bg-base px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
  protected readonly format = (value: number) => money.format(value);

  protected readonly catalog = this.fb.group({ modules: this.fb.array<ModuleGroup>([]) });
  protected readonly typeForm = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(30), Validators.pattern(/^[A-Za-z0-9_]+$/)]],
    name: ['', [Validators.required, Validators.maxLength(60)]],
  });
  protected readonly planForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    businessTypeId: this.fb.control<number | null>(null),
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), Validators.max(999999)]),
    active: [true],
  });

  ngOnChanges(): void {
    const system = this.system();
    const changed = system.id !== this.loadedId;
    if (changed || !this.catalog.dirty) {
      this.catalog.controls.modules.clear();
      system.moduleCatalog.forEach((m) => this.addModule(m.key, m.label));
      this.catalog.markAsPristine();
    }
    if (!changed) return;
    this.loadedId = system.id;
    this.editing.set(null);
    this.confirming.set('');
    this.typeForm.reset();
    this.loading.set(true);
    this.load();
  }

  protected load(): void {
    const id = this.loadedId;
    this.failed.set(false);
    forkJoin({ plans: this.service.listPlans(id), types: this.service.listTypes(id) }).subscribe({
      next: ({ plans, types }) => {
        if (id !== this.loadedId) return;
        this.plans.set(plans);
        this.types.set(types);
        this.loading.set(false);
      },
      error: () => {
        if (id !== this.loadedId) return;
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  protected addModule(key = '', label = ''): void {
    this.catalog.controls.modules.push(
      this.fb.group({
        key: [key, [Validators.required, Validators.pattern(/^\/[a-z0-9-]+$/)]],
        label: [label, [Validators.required, Validators.maxLength(60)]],
      }),
    );
  }

  protected removeModule(index: number): void {
    this.catalog.controls.modules.removeAt(index);
    this.catalog.markAsDirty();
  }

  protected saveCatalog(): void {
    if (this.catalog.invalid) {
      this.catalog.markAllAsTouched();
      this.notification.warning('Revise os campos destacados');
      return;
    }
    const moduleCatalog = this.catalog.getRawValue().modules;
    this.run(this.systems.updatePage(this.system().id, { moduleCatalog }), 'Módulos salvos', (system) => {
      this.catalog.markAsPristine();
      this.saved.emit(system);
    });
  }

  protected addType(): void {
    if (this.typeForm.invalid) {
      this.typeForm.markAllAsTouched();
      this.notification.warning('Informe o código (letras, números e _) e o nome');
      return;
    }
    this.run(this.service.createType(this.system().id, this.typeForm.getRawValue()), 'Tipo cadastrado', () => {
      this.typeForm.reset();
      this.load();
    });
  }

  protected updateType(type: BusinessType, body: { name?: string; active?: boolean }): void {
    if (body.name !== undefined && !body.name.trim()) {
      this.notification.warning('O nome é obrigatório');
      this.load();
      return;
    }
    this.run(this.service.updateType(this.system().id, type.id, body), 'Tipo salvo', () => this.load());
  }

  protected typeOptions(): BusinessType[] {
    const current = this.planForm.controls.businessTypeId.value;
    return this.types().filter((t) => t.active || t.id === current);
  }

  protected moduleOptions(): { key: string; label: string }[] {
    const catalog = this.system().moduleCatalog.filter((m) => m.key !== '/fiscal');
    const extra = this.selectedModules()
      .filter((key) => !catalog.some((m) => m.key === key))
      .map((key) => ({ key, label: `${key} (fora do catálogo)` }));
    return [...catalog, ...extra];
  }

  protected edit(plan: Plan | 'new'): void {
    this.confirming.set('');
    this.editing.set(plan === 'new' ? 'new' : plan.id);
    this.planForm.reset(plan === 'new' ? {} : plan);
    this.selectedModules.set(plan === 'new' ? [] : [...plan.modules]);
  }

  protected toggleModule(key: string): void {
    this.selectedModules.update((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
    this.planForm.markAsDirty();
  }

  protected savePlan(): void {
    const editing = this.editing();
    const { name, businessTypeId, price, active } = this.planForm.getRawValue();
    if (editing === null) return;
    if (this.planForm.invalid || price === null) {
      this.planForm.markAllAsTouched();
      this.notification.warning('Informe o nome e o preço do plano');
      return;
    }
    const body = { name: name.trim(), businessTypeId, price, modules: this.selectedModules() };
    const id = this.system().id;
    const request =
      editing === 'new'
        ? this.service.createPlan(id, body)
        : this.service.updatePlan(id, editing, { ...body, active });
    this.run(request, 'Plano salvo', () => {
      this.editing.set(null);
      this.load();
    });
  }

  protected remove(kind: 'plan' | 'type', id: number): void {
    const token = `${kind}-${id}`;
    if (this.confirming() !== token) {
      this.confirming.set(token);
      return;
    }
    const systemId = this.system().id;
    const request = kind === 'plan' ? this.service.removePlan(systemId, id) : this.service.removeType(systemId, id);
    this.run(request, 'Excluído', () => {
      this.confirming.set('');
      if (kind === 'plan' && this.editing() === id) this.editing.set(null);
      this.load();
    });
  }

  private run<T>(request: Observable<T>, success: string, next: (value: T) => void): void {
    if (this.busy()) return;
    this.busy.set(true);
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: (value) => {
        this.notification.success(success);
        next(value);
      },
      error: (error: HttpErrorResponse) => {
        const message: unknown = error.status >= 400 && error.status < 500 ? error.error?.message : null;
        const text = Array.isArray(message) ? message.join('. ') : message;
        this.notification.error(typeof text === 'string' ? text : 'Não foi possível concluir. Tente novamente');
      },
    });
  }
}
