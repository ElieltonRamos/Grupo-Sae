import { HttpErrorResponse } from '@angular/common/http';

export const FIELD = 'mt-1 block w-full rounded-(--radius-input) border border-(--color-border-md) bg-bg-base px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';

export function apiError(error: HttpErrorResponse): string {
  const message: unknown = error.status >= 400 && error.status < 500 ? error.error?.message : null;
  const text = Array.isArray(message) ? message.join('. ') : message;
  return typeof text === 'string' ? text : 'Não foi possível concluir. Tente novamente';
}
