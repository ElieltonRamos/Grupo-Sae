import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, of, switchMap } from 'rxjs';
import { PageMeta } from '../../../../shared/page-meta';
import { SystemsService } from '../../systems/services/systems.service';
import { Page, System } from '../../systems/types/system';
import { PlansService } from '../../systems/services/plans.service';
import { Plan } from '../../systems/types/system';
import { CustomerDetail } from '../components/customer-detail';
import { CustomersService } from '../services/customers.service';
import { Customer, STATUS_CLASSES, STATUS_LABELS, Summary } from '../types/customer';
import { FIELD } from '../utils/ui';

@Component({ selector: 'app-customer-list', imports: [CustomerDetail], templateUrl: './customer-list.html' })
export class CustomerList {
  private readonly service = inject(CustomersService);
  private readonly plansService = inject(PlansService);
  protected readonly field = FIELD;
  protected readonly labels = STATUS_LABELS;
  protected readonly classes = STATUS_CLASSES;
  protected readonly statuses = Object.entries(STATUS_LABELS);
  protected readonly query = signal({ search: '', status: '', systemId: '', planId: '', expiresInDays: '', sortBy: 'name', order: 'asc', page: 1 });
  protected readonly result = signal<Page<Customer> | null>(null);
  protected readonly failed = signal(false);
  protected readonly summary = signal<Summary | null>(null);
  protected readonly systems = signal<System[]>([]);
  protected readonly plans = signal<Plan[]>([]);
  protected readonly selected = signal<Customer | 'new' | null>(null);

  constructor() {
    inject(PageMeta).noIndex('Clientes');
    inject(SystemsService).list('', '', 1).pipe(takeUntilDestroyed()).subscribe((page) => this.systems.set(page.data));
    this.loadSummary();
    toObservable(this.query)
      .pipe(
        debounceTime(250),
        switchMap((query) => this.service.list(query).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((result) => {
        this.result.set(result);
        this.failed.set(!result);
      });
  }

  protected filter(change: Record<string, string | number>): void {
    this.query.update((q) => ({ ...q, page: 1, ...change }));
  }

  protected filterSystem(systemId: string): void {
    this.filter({ systemId, planId: '' });
    this.plans.set([]);
    if (systemId) this.plansService.listPlans(Number(systemId)).subscribe((plans) => this.plans.set(plans));
  }

  protected saved(customer: Customer): void {
    this.selected.set(customer);
    this.refresh();
  }

  protected removed(): void {
    this.selected.set(null);
    this.refresh();
  }

  private refresh(): void {
    this.filter({ page: this.query().page });
    this.loadSummary();
  }

  private loadSummary(): void {
    this.service.summary().subscribe({ next: (s) => this.summary.set(s), error: () => this.summary.set(null) });
  }
}
