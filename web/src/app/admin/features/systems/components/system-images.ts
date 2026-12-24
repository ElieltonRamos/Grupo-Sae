import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Observable, catchError, concat, finalize, of, toArray } from 'rxjs';
import { NotificationService } from '../../../../shared/toastr/notification.service';
import { SystemsService } from '../services/systems.service';
import { System, SystemImage } from '../types/system';

const TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024;

@Component({
  selector: 'app-system-images',
  templateUrl: './system-images.html',
})
export class SystemImages {
  readonly system = input.required<System>();
  readonly changed = output<System>();

  private readonly service = inject(SystemsService);
  private readonly notification = inject(NotificationService);

  protected readonly busy = signal('');
  protected readonly dragging = signal(false);
  protected readonly confirming = signal<number | null>(null);
  protected readonly images = computed(() => this.system().images);

  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.upload(event.dataTransfer?.files);
  }

  protected pick(input: HTMLInputElement): void {
    this.upload(input.files);
    input.value = '';
  }

  protected upload(list: FileList | null | undefined): void {
    if (this.busy() || !list?.length) return;

    const all = Array.from(list);
    const files = all.filter((file) => TYPES.includes(file.type) && file.size <= MAX_SIZE);

    if (files.length < all.length) {
      this.notification.warning('Arquivos ignorados: use PNG, JPG ou WebP de até 2 MB');
    }
    if (!files.length) return;

    const id = this.system().id;
    const start = Math.max(-1, ...this.images().map((image) => image.sortOrder)) + 1;
    const hasCover = this.images().some((image) => image.isCover);

    this.run(
      `Enviando ${files.length} imagem(ns)...`,
      files.map((file, index) => {
        const alt = file.name.replace(/\.[^.]+$/, '').slice(0, 160) || 'Imagem do sistema';
        return this.service.addImage(id, file, alt, start + index, !hasCover && index === 0);
      }),
    );
  }

  protected rename(image: SystemImage, input: HTMLInputElement): void {
    const alt = input.value.trim();
    if (!alt) {
      input.value = image.alt;
      return;
    }
    if (alt !== image.alt) {
      this.run('Salvando...', [this.service.updateImage(this.system().id, image.id, { alt })]);
    }
  }

  protected setCover(image: SystemImage): void {
    this.run('Salvando...', [this.service.updateImage(this.system().id, image.id, { isCover: true })]);
  }

  protected move(index: number, step: number): void {
    const list = [...this.images()];
    [list[index], list[index + step]] = [list[index + step], list[index]];

    const id = this.system().id;
    this.run(
      'Reordenando...',
      list
        .map((image, sortOrder) => ({ image, sortOrder }))
        .filter(({ image, sortOrder }) => image.sortOrder !== sortOrder)
        .map(({ image, sortOrder }) => this.service.updateImage(id, image.id, { sortOrder })),
    );
  }

  protected remove(image: SystemImage): void {
    this.confirming.set(null);
    this.run('Excluindo...', [this.service.removeImage(this.system().id, image.id)]);
  }

  /** Executa em sequência, sem parar na primeira falha, e recarrega o sistema. */
  private run(label: string, requests: Observable<unknown>[]): void {
    if (this.busy()) return;

    const id = this.system().id;
    let failures = 0;
    this.busy.set(label);

    concat(...requests.map((request) => request.pipe(catchError(() => of(failures++)))))
      .pipe(
        toArray(),
        finalize(() => this.busy.set('')),
      )
      .subscribe(() => {
        if (failures) this.notification.error('Algumas alterações não foram salvas');
        this.service.get(id).subscribe({
          next: (system) => this.changed.emit(system),
          error: () => this.notification.error('Não foi possível atualizar as imagens'),
        });
      });
  }
}
