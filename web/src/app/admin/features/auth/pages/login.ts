import { Component, inject } from '@angular/core';
import { PageMeta } from '../../../../shared/page-meta';

@Component({
  selector: 'app-login',
  template: `
    <section class="p-4">
      <h1 class="text-2xl font-semibold">Login</h1>
      <p class="mt-2 text-muted">TODO: tela</p>
    </section>
  `,
})
export class Login {
  constructor() {
    inject(PageMeta).noIndex('Login');
  }
}
