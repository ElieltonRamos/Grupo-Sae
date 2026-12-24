import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnChanges, inject, input, output, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { SystemsService } from '../services/systems.service';
import { System } from '../types/system';
import { PageMap } from './page-map';

type FeatureGroup = FormGroup<{ title: FormControl<string>; description: FormControl<string> }>;

@Component({
  selector: 'app-system-page-form',
  imports: [ReactiveFormsModule, PageMap],
  templateUrl: './system-page-form.html',
})
export class SystemPageForm implements OnChanges {
  readonly system = input.required<System>();
  readonly saved = output<System>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(SystemsService);
  private readonly notification = inject(NotificationService);
  private loadedId = 0;

  protected readonly saving = signal(false);
  protected readonly field =
    'mt-1 block w-full rounded-(--radius-input) border border-(--color-border-md) bg-bg-base px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';

  protected readonly form = this.fb.group({
    tagline: ['', Validators.maxLength(120)],
    summary: ['', Validators.maxLength(160)],
    description: ['', Validators.maxLength(5000)],
    features: this.fb.array<FeatureGroup>([]),
    ctaUrl: ['', [Validators.maxLength(500), Validators.pattern(/^https:\/\/\S+$/)]],
    sortOrder: [0, Validators.min(0)],
    published: [false],
  });

  protected get features(): FormArray<FeatureGroup> {
    return this.form.controls.features;
  }

  ngOnChanges(): void {
    const system = this.system();
    if (system.id === this.loadedId && this.form.dirty) return;

    this.loadedId = system.id;
    this.features.clear();
    system.features.forEach((item) => this.features.push(this.newFeature(item.title, item.description)));
    this.form.reset({
      tagline: system.tagline ?? '',
      summary: system.summary ?? '',
      description: system.description ?? '',
      features: system.features,
      ctaUrl: system.ctaUrl ?? '',
      sortOrder: system.sortOrder,
      published: system.published,
    });
  }

  protected addFeature(): void {
    this.features.push(this.newFeature());
    this.form.markAsDirty();
  }

  protected removeFeature(index: number): void {
    this.features.removeAt(index);
    this.form.markAsDirty();
  }

  protected moveFeature(index: number, step: number): void {
    const item = this.features.at(index);
    this.features.removeAt(index);
    this.features.insert(index + step, item);
    this.form.markAsDirty();
  }

  protected missing(): string[] {
    const { tagline, summary, features } = this.form.getRawValue();
    return [
      !tagline.trim() && 'a chamada',
      !summary.trim() && 'o resumo',
      !features.length && 'uma funcionalidade',
    ].filter((item): item is string => !!item);
  }

  protected save(): void {
    if (this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notification.warning('Revise os campos destacados');
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.service
      .updatePage(this.system().id, {
        ...value,
        tagline: value.tagline.trim() || null,
        summary: value.summary.trim() || null,
        description: value.description.trim() || null,
        ctaUrl: value.ctaUrl.trim() || null,
        sortOrder: Math.trunc(value.sortOrder || 0),
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (system) => {
          this.form.markAsPristine();
          this.notification.success('Página salva');
          this.saved.emit(system);
        },
        error: (error: HttpErrorResponse) => {
          const message: unknown = error.status < 500 ? error.error?.message : null;
          const text = Array.isArray(message) ? message.join('. ') : message;
          this.notification.error(typeof text === 'string' ? text : 'Não foi possível salvar a página');
        },
      });
  }

  private newFeature(title = '', description = ''): FeatureGroup {
    return this.fb.group({
      title: [title, [Validators.required, Validators.maxLength(80)]],
      description: [description, [Validators.required, Validators.maxLength(300)]],
    });
  }
}
