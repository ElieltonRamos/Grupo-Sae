import { DatePipe } from '@angular/common';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';
import { Component, OnChanges, inject, input, output, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, concatMap, finalize, from, of, tap } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { SystemsService } from '../services/systems.service';
import { Installer, System } from '../types/system';

type StepGroup = FormGroup<{ title: FormControl<string>; description: FormControl<string> }>;

@Component({
  selector: 'app-system-installers',
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './system-installers.html',
})
export class SystemInstallers implements OnChanges {
  readonly system = input.required<System>();
  readonly changed = output<System>();

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly service = inject(SystemsService);
  private readonly notification = inject(NotificationService);
  private loadedId = 0;

  protected readonly items = signal<Installer[]>([]);
  protected readonly upload = signal<{ name: string; percent: number } | null>(null);
  protected readonly confirming = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly form = this.fb.group({ steps: this.fb.array<StepGroup>([]) });

  protected get steps(): FormArray<StepGroup> {
    return this.form.controls.steps;
  }

  ngOnChanges(): void {
    const system = this.system();
    const sameSystem = system.id === this.loadedId;

    if (!sameSystem || !this.form.dirty) {
      this.steps.clear();
      system.installSteps.forEach((step) => this.steps.push(this.newStep(step.title, step.description)));
      this.form.markAsPristine();
    }

    if (!sameSystem) {
      this.loadedId = system.id;
      this.items.set([]);
      this.confirming.set(null);
      this.load(system.id);
    }
  }

  protected send(input: HTMLInputElement, version: HTMLInputElement): void {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || this.upload()) return;

    const valid = files.filter((file) => file.name.toLowerCase().endsWith('.zip') && file.size <= 95 * 1024 * 1024);
    if (valid.length < files.length) this.notification.warning('Envie somente arquivos .zip de até 95 MB');
    if (!valid.length) return;

    const id = this.system().id;
    const label = version.value.trim();
    this.upload.set({ name: valid[0].name, percent: 0 });

    from(valid)
      .pipe(
        concatMap((file) => {
          this.upload.set({ name: file.name, percent: 0 });
          return this.service.uploadInstaller(id, file, label).pipe(
            tap((event) => {
              if (event.type === HttpEventType.UploadProgress && event.total) {
                this.upload.set({ name: file.name, percent: Math.round((100 * event.loaded) / event.total) });
              }
              if (event.type === HttpEventType.Response) this.notification.success(`${file.name} enviado`);
            }),
            catchError((error: HttpErrorResponse) => {
              this.fail(error, `Não foi possível enviar ${file.name}`);
              return of(null);
            }),
          );
        }),
        finalize(() => {
          this.upload.set(null);
          version.value = '';
          this.load(this.loadedId);
        }),
      )
      .subscribe();
  }

  protected download(item: Installer): void {
    this.service.downloadInstaller(this.system().id, item.id).subscribe({
      next: (blob) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = item.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      },
      error: () => this.notification.error('Não foi possível baixar o arquivo'),
    });
  }

  protected remove(item: Installer): void {
    const id = this.system().id;
    this.confirming.set(null);
    this.service.removeInstaller(id, item.id).subscribe({
      next: () => {
        this.notification.success('Arquivo excluído');
        this.load(this.loadedId);
      },
      error: (error: HttpErrorResponse) => this.fail(error, 'Não foi possível excluir o arquivo'),
    });
  }

  protected addStep(): void {
    this.steps.push(this.newStep());
    this.form.markAsDirty();
  }

  protected removeStep(index: number): void {
    this.steps.removeAt(index);
    this.form.markAsDirty();
  }

  protected moveStep(index: number, offset: number): void {
    const step = this.steps.at(index);
    this.steps.removeAt(index);
    this.steps.insert(index + offset, step);
    this.form.markAsDirty();
  }

  protected saveSteps(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.service
      .updatePage(this.system().id, { installSteps: this.form.getRawValue().steps })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (system) => {
          if (system.id === this.loadedId) this.form.markAsPristine();
          this.notification.success('Passos salvos');
          this.changed.emit(system);
        },
        error: (error: HttpErrorResponse) => this.fail(error, 'Não foi possível salvar os passos'),
      });
  }

  protected megabytes(size: number): string {
    return (size / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  }

  private load(id: number): void {
    this.service.listInstallers(id).subscribe({
      next: (items) => {
        if (id === this.loadedId) this.items.set(items);
      },
      error: () => this.notification.error('Não foi possível carregar os arquivos'),
    });
  }

  private fail(error: HttpErrorResponse, fallback: string): void {
    const message: unknown = error.status >= 400 && error.status < 500 ? error.error?.message : null;
    this.notification.error(typeof message === 'string' ? message : fallback);
  }

  private newStep(title = '', description = ''): StepGroup {
    return this.fb.group({
      title: [title, [Validators.required, Validators.maxLength(80)]],
      description: [description, [Validators.required, Validators.maxLength(1000)]],
    });
  }
}
